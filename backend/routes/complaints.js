const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Complaint = require('../models/Complaint');
const { authMiddleware, staffOnly, citizenOnly } = require('../middleware/authMiddleware');
const { classifyText } = require('../services/aiService');
const { emitComplaint } = require('../utils/realtime');

const CATEGORY_MAP = {
  water: 'WTR',
  roads: 'RDS',
  electricity: 'ELE',
  sanitation: 'SAN',
  parks: 'PRK',
  other: 'OTH'
};

const CITY_CODE_MAP = {
  "Bangalore":   "KA-BNG-BNG",
  "Mysore":      "KA-MYS-MYS",
  "Hunsur":      "KA-MYS-HUN",
  "Mangalore":   "KA-DK-MNG",
  "Hubli":       "KA-DWD-HBL",
  "Dharwad":     "KA-DWD-DWD",
  "Belagavi":    "KA-BGM-BGM",
  "Kalaburagi":  "KA-GBG-GBG",
  "Ballari":     "KA-BLR-BLR",
  "Shivamogga":  "KA-SMG-SMG",
  "Tumkur":      "KA-TMK-TMK",
  "Raichur":     "KA-RCH-RCH",
  "Vijayapura":  "KA-BJP-BJP",
  "Davanagere":  "KA-DVG-DVG",
  "Udupi":       "KA-UDP-UDP",
  "Hassan":      "KA-HSN-HSN",
  "Mandya":      "KA-MDY-MDY",
  "Chikmagalur": "KA-CKM-CKM",
  "Chitradurga": "KA-CTD-CTD",
  "Kolar":       "KA-KLR-KLR",
  "Bidar":       "KA-BDR-BDR",
  "Gadag":       "KA-GDG-GDG",
  "Hospet":      "KA-HSP-HSP",
  "Bagalkot":    "KA-BGK-BGK"
};

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// POST /api/complaints — create complaint (citizen auth)
router.post('/', authMiddleware, citizenOnly, upload.single('image'), async (req, res) => {
  try {
    const { title, description, category, state, district, city, lat, lng, isPublic } = req.body;

    if (!title || !description || !category || !state || !district || !city) {
      return res.status(400).json({ message: 'Title, description, category, state, district, and city are required.' });
    }

    if (!CATEGORY_MAP[category]) {
      return res.status(400).json({ message: 'Invalid category.' });
    }

    const cityBase = CITY_CODE_MAP[city] || 'KA-MYS-HUN';
    const deptCode = CATEGORY_MAP[category];
    const assignedOfficeCode = `${cityBase}-${deptCode}`;

    let severity;
    let aiMeta = {};
    if (!req.body.severity) {
      try {
        const ai = await classifyText({ title, description });
        severity = ai.severity;
        aiMeta = { source: ai.source, confidence: ai.confidence };
      } catch (_) {}
    } else if (['low', 'medium', 'high', 'critical'].includes(req.body.severity)) {
      severity = req.body.severity;
    }

    if (req.body.imageLabel) {
      aiMeta.imageLabel = String(req.body.imageLabel).slice(0, 80);
    }
    if (typeof req.body.imageMatch !== 'undefined') {
      aiMeta.imageMatch = String(req.body.imageMatch) === 'true';
    }

    const complaint = await Complaint.create({
      title,
      description,
      category,
      state,
      district,
      city,
      location: {
        lat: lat ? parseFloat(lat) : 0,
        lng: lng ? parseFloat(lng) : 0
      },
      imageUrl: req.file ? `/uploads/${req.file.filename}` : '',
      citizenId: req.user.id,
      assignedOfficeCode,
      isPublic: isPublic !== 'false',
      ...(severity ? { severity } : {}),
      aiMeta
    });

    try { emitComplaint('complaint:created', complaint); } catch (_) {}

    res.status(201).json({ complaint, assignedOfficeCode });
  } catch (err) {
    console.error('Create complaint error:', err);
    res.status(500).json({ message: 'Server error.' });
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
      { $limit: parseInt(limit) || 50 }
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

// GET /api/complaints/assigned — complaints for staff's officeCode (staff auth)
router.get('/assigned', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { officeCode, role } = req.user;
    const { status } = req.query;
    let filter = {};

    if (role === 'head') {
      // Head sees all complaints in the city (officeCode is like "KA-MYS-HUN")
      filter.assignedOfficeCode = { $regex: new RegExp(`^${officeCode}`) };
    } else {
      // Officer sees only their department
      filter.assignedOfficeCode = officeCode;
    }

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

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    );

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    try { emitComplaint('complaint:status', complaint); } catch (_) {}

    res.json(complaint);
  } catch (err) {
    console.error('Update status error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/complaints/:id/upvote — toggle upvote (citizen auth)
router.post('/:id/upvote', authMiddleware, citizenOnly, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    const citizenId = req.user.id;
    const index = complaint.upvotes.findIndex(id => id.toString() === citizenId);

    if (index > -1) {
      complaint.upvotes.splice(index, 1);
    } else {
      complaint.upvotes.push(citizenId);
    }

    await complaint.save();
    try { emitComplaint('complaint:upvoted', complaint); } catch (_) {}

    res.json({ upvotes: complaint.upvotes, count: complaint.upvotes.length });
  } catch (err) {
    console.error('Upvote error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
