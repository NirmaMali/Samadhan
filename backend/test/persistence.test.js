const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const http = require('node:http');
const mongoose = require('mongoose');
const { testDatabase, skip } = require('../test-support/database');
const { CITY_CODE_MAP, CATEGORY_MAP, officeCode } = require('../utils/routing');
const { CITY_HEADS, CITY_STAFF, demoStaff } = require('../utils/demoStaff');
const Citizen = require('../models/Citizen');
const Staff = require('../models/Staff');
const Complaint = require('../models/Complaint');
const app = require('../app');

process.env.JWT_SECRET = 'test-application-only';
process.env.ENABLE_DEMO_STAFF = 'true';
delete process.env.GEMINI_API_KEY;

test('all cities map their municipal head, officers and six departments correctly', () => {
  assert.equal(Object.keys(CITY_CODE_MAP).length, 24);
  for (const [city, code] of Object.entries(CITY_CODE_MAP)) {
    assert.equal(demoStaff(CITY_HEADS[city].email).officeCode, code);
    for (const entry of CITY_STAFF[city]) {
      const category = entry.role.split(' ')[0].toLowerCase();
      assert.equal(demoStaff(entry.email).officeCode, officeCode(city, category));
    }
    for (const [category, suffix] of Object.entries(CATEGORY_MAP)) {
      assert.equal(officeCode(city, category), code + '-' + suffix);
    }
  }
});

test('persistence through the same Express app used in production', { skip, timeout: 120000 }, async t => {
  const reconnect = await testDatabase(t);
  let server;
  let base;
  async function listen() {
    server = http.createServer(app).listen(0, '127.0.0.1');
    await once(server, 'listening');
    base = 'http://127.0.0.1:' + server.address().port;
  }
  await listen();
  t.after(() => server.close());

  async function request(path, token, body, status = 200, method = body ? 'POST' : 'GET') {
    const multipart = body instanceof FormData;
    const res = await fetch(base + '/api/' + path, {
      method, headers: {
        ...(token && { Authorization: 'Bearer ' + token }),
        ...(!multipart && body && { 'Content-Type': 'application/json' })
      },
      body: multipart ? body : JSON.stringify(body)
    });
    assert.equal(res.status, status, method + ' ' + path + ' returned ' + res.status);
    return res.headers.get('content-type')?.includes('application/json') ? res.json() : res.text();
  }
  const login = (email, password, city = 'Hunsur', status = 200) =>
    request('auth/staff-login', null, { email, password, city }, status);
  const otpLogin = async phone => {
    const { otp } = await request('auth/send-otp', null, { phone });
    const verified = await request('auth/verify-otp', null, { phone, otp });
    await request('auth/verify-otp', null, { phone, otp }, 400);
    return verified;
  };

  const phone = '0000000111';
  let citizen, head, officer, custom, publicId, privateId;
  const signup = { name: 'Test Officer', email: 'test@sample.invalid', department: 'parks', password: 'temporary-test' };
  const input = { description: 'ಉದ್ಯಾನದಲ್ಲಿ ಬೆಂಚ್ ಮುರಿದಿದೆ', city: 'Hunsur', state: 'Karnataka', district: 'Mysore',
    lat: 12.3035, lng: 76.2961 };
  const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+KDvqeAAAAABJRU5ErkJggg==', 'base64');

  await t.test('OTP sign-in, identity isolation and legacy suffix compatibility', async () => {
    assert.equal((await request('health')).database, 'connected');
    await request('auth/send-otp', null, { phone: '000' }, 400);
    citizen = await otpLogin(phone);
    assert.equal((await otpLogin(phone)).citizen.id, citizen.citizen.id);
    const demo = async aadhaar => (await request('auth/aadhaar-login', null, { aadhaar })).citizen.id;
    const first = await demo('000000009999');
    assert.notEqual(first, await demo('111111119999'));
    assert.equal(first, await demo('0000 0000 9999'));
    const stored = await Citizen.collection.findOne({ _id: new mongoose.Types.ObjectId(first) });
    assert.equal(stored.aadhaar, '9999');
    assert.ok(stored.aadhaarKey && !JSON.stringify(stored).includes('000000009999'));
    const legacy = await Citizen.create({ aadhaar: '1234' });
    assert.equal(await demo('000000001234'), String(legacy._id));
  });

  await t.test('city-specific staff onboarding, password change, session revocation and permissions', async () => {
    head = await login('head@hunsurmun.in', 'head123');
    await login('head@hunsurmun.in', 'head123', 'Mysore', 401);
    await request('staff/list', citizen.token, undefined, 403);
    await request('complaints/assigned', null, undefined, 401);
    custom = (await request('staff/create', head.token, signup, 201)).staff;
    await request('staff/create', head.token, signup, 400);
    const first = await login(signup.email, signup.password);
    assert.equal(first.staff.mustResetPassword, true);
    await request('complaints/assigned', first.token, undefined, 403);
    const changed = await request('staff/reset-password', first.token,
      { newPassword: 'updated-test', confirmPassword: 'updated-test' }, 200, 'PUT');
    await request('complaints/assigned', first.token, undefined, 401);
    await request('complaints/assigned', changed.token);
    await login(signup.email, signup.password, 'Hunsur', 401);
    officer = await login(signup.email, 'updated-test');
    const list = await request('staff/list', head.token);
    assert.equal(list.length, 1);
    assert.ok(list[0].lastLogin && !list[0].password && !list[0].mustResetPassword);
    assert.notEqual((await Staff.findById(custom.id)).password, 'updated-test');
    const otherHead = await login('head@mysurmun.in', 'head123', 'Mysore');
    await request('staff/' + custom.id, otherHead.token, undefined, 404, 'DELETE');
  });

  await t.test('invalid previews, privacy options, oversized uploads and status filters return client errors', async () => {
    await request('ai/classify', citizen.token, { ...input, title: [] }, 400);
    await request('ai/classify', citizen.token, { ...input, city: [] }, 400);
    await request('complaints', citizen.token, { ...input, isPublic: 'no' }, 400);
    await request('complaints/assigned?status=unexpected', officer.token, undefined, 400);
    const large = new FormData();
    large.append('image', new Blob([pixel, Buffer.alloc(5 * 1024 * 1024)], { type: 'image/png' }), 'large.png');
    await request('complaints', citizen.token, large, 400);
    assert.equal(await Complaint.countDocuments(), 0);
    const invalid = await fetch(base + '/api/complaints', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
    });
    assert.equal(invalid.status, 400);
    assert.equal((await request('health')).database, 'connected');
  });

  await t.test('public and private reports, photo bytes, saved votes and status timestamps', async () => {
    const form = new FormData();
    for (const [key, value] of Object.entries({ ...input, isPublic: false })) form.append(key, value);
    form.append('image', new Blob([pixel], { type: 'image/png' }), 'sample.png');
    const hidden = (await request('complaints', citizen.token, form, 201)).complaint;
    privateId = hidden._id;
    assert.equal(hidden.assignedOfficeCode, 'KA-MYS-HUN-PRK');
    assert.equal(hidden.photo, undefined);
    assert.equal((await fetch(base + hidden.imageUrl)).status, 404);
    assert.deepEqual(Buffer.from((await Complaint.findById(privateId).select('+photo')).photo.data), pixel);
    const invalid = new FormData();
    invalid.append('image', new Blob(['not a picture'], { type: 'image/png' }), 'fake.png');
    await request('ai/analyze-image', citizen.token, invalid, 400);
    await request('complaints', citizen.token, { ...input, city: 'MissingCity' }, 400);
    const report = (await request('complaints', citizen.token, input, 201)).complaint;
    publicId = report._id;
    await request('complaints/' + publicId + '/upvote', citizen.token, {}, 200, 'PUT');
    const url = 'complaints/' + publicId + '/status';
    const done = await request(url, officer.token, { status: 'resolved' }, 200, 'PUT');
    assert.ok(done.resolvedAt);
    assert.equal((await request(url, officer.token, { status: 'closed' }, 200, 'PUT')).resolvedAt, done.resolvedAt);
    const closed = await request('stats/Hunsur');
    assert.equal(closed.departments.PRK.closed, 1);
    assert.equal(closed.departments.PRK.resolutionRate, 100);
    assert.equal(closed.overall.resolved, 1);
    assert.equal((await request(url, officer.token, { status: 'open' }, 200, 'PUT')).resolvedAt, null);
    await request(url, officer.token, { status: 'in-progress' }, 200, 'PUT');
    assert.equal((await Complaint.findById(publicId)).upvotes.length, 1);
    await request('complaints/not-an-id/status', officer.token, { status: 'open' }, 400, 'PUT');
  });

  await t.test('legacy reports have a consistent default severity without rewriting documents', async () => {
    const filter = { _id: new mongoose.Types.ObjectId(publicId) };
    await Complaint.collection.updateOne(filter, { $unset: { severity: 1, upvotes: 1 } });
    const [row] = await request('complaints/public');
    assert.equal(row.severity, 'medium');
    assert.equal(row.upvoteCount, 0);
    assert.equal((await request('complaints/similar', citizen.token, input)).matches[0].upvoteCount, 0);
    assert.equal((await request('complaints/' + publicId + '/upvote', citizen.token, {})).count, 1);
    const { points } = await request('stats/heatmap?city=Hunsur');
    assert.equal(points[0].severity, 'medium');
    assert.equal(points[0].weight, 2);
    assert.equal((await Complaint.collection.findOne(filter)).severity, undefined);
  });

  await t.test('disconnect database, recreate HTTP listener, log in again and read saved records', async () => {
    await mongoose.disconnect();
    await request('health', null, undefined, 503);
    await request('complaints/public', null, undefined, 503);
    await request('complaints/my', citizen.token, undefined, 503);
    await request('complaints', citizen.token, input, 503);
    await new Promise(resolve => server.close(resolve));
    await reconnect();
    await listen();
    citizen = await otpLogin(phone);
    officer = await login(signup.email, 'updated-test');
    const reports = await request('complaints/my', citizen.token);
    assert.equal(reports.length, 2);
    const visible = reports.find(r => r._id === publicId);
    assert.equal(visible.description, input.description);
    assert.equal(visible.status, 'in-progress');
    assert.equal(visible.upvotes.length, 1);
    assert.equal(visible.location.lat, input.lat);
    const hidden = reports.find(r => r._id === privateId);
    for (const token of [officer.token, citizen.token, head.token]) {
      const response = await fetch(base + hidden.imageUrl, { headers: { Authorization: 'Bearer ' + token } });
      assert.equal(response.status, 200);
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), pixel);
    }
    const other = await otpLogin('0000000222');
    assert.equal((await fetch(base + hidden.imageUrl, { headers: { Authorization: 'Bearer ' + other.token } })).status, 404);
    assert.deepEqual(await request('complaints/my', other.token), []);
    const publicFeed = await request('complaints/public?category=parks&status=in-progress&sort=upvotes', citizen.token);
    assert.equal(publicFeed.length, 1);
    assert.ok(publicFeed[0].hasUpvoted && !publicFeed[0].citizenId && !publicFeed[0].upvotes);
    assert.equal((await request('complaints/assigned', officer.token)).length, 2);
    assert.equal((await request('complaints/assigned?status=open', head.token)).length, 1);
    assert.equal((await request('stats/hunsur')).overall.total, 1);
    assert.equal((await request('stats/Hunsur', head.token)).departments.PRK.total, 2);
    assert.equal((await request('stats/heatmap?city=Hunsur&category=parks')).total, 1);
    assert.equal((await request('stats/heatmap?city=Hunsur', head.token)).total, 2);
    await request('stats/Unknown', null, undefined, 404);
    await request('staff/' + custom.id, head.token, undefined, 200, 'DELETE');
    await request('complaints/assigned', officer.token, undefined, 401);
    assert.equal((await request('staff/list', head.token)).length, 0);
  });
});
