const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const Staff = require('../models/Staff');
const { authMiddleware, staffOnly, headOnly } = require('../middleware/authMiddleware');

const DEPT_MAP = {
  water: 'WTR',
  roads: 'RDS',
  electricity: 'ELE',
  sanitation: 'SAN',
  parks: 'PRK'
};

// POST /api/staff/create — head only, creates officer account
router.post('/create', authMiddleware, staffOnly, headOnly, async (req, res) => {
  try {
    const { name, email, department, password } = req.body;

    if (!name || !email || !department || !password) {
      return res.status(400).json({ message: 'Name, email, department, and password are required.' });
    }

    if (!DEPT_MAP[department]) {
      return res.status(400).json({ message: 'Invalid department. Choose: water, roads, electricity, sanitation, or parks.' });
    }

    // Check if email already exists
    const existing = await Staff.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'A staff member with this email already exists.' });
    }

    // Auto-generate officeCode from head's officeCode + department
    const headOfficeCode = req.user.officeCode; // e.g. "KA-MYS-HUN"
    const deptCode = DEPT_MAP[department];
    const officeCode = `${headOfficeCode}-${deptCode}`;

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const staff = await Staff.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: 'officer',
      officeCode,
      mustResetPassword: true
    });

    // Simulated email notification
    console.log(`\n[SAMADHAN EMAIL] To: ${staff.email} | Temp Password: ${password} | Login: http://localhost:3001\n`);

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
      officeCode: { $regex: new RegExp(`^${headOfficeCode}`) }
    })
    .select('-password')
    .sort({ createdAt: -1 });

    res.json(staffList);
  } catch (err) {
    console.error('List staff error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// DELETE /api/staff/:id — head only, delete staff
router.delete('/:id', authMiddleware, staffOnly, headOnly, async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);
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

    await Staff.findByIdAndDelete(req.params.id);
    res.json({ message: 'Staff member deleted successfully.' });
  } catch (err) {
    console.error('Delete staff error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// PUT /api/staff/reset-password — officer auth, updates password + clears flag
router.put('/reset-password', authMiddleware, staffOnly, async (req, res) => {
  try {
    const { newPassword, confirmPassword } = req.body;

    if (!newPassword || !confirmPassword) {
      return res.status(400).json({ message: 'New password and confirmation are required.' });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: 'Passwords do not match.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await Staff.findByIdAndUpdate(req.user.id, {
      password: hashedPassword,
      mustResetPassword: false
    });

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
