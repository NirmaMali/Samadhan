const express = require('express');
const router = express.Router();
const { servePhoto } = require('../services/photos');
const { rateLimit } = require('express-rate-limit');
const { Types } = require('mongoose');
const Complaint = require('../models/Complaint');
const { authMiddleware, optionalAuth, staffOnly, citizenOnly } = require('../middleware/authMiddleware');
const photo = require('../middleware/photo');
const { classifyText, analyzeImage, embedText } = require('../services/aiService');
const { ACTIVE, coordinates, findSimilar } = require('../services/duplicates');
const { CATEGORY_MAP, CITY_CODE_MAP, officeCode, assignedTo } = require('../utils/routing');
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

    if (req.body.isPublic !== undefined && ![true, false, 'true', 'false'].includes(req.body.isPublic)) {
      return res.status(400).json({ message: 'Visibility must be true or false.' });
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

    const _id = new Types.ObjectId();
    const imageUrl = req.file ? '/api/complaints/' + _id + '/photo' : '';
    const photoData = req.file ? { data: req.file.buffer, mimeType: req.file.mimetype } : undefined;
    const complaint = await Complaint.create({
      title: title || Array.from(description.split('\n')[0]).slice(0, 90).join(''),
      description, category, state, district, city, location: coordinates(req.body) || undefined,
      _id, photo: photoData, imageUrl, citizenId: req.user.id, assignedOfficeCode, isPublic,
      severity: prediction.severity, aiMeta, embedding: embedding || undefined
    });
    emitComplaint('complaint:created', complaint);
    const result = complaint.toObject();
    delete result.embedding;
    delete result.photo;
    res.status(201).json({ complaint: result, assignedOfficeCode });
  } catch (err) {
    next(err);
  }
});

// GET /api/complaints/public — all public complaints (no auth)
router.get('/public', optionalAuth, async (req, res) => {
  try {
    const { city, category, status, sort, limit } = req.query;
    const filter = { isPublic: true };
    if (city) filter.city = { $regex: new RegExp(String(city).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
    if (category) filter.category = String(category);
    if (status) filter.status = String(status);

    let sortOption = { createdAt: -1 };
    if (sort === 'upvotes') {
      sortOption = { upvoteCount: -1, createdAt: -1 };
    }

    const viewer = req.user?.type === 'citizen' ? new Types.ObjectId(req.user.id) : null;
    const pipeline = [
      { $match: filter },
      { $addFields: {
        upvoteCount: { $size: { $ifNull: ['$upvotes', []] } },
        hasUpvoted: viewer ? { $in: [viewer, { $ifNull: ['$upvotes', []] }] } : false,
        severity: { $ifNull: ['$severity', 'medium'] }
      } },
      { $project: { embedding: 0, photo: 0, aiMeta: 0, upvotes: 0, citizenId: 0 } },
      { $sort: sortOption },
      { $limit: Math.max(1, Math.min(250, parseInt(limit, 10) || 50)) }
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

router.get('/:id/photo', optionalAuth, servePhoto);

router.get('/assigned', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = assignedTo(req.user);
    if (status && status !== 'all') {
      if (!['open', 'in-progress', 'resolved', 'closed'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status.' });
      }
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
    updateData.resolvedAt = ['resolved', 'closed'].includes(status)
      ? { $ifNull: ['$resolvedAt', '$$NOW'] } : null;
    const complaint = await Complaint.findOneAndUpdate(
      { _id: req.params.id, ...assignedTo(req.user) },
      [{ $set: updateData }],
      { new: true }
    );

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    emitComplaint('complaint:status', complaint);

    res.json(complaint);
  } catch (err) {
    if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid complaint ID.' });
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
    const votes = { $ifNull: ['$upvotes', []] };
    if (addOnly) filter.status = { $in: ACTIVE };
    const update = addOnly ? { $addToSet: { upvotes: id } } : [
      { $set: { upvotes: { $cond: [
        { $in: [id, votes] }, { $setDifference: [votes, [id]] }, { $setUnion: [votes, [id]] }
      ] } } }
    ];
    const complaint = await Complaint.findOneAndUpdate(filter, update, { new: true });
    if (!complaint) return res.status(404).json({ message: 'Complaint unavailable.' });
    emitComplaint('complaint:upvoted', complaint);
    res.json({ hasUpvoted: complaint.upvotes.some(vote => vote.equals(id)), count: complaint.upvotes.length });
  } catch (err) { next(err); }
}

router.post('/:id/upvote', authMiddleware, citizenOnly, upvote);
router.put('/:id/upvote', authMiddleware, citizenOnly, upvote);

module.exports = router;
