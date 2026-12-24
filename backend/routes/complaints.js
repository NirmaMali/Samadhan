const express = require('express');
const router = express.Router();
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const fs = require('node:fs/promises');
const { rateLimit } = require('express-rate-limit');
const { Types } = require('mongoose');
const Complaint = require('../models/Complaint');
const { authMiddleware, staffOnly, citizenOnly } = require('../middleware/authMiddleware');
const photo = require('../middleware/photo');
const { classifyText, analyzeImage, embedText } = require('../services/aiService');
const { ACTIVE, coordinates, findSimilar } = require('../services/duplicates');
const { CATEGORY_MAP, CITY_CODE_MAP, officeCode } = require('../utils/routing');
const { emitComplaint } = require('../utils/realtime');

const limitPerCitizen = limit => rateLimit({
  windowMs: 60000, limit, keyGenerator: req => req.user.id, standardHeaders: true, legacyHeaders: false
});

const clean = value => typeof value === 'string' ? value.trim() : '';

router.post('/similar', authMiddleware, citizenOnly, limitPerCitizen(30), async (req, res, next) => {
  try {
    const { title, description, city, lat, lng } = req.body;
    if (!clean(description) || !Object.hasOwn(CITY_CODE_MAP, clean(city))) {
      return res.status(400).json({ message: 'A description and supported city are required.' });
    }
    const matches = await findSimilar({ title: clean(title), description: clean(description), city: clean(city), lat, lng }, req.user.id);
    res.json({ matches });
  } catch (err) { next(err); }
});

router.post('/', authMiddleware, citizenOnly, limitPerCitizen(10), photo, async (req, res, next) => {
  let filePath;
  try {
    const description = clean(req.body.description);
    const title = clean(req.body.title);
    const state = clean(req.body.state);
    const district = clean(req.body.district);
    const city = clean(req.body.city);
    const override = clean(req.body.category);
    if (!description || !state || !district || !Object.hasOwn(CITY_CODE_MAP, city)) {
      return res.status(400).json({ message: 'Description, state, district and a supported city are required.' });
    }
    if (override && !Object.hasOwn(CATEGORY_MAP, override)) {
      return res.status(400).json({ message: 'Invalid category.' });
    }

    const isPublic = req.body.isPublic !== false && req.body.isPublic !== 'false';
    const input = { title, description };
    const [prediction, image, embedding] = await Promise.all([
      classifyText(input),
      req.file && analyzeImage(req.file.buffer, req.file.mimetype),
      isPublic ? embedText(input) : null
    ]);
    const category = override || prediction.category;
    const assignedOfficeCode = officeCode(city, category);
    const aiMeta = {
      source: override ? 'manual' : prediction.source,
      suggestedCategory: prediction.category,
      confidence: prediction.confidence
    };
    if (image) {
      Object.assign(aiMeta, {
        imageLabel: image.label, imageCategory: image.category, imageConfidence: image.confidence,
        isCivicIssue: image.isCivicIssue, imageMatch: image.isCivicIssue && image.category === category
      });
    }

    let imageUrl = '';
    if (req.file) {
      const filename = randomUUID() + '.' + req.file.extension;
      filePath = path.join(__dirname, '..', 'uploads', filename);
      await fs.writeFile(filePath, req.file.buffer, { flag: 'wx' });
      imageUrl = '/uploads/' + filename;
    }

    const complaint = await Complaint.create({
      title: title || Array.from(description.split('\n')[0]).slice(0, 90).join(''),
      description, category, state, district, city, location: coordinates(req.body) || undefined,
      imageUrl, citizenId: req.user.id, assignedOfficeCode, isPublic,
      severity: prediction.severity, aiMeta, embedding: embedding || undefined
    });
    filePath = null;
    emitComplaint('complaint:created', complaint);
    const result = complaint.toObject();
    delete result.embedding;
    res.status(201).json({ complaint: result, assignedOfficeCode });
  } catch (err) {
    if (filePath) await fs.unlink(filePath).catch(() => {});
    next(err);
  }
});

// GET /api/complaints/public — all public complaints (no auth)
router.get('/public', async (req, res) => {
  try {
    const { city, category, status, sort, limit } = req.query;
    const filter = { isPublic: true };
    if (city) filter.city = { $regex: new RegExp(city, 'i') };
    if (category) filter.category = category;
    if (status) filter.status = status;

    let sortOption = { createdAt: -1 };
    if (sort === 'upvotes') {
      sortOption = { upvoteCount: -1, createdAt: -1 };
    }

    const pipeline = [
      { $match: filter },
      { $addFields: { upvoteCount: { $size: '$upvotes' } } },
      { $sort: sortOption },
      { $limit: parseInt(limit) || 50 },
      { $project: { embedding: 0, aiMeta: 0 } }
    ];

    const complaints = await Complaint.aggregate(pipeline);
    res.json(complaints);
  } catch (err) {
    console.error('Public complaints error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/complaints/my — citizen's own complaints (citizen auth)
router.get('/my', authMiddleware, citizenOnly, async (req, res) => {
  try {
    const complaints = await Complaint.find({ citizenId: req.user.id })
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    console.error('My complaints error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

function assignedTo({ officeCode, role }) {
  if (role === 'head') {
    return { assignedOfficeCode: { $in: Object.values(CATEGORY_MAP).map(code => officeCode + '-' + code) } };
  }
  return { assignedOfficeCode: officeCode };
}

router.get('/assigned', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = assignedTo(req.user);
    if (status && status !== 'all') {
      filter.status = status;
    }

    const complaints = await Complaint.find(filter).sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    console.error('Assigned complaints error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/complaints/:id/status — update status (staff auth)
router.put('/:id/status', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['open', 'in-progress', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    const updateData = { status };
    if (status === 'resolved') {
      updateData.resolvedAt = new Date();
    }

    if (status === 'open' || status === 'in-progress') updateData.resolvedAt = null;
    const complaint = await Complaint.findOneAndUpdate(
      { _id: req.params.id, ...assignedTo(req.user) },
      updateData,
      { new: true }
    );

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    emitComplaint('complaint:status', complaint);

    res.json(complaint);
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// The feed toggles a vote. The duplicate prompt only adds one, even on a retry.
async function upvote(req, res, next) {
  try {
    const id = new Types.ObjectId(req.user.id);
    const filter = { _id: req.params.id, isPublic: true };
    const addOnly = req.method === 'PUT';
    if (addOnly) filter.status = { $in: ACTIVE };
    const update = addOnly ? { $addToSet: { upvotes: id } } : [
      { $set: { upvotes: { $cond: [
        { $in: [id, '$upvotes'] }, { $setDifference: ['$upvotes', [id]] }, { $setUnion: ['$upvotes', [id]] }
      ] } } }
    ];
    const complaint = await Complaint.findOneAndUpdate(filter, update, { new: true });
    if (!complaint) return res.status(404).json({ message: 'Complaint unavailable.' });
    emitComplaint('complaint:upvoted', complaint);
    res.json({ upvotes: complaint.upvotes, count: complaint.upvotes.length });
  } catch (err) { next(err); }
}

router.post('/:id/upvote', authMiddleware, citizenOnly, upvote);
router.put('/:id/upvote', authMiddleware, citizenOnly, upvote);

module.exports = router;
