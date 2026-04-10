const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Citizen = require('../models/Citizen');
const Staff = require('../models/Staff');

// In-memory OTP store
const otpStore = {};

// POST /api/auth/send-otp
router.post('/send-otp', async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone || !/^\d{10}$/.test(phone)) {
      return res.status(400).json({ message: 'Valid 10-digit phone number required.' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    otpStore[phone] = { otp, expiry };

    console.log(`[OTP] Phone: ${phone} → OTP: ${otp} (expires: ${expiry.toISOString()})`);

    res.json({ message: 'OTP sent successfully.', otp });
  } catch (err) {
    console.error('Send OTP error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', async (req, res) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) {
      return res.status(400).json({ message: 'Phone and OTP required.' });
    }

    const stored = otpStore[phone];
    if (!stored) {
      return res.status(400).json({ message: 'No OTP found for this number. Request a new one.' });
    }

    if (new Date() > stored.expiry) {
      delete otpStore[phone];
      return res.status(400).json({ message: 'OTP expired. Request a new one.' });
    }

    if (stored.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP.' });
    }

    delete otpStore[phone];

    let citizen = await Citizen.findOne({ phone });
    if (!citizen) {
      citizen = await Citizen.create({ phone });
    }

    const token = jwt.sign(
      { id: citizen._id, type: 'citizen', phone: citizen.phone },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, citizen: { id: citizen._id, name: citizen.name, phone: citizen.phone } });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/auth/aadhaar-login
router.post('/aadhaar-login', async (req, res) => {
  try {
    const { aadhaar } = req.body;
    if (!aadhaar) {
      return res.status(400).json({ message: 'Aadhaar number required.' });
    }

    const cleaned = aadhaar.replace(/\s/g, '');
    if (!/^\d{12}$/.test(cleaned)) {
      return res.status(400).json({ message: 'Aadhaar must be exactly 12 digits.' });
    }

    const lastFour = cleaned.slice(-4);

    let citizen = await Citizen.findOne({ aadhaar: lastFour });
    if (!citizen) {
      citizen = await Citizen.create({ aadhaar: lastFour });
    }

    const token = jwt.sign(
      { id: citizen._id, type: 'citizen', aadhaar: lastFour },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, citizen: { id: citizen._id, name: citizen.name, aadhaar: lastFour } });
  } catch (err) {
    console.error('Aadhaar login error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

// POST /api/auth/staff-login
router.post('/staff-login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required.' });
    }

    const staff = await Staff.findOne({ email: email.toLowerCase() });
    if (!staff) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const isMatch = await bcrypt.compare(password, staff.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    // Update last login timestamp
    staff.lastLogin = new Date();
    await staff.save();

    const token = jwt.sign(
      { id: staff._id, type: 'staff', role: staff.role, officeCode: staff.officeCode, name: staff.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      staff: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        officeCode: staff.officeCode,
        mustResetPassword: staff.mustResetPassword
      }
    });
  } catch (err) {
    console.error('Staff login error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
});

module.exports = router;
