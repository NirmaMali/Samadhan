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

function demoStaff(email) {
  if (process.env.ENABLE_DEMO_STAFF === 'false') return null;
  if (Object.hasOwn(headEmailMap, email)) {
    return { ...headEmailMap[email], name: 'Municipal Head', role: 'head' };
  }
  if (!Object.hasOwn(staffEmailMap, email)) return null;
  const entry = staffEmailMap[email];
  return { ...entry, role: 'officer', name: entry.role,
    officeCode: CITY_HEADS[entry.city].officeCode + '-' + ROLE_TO_DEPT[entry.role] };
}

module.exports = { demoStaff, CITY_HEADS, CITY_STAFF };
