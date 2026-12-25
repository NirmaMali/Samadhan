const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');

const { CATEGORY_MAP, CITY_CODE_MAP, cityName, departmentCodes } = require('../utils/routing');
const { optionalAuth } = require('../middleware/authMiddleware');
const DEPT_CODES = Object.values(CATEGORY_MAP);

function isLocalHead(user, cityBase) {
  return user?.type === 'staff' && user.role === 'head' && !user.mustResetPassword && user.officeCode === cityBase;
}

// GET /api/stats/heatmap — public complaint heatmap
router.get('/heatmap', optionalAuth, async (req, res) => {
  try {
    const { city, category, status } = req.query;
    const filter = { isPublic: true };
    if (city) {
      const name = cityName(city);
      if (!name) return res.status(404).json({ message: 'City not found.' });
      const cityBase = CITY_CODE_MAP[name];
      filter.assignedOfficeCode = { $in: departmentCodes(cityBase) };
      if (isLocalHead(req.user, cityBase)) delete filter.isPublic;
    }
    if (category) filter.category = String(category).slice(0, 20);
    if (status) filter.status = String(status).slice(0, 20);

    const complaints = await Complaint.find(filter).select('location upvotes category status severity').limit(2000).lean();
    const severityBonus = { low: 0, medium: 0.5, high: 1, critical: 1.5 };
    const points = [];

    for (const complaint of complaints) {
      const { lat, lng } = complaint.location || {};
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 ||
          Math.abs(lng) > 180 || (lat === 0 && lng === 0)) continue;
      const upvotes = Array.isArray(complaint.upvotes) ? complaint.upvotes.length : 0;
      const severity = complaint.severity || 'medium';
      const weight = Math.min(10, 1 + (0.5 * upvotes) + (severityBonus[severity] || 0));
      points.push({ lat, lng, weight, category: complaint.category, status: complaint.status, severity });
    }

    res.json({ points, total: points.length });
  } catch (err) {
    console.error('Heatmap stats error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/stats/:city — per-department stats for a city
router.get('/:city', optionalAuth, async (req, res) => {
  try {
    const city = cityName(req.params.city);
    const cityBase = CITY_CODE_MAP[city];

    if (!cityBase) {
      return res.status(404).json({ message: 'City not found.' });
    }

    // Fetch all complaints for this city using officeCode prefix
    const complaints = await Complaint.find({
      assignedOfficeCode: { $in: departmentCodes(cityBase) },
      ...(!isLocalHead(req.user, cityBase) && { isPublic: true })
    }).select('assignedOfficeCode status createdAt resolvedAt');

    const stats = {};

    for (const dept of DEPT_CODES) {
      const code = `${cityBase}-${dept}`;
      const deptComplaints = complaints.filter(c => c.assignedOfficeCode === code);

      const total = deptComplaints.length;
      const open = deptComplaints.filter(c => c.status === 'open').length;
      const inProgress = deptComplaints.filter(c => c.status === 'in-progress').length;
      const resolved = deptComplaints.filter(c => c.status === 'resolved').length;
      const closed = deptComplaints.filter(c => c.status === 'closed').length;

      // Calculate avg resolution days
      const resolvedComplaints = deptComplaints.filter(c => c.resolvedAt);
      let avgResolutionDays = 0;
      if (resolvedComplaints.length > 0) {
        const totalDays = resolvedComplaints.reduce((sum, c) => {
          const diff = (new Date(c.resolvedAt) - new Date(c.createdAt)) / (1000 * 60 * 60 * 24);
          return sum + diff;
        }, 0);
        avgResolutionDays = Math.round((totalDays / resolvedComplaints.length) * 10) / 10;
      }

      stats[dept] = {
        total,
        open,
        inProgress,
        resolved,
        closed,
        resolutionRate: total > 0 ? Math.round(((resolved + closed) / total) * 100) : 0,
        avgResolutionDays
      };
    }

    // Overall stats
    const totalAll = complaints.length;
    const resolvedAll = complaints.filter(c => c.status === 'resolved' || c.status === 'closed').length;

    res.json({
      city,
      departments: stats,
      overall: {
        total: totalAll,
        resolved: resolvedAll,
        resolutionRate: totalAll > 0 ? Math.round((resolvedAll / totalAll) * 100) : 0
      }
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;

