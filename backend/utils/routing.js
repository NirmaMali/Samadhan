const CATEGORY_MAP = {
  water: 'WTR',
  roads: 'RDS',
  electricity: 'ELE',
  sanitation: 'SAN',
  parks: 'PRK',
  other: 'OTH'
};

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

function officeCode(city, category) {
  if (!Object.hasOwn(CITY_CODE_MAP, city) || !Object.hasOwn(CATEGORY_MAP, category)) return null;
  return CITY_CODE_MAP[city] + '-' + CATEGORY_MAP[category];
}

function cityName(input) {
  const value = String(input || '').trim().toLowerCase();
  return Object.keys(CITY_CODE_MAP).find(name => name.toLowerCase() === value);
}

function departmentCodes(cityCode) {
  return Object.values(CATEGORY_MAP).map(code => cityCode + '-' + code);
}

function assignedTo({ officeCode, role }) {
  return { assignedOfficeCode: role === 'head' ? { $in: departmentCodes(officeCode) } : officeCode };
}

module.exports = { CATEGORY_MAP, CITY_CODE_MAP, officeCode, cityName, departmentCodes, assignedTo };
