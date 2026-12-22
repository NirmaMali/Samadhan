const express = require('express');
const multer = require('multer');
const rateLimit = require('express-rate-limit').rateLimit;
const { authMiddleware, citizenOnly } = require('../middleware/authMiddleware');
const { classifyText, analyzeImage } = require('../services/aiService');

const router = express.Router();
const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPEG, PNG, and WebP images are allowed.'));
  }
});

router.post('/classify', limiter, authMiddleware, citizenOnly, async (req, res) => {
  try {
    const result = await classifyText({
      title: String(req.body.title || '').slice(0, 300),
      description: String(req.body.description || '').slice(0, 1500)
    });
    return res.json(result);
  } catch (_) {
    const fallback = require('../services/aiService').keywordFallback(
      `${req.body.title || ''} ${req.body.description || ''}`
    );
    return res.json(fallback);
  }
});

router.post('/analyze-image', limiter, authMiddleware, citizenOnly, imageUpload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Image is required.', fallback: true });
  const result = await analyzeImage(req.file.buffer, req.file.mimetype);
  if (!result) return res.status(503).json({ error: 'AI image analysis unavailable.', fallback: true });
  return res.json(result);
});

module.exports = router;
