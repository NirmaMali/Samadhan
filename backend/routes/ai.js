const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { authMiddleware, citizenOnly } = require('../middleware/authMiddleware');
const photo = require('../middleware/photo');
const { classifyText, analyzeImage } = require('../services/aiService');
const { CATEGORY_MAP, officeCode } = require('../utils/routing');

const router = express.Router();
router.use(authMiddleware, citizenOnly, rateLimit({
  windowMs: 60000, limit: 30, keyGenerator: req => req.user.id,
  standardHeaders: true, legacyHeaders: false
}));

router.post('/classify', async (req, res, next) => {
  const { title, description, city } = req.body;
  if (typeof description !== 'string' || !description.trim() ||
      (title != null && typeof title !== 'string') || (city != null && typeof city !== 'string')) {
    return res.status(400).json({ message: 'Provide a description and use text for the title and city.' });
  }
  try {
    const result = await classifyText({ title: title || '', description });
    res.json({ ...result, department: CATEGORY_MAP[result.category], assignedOfficeCode: officeCode(city, result.category) });
  } catch (err) { next(err); }
});

router.post('/analyze-image', photo, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: 'Image is required.' });
  try {
    const result = await analyzeImage(req.file.buffer, req.file.mimetype);
    if (!result) return res.status(503).json({ message: 'Photo check unavailable.' });
    res.json(result);
  } catch (err) { next(err); }
});

module.exports = router;
