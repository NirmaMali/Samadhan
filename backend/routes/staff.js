const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Staff = require('../models/Staff');
const { authMiddleware, staffOnly, headOnly, staffToken } = require('../middleware/authMiddleware');
const { demoStaff } = require('../utils/demoStaff');
const { CATEGORY_MAP, departmentCodes } = require('../utils/routing');
const { getIO } = require('../utils/realtime');

// POST /api/staff/create — head only, creates officer account
router.post('/create', authMiddleware, staffOnly, headOnly, async (req, res) => {
  try {
    const { name, email, department, password } = req.body;

    if (![name, email, department, password].every(v => typeof v === 'string' && v.trim())) {
      return res.status(400).json({ message: 'Name, email, department, and password are required.' });
    }

    if (password.length < 6 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: 'Enter a valid email and a password of at least 6 characters.' });
    }
    if (!Object.hasOwn(CATEGORY_MAP, department)) {
      return res.status(400).json({ message: 'Invalid department. Choose: water, roads, electricity, sanitation, parks or other.' });
    }

    // Check if email already exists
    const address = email.trim().toLowerCase();
    const existing = demoStaff(address) || await Staff.exists({ email: address });
    if (existing) {
      return res.status(400).json({ message: 'A staff member with this email already exists.' });
    }

    // Auto-generate officeCode from head's officeCode + department
    const headOfficeCode = req.user.officeCode; // e.g. "KA-MYS-HUN"
    const deptCode = CATEGORY_MAP[department];
    const officeCode = `${headOfficeCode}-${deptCode}`;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const staff = await Staff.create({
      name,
      email: address,
      password: hashedPassword,
      role: 'officer',
      officeCode,
      mustResetPassword: true
    });

    res.status(201).json({
      staff: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        officeCode: staff.officeCode,
        mustResetPassword: staff.mustResetPassword,
        createdAt: staff.createdAt
      },
      tempPassword: password
    });
  } catch (err) {
    console.error('Create staff error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// GET /api/staff/list — head only, list all staff under officeCode
router.get('/list', authMiddleware, staffOnly, headOnly, async (req, res) => {
  try {
    const headOfficeCode = req.user.officeCode; // e.g. "KA-MYS-HUN"
    const staffList = await Staff.find({
      role: 'officer', officeCode: { $in: departmentCodes(headOfficeCode) }
    })
    .select('-password')
    .sort({ createdAt: -1 });

    res.json(staffList.map(s => ({ ...s.toObject(), canDelete: !demoStaff(s.email) })));
  } catch (err) {
    console.error('List staff error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/staff/:id — head only, delete staff
router.delete('/:id', authMiddleware, staffOnly, headOnly, async (req, res) => {
  try {
    if (!/^[a-f0-9]{24}$/i.test(req.params.id)) return res.sendStatus(400);
    const staff = await Staff.findOne({ _id: req.params.id,
      officeCode: { $in: departmentCodes(req.user.officeCode) } });
    if (!staff) {
      return res.status(404).json({ message: 'Staff member not found.' });
    }

    // Prevent head from deleting themselves
    if (staff._id.toString() === req.user.id) {
      return res.status(400).json({ message: 'Cannot delete your own account.' });
    }

    // Prevent deleting other heads
    if (staff.role === 'head') {
      return res.status(400).json({ message: 'Cannot delete a head account.' });
    }

    if (demoStaff(staff.email)) return res.status(400).json({ message: 'Built-in demo account.' });
    await Staff.deleteOne({ _id: staff._id, officeCode: staff.officeCode, role: 'officer' });
    getIO()?.in('staff:' + staff._id).disconnectSockets(true);
    res.json({ message: 'Staff member deleted successfully.' });
  } catch (err) {
    console.error('Delete staff error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/staff/reset-password — officer auth, updates password + clears flag
router.put('/reset-password', authMiddleware, async (req, res) => {
  if (req.user.type !== 'staff' || req.user.role !== 'officer') return res.sendStatus(403);
  try {
    const { newPassword, confirmPassword } = req.body;

    if (typeof newPassword !== 'string' || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'New password and confirmation are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const staff = await Staff.findByIdAndUpdate(req.user.id, {
      password: hashedPassword,
      mustResetPassword: false,
      $inc: { sessionVersion: 1 }
    }, { new: true });
    if (!staff) return res.sendStatus(404);
    getIO()?.in('staff:' + staff._id).disconnectSockets(true);
    res.json({ message: 'Password updated successfully.', token: staffToken(staff) });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
