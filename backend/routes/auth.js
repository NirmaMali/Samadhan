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

// --- City Head credentials (hardcoded, one per Karnataka city) ---
const CITY_HEADS = {
  "Bangalore":   { email: "head@bbmpmun.in",     password: "head123", officeCode: "KA-BNG-BNG" },
  "Mysore":      { email: "head@mysurmun.in",     password: "head123", officeCode: "KA-MYS-MYS" },
  "Hunsur":      { email: "head@hunsurmun.in",    password: "head123", officeCode: "KA-MYS-HUN" },
  "Mangalore":   { email: "head@mangalmun.in",    password: "head123", officeCode: "KA-DK-MNG" },
  "Hubli":       { email: "head@hublimun.in",     password: "head123", officeCode: "KA-DWD-HBL" },
  "Dharwad":     { email: "head@dharwadmun.in",   password: "head123", officeCode: "KA-DWD-DWD" },
  "Belagavi":    { email: "head@belagavimun.in",  password: "head123", officeCode: "KA-BGM-BGM" },
  "Kalaburagi":  { email: "head@gulbargamun.in",  password: "head123", officeCode: "KA-GBG-GBG" },
  "Ballari":     { email: "head@ballarimun.in",   password: "head123", officeCode: "KA-BLR-BLR" },
  "Shivamogga":  { email: "head@shimogamun.in",   password: "head123", officeCode: "KA-SMG-SMG" },
  "Tumkur":      { email: "head@tumkurmun.in",    password: "head123", officeCode: "KA-TMK-TMK" },
  "Raichur":     { email: "head@raichurmun.in",   password: "head123", officeCode: "KA-RCH-RCH" },
  "Vijayapura":  { email: "head@vijaypuramun.in", password: "head123", officeCode: "KA-BJP-BJP" },
  "Davanagere":  { email: "head@davangmun.in",    password: "head123", officeCode: "KA-DVG-DVG" },
  "Udupi":       { email: "head@udupimun.in",     password: "head123", officeCode: "KA-UDP-UDP" },
  "Hassan":      { email: "head@hassanmun.in",    password: "head123", officeCode: "KA-HSN-HSN" },
  "Mandya":      { email: "head@mandyamun.in",    password: "head123", officeCode: "KA-MDY-MDY" },
  "Chikmagalur": { email: "head@chikmun.in",      password: "head123", officeCode: "KA-CKM-CKM" },
  "Chitradurga": { email: "head@chitramun.in",    password: "head123", officeCode: "KA-CTD-CTD" },
  "Kolar":       { email: "head@kolarmun.in",     password: "head123", officeCode: "KA-KLR-KLR" },
  "Bidar":       { email: "head@bidarmun.in",     password: "head123", officeCode: "KA-BDR-BDR" },
  "Gadag":       { email: "head@gadagmun.in",     password: "head123", officeCode: "KA-GDG-GDG" },
  "Hospet":      { email: "head@hospetmun.in",    password: "head123", officeCode: "KA-HSP-HSP" },
  "Bagalkot":    { email: "head@bagalkmun.in",    password: "head123", officeCode: "KA-BGK-BGK" },
};

// Build a quick email→city lookup for O(1) matching
const headEmailMap = {};
for (const [city, creds] of Object.entries(CITY_HEADS)) {
  headEmailMap[creds.email.toLowerCase()] = { ...creds, city };
}

// --- City Staff credentials (hardcoded, one set per Karnataka city) ---
const CITY_STAFF = {
  "Bangalore":   [
    { role: "Water Officer",       email: "water@bbmpmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@bbmpmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@bbmpmun.in",     password: "staff123" },
  ],
  "Mysore":      [
    { role: "Water Officer",       email: "water@mysurmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@mysurmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@mysurmun.in",    password: "staff123" },
  ],
  "Hunsur":      [
    { role: "Water Officer",       email: "water@hunsurmun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@hunsurmun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@hunsurmun.in",   password: "staff123" },
  ],
  "Mangalore":   [
    { role: "Water Officer",       email: "water@mangalmun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@mangalmun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@mangalmun.in",   password: "staff123" },
  ],
  "Hubli":       [
    { role: "Water Officer",       email: "water@hublimun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@hublimun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@hublimun.in",    password: "staff123" },
  ],
  "Dharwad":     [
    { role: "Water Officer",       email: "water@dharwadmun.in", password: "staff123" },
    { role: "Roads Officer",       email: "roads@dharwadmun.in", password: "staff123" },
    { role: "Electricity Officer", email: "elec@dharwadmun.in",  password: "staff123" },
  ],
  "Belagavi":    [
    { role: "Water Officer",       email: "water@belagavimun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@belagavimun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@belagavimun.in",   password: "staff123" },
  ],
  "Kalaburagi":  [
    { role: "Water Officer",       email: "water@gulbargamun.in", password: "staff123" },
    { role: "Roads Officer",       email: "roads@gulbargamun.in", password: "staff123" },
    { role: "Electricity Officer", email: "elec@gulbargamun.in",  password: "staff123" },
  ],
  "Ballari":     [
    { role: "Water Officer",       email: "water@ballarimun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@ballarimun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@ballarimun.in",   password: "staff123" },
  ],
  "Shivamogga":  [
    { role: "Water Officer",       email: "water@shimogamun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@shimogamun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@shimogamun.in",   password: "staff123" },
  ],
  "Tumkur":      [
    { role: "Water Officer",       email: "water@tumkurmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@tumkurmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@tumkurmun.in",    password: "staff123" },
  ],
  "Raichur":     [
    { role: "Water Officer",       email: "water@raichurmun.in",  password: "staff123" },
    { role: "Roads Officer",       email: "roads@raichurmun.in",  password: "staff123" },
    { role: "Electricity Officer", email: "elec@raichurmun.in",   password: "staff123" },
  ],
  "Vijayapura":  [
    { role: "Water Officer",       email: "water@vijaypuramun.in", password: "staff123" },
    { role: "Roads Officer",       email: "roads@vijaypuramun.in", password: "staff123" },
    { role: "Electricity Officer", email: "elec@vijaypuramun.in",  password: "staff123" },
  ],
  "Davanagere":  [
    { role: "Water Officer",       email: "water@davangmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@davangmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@davangmun.in",    password: "staff123" },
  ],
  "Udupi":       [
    { role: "Water Officer",       email: "water@udupimun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@udupimun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@udupimun.in",     password: "staff123" },
  ],
  "Hassan":      [
    { role: "Water Officer",       email: "water@hassanmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@hassanmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@hassanmun.in",    password: "staff123" },
  ],
  "Mandya":      [
    { role: "Water Officer",       email: "water@mandyamun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@mandyamun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@mandyamun.in",    password: "staff123" },
  ],
  "Chikmagalur": [
    { role: "Water Officer",       email: "water@chikmun.in",     password: "staff123" },
    { role: "Roads Officer",       email: "roads@chikmun.in",     password: "staff123" },
    { role: "Electricity Officer", email: "elec@chikmun.in",      password: "staff123" },
  ],
  "Chitradurga": [
    { role: "Water Officer",       email: "water@chitramun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@chitramun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@chitramun.in",    password: "staff123" },
  ],
  "Kolar":       [
    { role: "Water Officer",       email: "water@kolarmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@kolarmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@kolarmun.in",     password: "staff123" },
  ],
  "Bidar":       [
    { role: "Water Officer",       email: "water@bidarmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@bidarmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@bidarmun.in",     password: "staff123" },
  ],
  "Gadag":       [
    { role: "Water Officer",       email: "water@gadagmun.in",    password: "staff123" },
    { role: "Roads Officer",       email: "roads@gadagmun.in",    password: "staff123" },
    { role: "Electricity Officer", email: "elec@gadagmun.in",     password: "staff123" },
  ],
  "Hospet":      [
    { role: "Water Officer",       email: "water@hospetmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@hospetmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@hospetmun.in",    password: "staff123" },
  ],
  "Bagalkot":    [
    { role: "Water Officer",       email: "water@bagalkmun.in",   password: "staff123" },
    { role: "Roads Officer",       email: "roads@bagalkmun.in",   password: "staff123" },
    { role: "Electricity Officer", email: "elec@bagalkmun.in",    password: "staff123" },
  ],
};

// Build email→{city, role, password} lookup for staff
const staffEmailMap = {};
for (const [city, staffList] of Object.entries(CITY_STAFF)) {
  for (const s of staffList) {
    staffEmailMap[s.email.toLowerCase()] = { ...s, city };
  }
}

// Map role name to department code for officeCode generation
const ROLE_TO_DEPT = {
  "Water Officer":       "WTR",
  "Roads Officer":       "RDS",
  "Electricity Officer": "ELE",
};

// POST /api/auth/staff-login
router.post('/staff-login', async (req, res) => {
  try {
    const { email, password, city } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required.' });
    }

    const normalizedEmail = email.toLowerCase();

    // --- Step 1: Check against hardcoded City Head credentials ---
    const headEntry = headEmailMap[normalizedEmail];
    if (headEntry) {
      if (password !== headEntry.password) {
        return res.status(401).json({ message: 'Invalid credentials.' });
      }

      const token = jwt.sign(
        {
          id: `head-${headEntry.city.toLowerCase().replace(/\s/g, '-')}`,
          type: 'staff',
          role: 'head',
          officeCode: headEntry.officeCode,
          city: headEntry.city,
          name: 'Municipal Head'
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        token,
        staff: {
          id: `head-${headEntry.city.toLowerCase().replace(/\s/g, '-')}`,
          name: 'Municipal Head',
          email: headEntry.email,
          role: 'head',
          officeCode: headEntry.officeCode,
          city: headEntry.city,
          mustResetPassword: false
        }
      });
    }

    // --- Step 2: Check against hardcoded City Staff credentials ---
    const staffEntry = staffEmailMap[normalizedEmail];
    if (staffEntry) {
      if (password !== staffEntry.password) {
        return res.status(401).json({ message: 'Invalid credentials.' });
      }

      const deptCode = ROLE_TO_DEPT[staffEntry.role] || 'GEN';
      const cityHeadData = CITY_HEADS[staffEntry.city];
      const staffOfficeCode = cityHeadData
        ? `${cityHeadData.officeCode}-${deptCode}`
        : `KA-${deptCode}`;

      const staffId = `officer-${staffEntry.city.toLowerCase().replace(/\s/g, '-')}-${deptCode.toLowerCase()}`;

      const token = jwt.sign(
        {
          id: staffId,
          type: 'staff',
          role: 'officer',
          officeCode: staffOfficeCode,
          city: staffEntry.city,
          name: staffEntry.role
        },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
      );

      return res.json({
        token,
        staff: {
          id: staffId,
          name: staffEntry.role,
          email: staffEntry.email,
          role: 'officer',
          officeCode: staffOfficeCode,
          city: staffEntry.city,
          mustResetPassword: false
        }
      });
    }

    // --- Step 3: Fall back to existing Staff collection in MongoDB ---
    const staff = await Staff.findOne({ email: normalizedEmail });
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
