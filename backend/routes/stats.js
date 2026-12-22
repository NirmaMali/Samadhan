const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');

const DEPT_CODES = ['WTR', 'RDS', 'ELE', 'SAN', 'PRK', 'OTH'];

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

// GET /api/stats/heatmap — public complaint heatmap
router.get('/heatmap', async (req, res) => {
  try {
    const { city, category, status } = req.query;
    const filter = {};

    if (city) {
      const cityBase = CITY_CODE_MAP[city];
      if (cityBase) {
        filter.assignedOfficeCode = { $regex: new RegExp(`^${cityBase}`) };
      } else {
        filter.city = { $regex: new RegExp(String(city).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') };
      }
    }
    if (category) filter.category = String(category).slice(0, 20);
    if (status) filter.status = String(status).slice(0, 20);

    const complaints = await Complaint.find(filter).limit(2000).lean();
    const severityBonus = { low: 0, medium: 0.5, high: 1, critical: 1.5 };
    const points = [];

    for (const complaint of complaints) {
      const lat = Number(complaint.location && complaint.location.lat);
      const lng = Number(complaint.location && complaint.location.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const upvotes = Array.isArray(complaint.upvotes) ? complaint.upvotes.length : 0;
      const weight = Math.min(10, 1 + (0.5 * upvotes) + (severityBonus[complaint.severity] || 0));
      points.push({ lat, lng, weight, category: complaint.category, status: complaint.status, severity: complaint.severity });
    }

    res.json({ points, total: points.length });
  } catch (err) {
    console.error('Heatmap stats error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/stats/:city — per-department stats for a city
router.get('/:city', async (req, res) => {
  try {
    const city = req.params.city;
    const cityBase = CITY_CODE_MAP[city];

    if (!cityBase) {
      return res.status(404).json({ message: 'City not found.' });
    }

    // Fetch all complaints for this city using officeCode prefix
    const complaints = await Complaint.find({
      assignedOfficeCode: { $regex: new RegExp(`^${cityBase}`) }
    });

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

