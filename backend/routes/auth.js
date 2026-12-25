const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { createHmac, randomInt } = require('node:crypto');
const bcrypt = require('bcryptjs');
const Citizen = require('../models/Citizen');
const Staff = require('../models/Staff');

// In-memory OTP store
const otpStore = new Map();

// POST /api/auth/send-otp
router.post('/send-otp', async (req, res) => {
  try {
    const { phone } = req.body;
    if (typeof phone !== 'string' || !/^\d{10}$/.test(phone)) {
      return res.status(400).json({ message: 'Valid 10-digit phone number required.' });
    }

    const otp = randomInt(100000, 1000000).toString();
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    otpStore.set(phone, { otp, expiry });
    setTimeout(() => {
      if (otpStore.get(phone)?.expiry === expiry) otpStore.delete(phone);
    }, 300000).unref();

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

    const stored = otpStore.get(phone);
    if (!stored) {
      return res.status(400).json({ message: 'No OTP found for this number. Request a new one.' });
    }

    if (new Date() > stored.expiry) {
      otpStore.delete(phone);
      return res.status(400).json({ message: 'OTP expired. Request a new one.' });
    }

    if (stored.otp !== otp) {
      return res.status(400).json({ message: 'Invalid OTP.' });
    }

    otpStore.delete(phone);

    const citizen = await Citizen.findOneAndUpdate({ phone }, { $setOnInsert: { phone } },
      { upsert: true, new: true, runValidators: true });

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
    if (typeof aadhaar !== 'string' || !aadhaar) {
      return res.status(400).json({ message: 'Aadhaar number required.' });
    }

    const cleaned = aadhaar.replace(/\s/g, '');
    if (!/^\d{12}$/.test(cleaned)) {
      return res.status(400).json({ message: 'Aadhaar must be exactly 12 digits.' });
    }

    const lastFour = cleaned.slice(-4);

    // Only pre-existing demo accounts retain the previous suffix-only identity.
    let citizen = await Citizen.findOne({ aadhaar: lastFour, aadhaarKey: { $exists: false } });
    if (!citizen) {
      const key = process.env.DEMO_ID_SECRET || process.env.JWT_SECRET;
      const aadhaarKey = createHmac('sha256', key).update('demo-id:' + cleaned).digest('hex');
      citizen = await Citizen.findOneAndUpdate({ aadhaarKey }, { $setOnInsert: { aadhaar: lastFour, aadhaarKey } },
        { new: true, upsert: true, runValidators: true });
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

const { demoStaff } = require('../utils/demoStaff');
const { CITY_CODE_MAP, cityName } = require('../utils/routing');
const { staffToken } = require('../middleware/authMiddleware');

router.post('/staff-login', async (req, res, next) => {
  try {
    const { email, password, city } = req.body;
    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Email and password required.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    const selected = cityName(city);
    const invalid = () => res.status(401).json({ message: 'Invalid city or credentials.' });
    if (city && !selected) return invalid();
    let staff = await Staff.findOne({ email: normalizedEmail });
    if (!staff) {
      // Provision a demo account only on its first successful login.
      const demo = demoStaff(normalizedEmail);
      if (!demo || demo.password !== password || (selected && selected !== demo.city)) return invalid();
      staff = await Staff.findOneAndUpdate({ email: normalizedEmail }, {
        $setOnInsert: { name: demo.name, role: demo.role, officeCode: demo.officeCode,
          password: await bcrypt.hash(password, 10) }
      }, { new: true, upsert: true, runValidators: true });
    }
    const assignedCity = Object.keys(CITY_CODE_MAP).find(name =>
      staff.officeCode === CITY_CODE_MAP[name] || staff.officeCode.startsWith(CITY_CODE_MAP[name] + '-'));
    if (!assignedCity || (selected && selected !== assignedCity) || !(await bcrypt.compare(password, staff.password))) {
      return invalid();
    }
    staff.lastLogin = new Date();
    await staff.save();
    res.json({
      token: staffToken(staff),
      staff: { id: staff._id, name: staff.name, email: staff.email, role: staff.role, city: assignedCity,
        officeCode: staff.officeCode, mustResetPassword: staff.mustResetPassword }
    });
  } catch (error) { next(error); }
});

module.exports = router;
