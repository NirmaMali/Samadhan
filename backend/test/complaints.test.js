const { test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { spawn, spawnSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { io } = require('socket.io-client');
const realtime = require('../utils/realtime');
const Complaint = require('../models/Complaint');
const { classifyText, analyzeImage, embedText } = require('../services/aiService');
const { rankMatches } = require('../services/duplicates');
const backfillEmbeddings = require('../backfillEmbeddings');

process.env.JWT_SECRET = 'local-test-only';
delete process.env.GEMINI_API_KEY;

test('multilingual classification works without a key', async () => {
  for (const [description, category] of [
    ['ಪೈಪ್ ಒಡೆದು ನೀರು ಹರಿಯುತ್ತಿದೆ', 'water'], ['ರಸ್ತೆಯಲ್ಲಿ ಗುಂಡಿ ಇದೆ', 'roads'],
    ['सड़क पर कचरा', 'sanitation'], ['बिजली नहीं है', 'electricity'],
    ['garden bench needs repair', 'parks'], ['unusual noise', 'other']
  ]) {
    assert.equal((await classifyText({ description })).category, category);
  }
  assert.equal((await classifyText({ description: 'Exposed live wire' })).severity, 'critical');
  assert.equal(await analyzeImage(Buffer.from('test'), 'image/png'), null);
  assert.equal(await embedText({ description: 'test' }), null);
});

test('nearby semantic match, distance cutoff, missing GPS and legacy records', () => {
  const input = { description: 'Pipe burst near market', lat: 12.3, lng: 76.3 };
  const embedding = { model: 'test', vector: [1, 0] };
  const report = { title: 'Broken main', description: 'Flooding at the bazaar', upvotes: [], location: input, embedding };
  const matches = rankMatches(input, embedding, [
    { ...report, _id: 'near' },
    { ...report, _id: 'far', location: { lat: 12.4, lng: 76.3 } },
    { ...report, _id: 'wrong-model', embedding: { ...embedding, model: 'old' } },
    { ...report, _id: 'different', embedding: { ...embedding, vector: [0, 1] } },
    { ...report, _id: 'same-landmark', description: 'Pothole near the market', embedding: { ...embedding, vector: [0.89, 0.456] } },
    { ...report, _id: 'legacy', description: input.description, embedding: null, location: { lat: 0, lng: 0 } }
  ]);
  assert.deepEqual(matches.map(c => [c._id, c.distanceMeters]), [['near', 0], ['legacy', null]]);
});

async function localMongo(t) {
  const reserved = http.createServer().listen(0, '127.0.0.1');
  await once(reserved, 'listening');
  const port = reserved.address().port;
  await new Promise(resolve => reserved.close(resolve));
  const dir = await fs.mkdtemp(path.join(tmpdir(), 'samadhan-test-'));
  const child = spawn('mongod', ['--dbpath', dir, '--bind_ip', '127.0.0.1', '--port', String(port), '--quiet'],
    { windowsHide: true, stdio: 'ignore' });
  t.after(async () => {
    await mongoose.disconnect();
    if (child.exitCode === null && !child.signalCode) {
      const exit = once(child, 'exit');
      child.kill();
      await exit;
    }
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 4 });
  });
  await mongoose.connect('mongodb://127.0.0.1:' + port + '/samadhan_test', { serverSelectionTimeoutMS: 15000 });
}

const hasMongo = spawnSync('mongod', ['--version'], { windowsHide: true }).status === 0;
test('complaint workflow with real MongoDB, HTTP and authenticated Socket.IO', {
  skip: hasMongo ? false : 'mongod is not on PATH', timeout: 45000
}, async t => {
  await localMongo(t);
  const app = express();
  app.use(express.json());
  app.use('/api/complaints', require('../routes/complaints'));
  app.use('/api/ai', require('../routes/ai'));
  const server = http.createServer(app);
  const sockets = realtime.init(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const clients = [];
  t.after(() => {
    clients.forEach(client => client.disconnect());
    sockets.close();
  });
  const token = props => jwt.sign({ id: String(new mongoose.Types.ObjectId()), ...props }, process.env.JWT_SECRET);
  const owner = token({ type: 'citizen' });
  const neighbor = token({ type: 'citizen' });
  const officer = token({ type: 'staff', role: 'officer', officeCode: 'KA-MYS-HUN-WTR' });
  const otherDept = token({ type: 'staff', role: 'officer', officeCode: 'KA-MYS-HUN-ELE' });
  const head = token({ type: 'staff', role: 'head', officeCode: 'KA-MYS-HUN' });
  async function connect(token) {
    const client = io(base, { auth: { token }, transports: ['websocket'], reconnection: false });
    clients.push(client);
    await once(client, 'connect', { signal: AbortSignal.timeout(5000) });
    return client;
  }
  const [citizen, viewer, staff, other, cityHead] = await Promise.all([owner, neighbor, officer, otherDept, head].map(connect));
  const wait = (client, event) => once(client, event, { signal: AbortSignal.timeout(5000) });
  const leaks = [];
  other.onAny(event => leaks.push(event));
  viewer.on('complaint:status', () => leaks.push('private status'));
  const feed = [];
  viewer.on('feed:changed', payload => feed.push(payload));

  // Exercise the installed Gemini SDK's request and response handling without external traffic.
  const fetchHttp = global.fetch;
  const calls = [];
  process.env.GEMINI_API_KEY = 'test-only';
  t.mock.method(global, 'fetch', async (url, options) => {
    const body = JSON.parse(options.body);
    calls.push(body);
    if (String(url).includes('EmbedContents')) {
      return Response.json({ embeddings: [{ values: Array(768).fill(0.04) }] });
    }
    const result = body.contents[0].parts.some(p => p.inlineData)
      ? { label: 'pothole', isCivicIssue: true, category: 'roads', confidence: 0.95 }
      : { category: 'water', severity: 'high', confidence: 0.93 };
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(result) }] } }] });
  });
  async function api(token, endpoint, body, method = 'POST', status = 200) {
    const multipart = body instanceof FormData;
    const response = await fetchHttp(base + '/api/' + endpoint, {
      method, headers: { Authorization: 'Bearer ' + token, ...(!multipart && { 'Content-Type': 'application/json' }) },
      body: multipart ? body : JSON.stringify(body)
    });
    const data = await response.json();
    assert.equal(response.status, status, JSON.stringify(data));
    return data;
  }

  const input = { description: 'Water main leaking beside bazaar', city: 'Hunsur', state: 'Karnataka', district: 'Mysore', lat: 12.3, lng: 76.3 };
  const prediction = await api(owner, 'ai/classify', input);
  assert.equal(prediction.source, 'gemini');
  assert.equal(prediction.assignedOfficeCode, 'KA-MYS-HUN-WTR');
  const form = new FormData();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+KDvqeAAAAABJRU5ErkJggg==', 'base64');
  form.append('image', new Blob([png], { type: 'image/png' }), 'test.png');
  const photo = await api(owner, 'ai/analyze-image', form);
  assert.equal(photo.category, 'roads');
  for (const [key, value] of Object.entries({ ...input, severity: 'low', imageMatch: 'true', imageLabel: 'fake' })) form.append(key, value);
  await fs.mkdir(path.join(__dirname, '../uploads'), { recursive: true });
  const created = wait(staff, 'complaint:created');
  const { complaint } = await api(owner, 'complaints', form, 'POST', 201);
  t.after(() => fs.unlink(path.join(__dirname, '..', complaint.imageUrl)));
  assert.equal((await created)[0]._id, complaint._id);
  assert.equal(complaint.severity, 'high');
  assert.equal(complaint.aiMeta.imageMatch, false);
  assert.equal(complaint.aiMeta.imageLabel, 'pothole');
  assert.equal(complaint.embedding, undefined);
  assert.equal((await Complaint.findById(complaint._id).select('+embedding')).embedding.vector.length, 768);
  assert.equal(calls.length, 3);

  const hidden = await api(owner, 'complaints', { ...input, isPublic: false }, 'POST', 201);
  const changed = wait(citizen, 'complaint:status');
  const headChanged = wait(cityHead, 'complaint:status');
  const target = 'complaints/' + complaint._id;
  await api(otherDept, target + '/status', { status: 'closed' }, 'PUT', 404);
  await api(officer, target + '/status', { status: 'in-progress' }, 'PUT');
  assert.equal((await changed)[0].status, 'in-progress');
  assert.equal((await headChanged)[0]._id, complaint._id);
  const similar = { ...input, description: 'Pipe burst near market' };
  const { matches } = await api(neighbor, 'complaints/similar', similar);
  assert.deepEqual(matches.map(c => c._id), [complaint._id]);
  assert.deepEqual((await api(neighbor, 'complaints/similar', { ...similar, city: 'Mysore' })).matches, []);
  assert.deepEqual((await api(neighbor, 'complaints/similar', { ...similar, lat: 12.8 })).matches, []);
  assert.equal((await api(neighbor, target + '/upvote', {}, 'PUT')).count, 1);
  assert.equal((await api(neighbor, target + '/upvote', {}, 'PUT')).count, 1);
  assert.equal((await api(neighbor, target + '/upvote', {})).count, 0);
  await api(neighbor, 'complaints/' + hidden.complaint._id + '/upvote', {}, 'PUT', 404);
  await api(head, target + '/status', { status: 'resolved' }, 'PUT');
  assert.deepEqual((await api(neighbor, 'complaints/similar', similar)).matches, []);
  await api(neighbor, target + '/upvote', {}, 'PUT', 404);
  const reports = await api(owner, 'complaints/public', undefined, 'GET');
  assert.equal(reports.length, 1);
  assert.equal(reports[0].embedding, undefined);
  assert.ok(feed.length && feed.every(payload => payload._id === complaint._id));
  assert.deepEqual(leaks, []);

  delete process.env.GEMINI_API_KEY;
  const old = await api(owner, 'complaints', { ...input, description: 'Leaking tap', category: 'parks' }, 'POST', 201);
  assert.equal(old.assignedOfficeCode, 'KA-MYS-HUN-PRK');
  assert.equal(old.complaint.aiMeta.source, 'manual');
  const noKey = await api(neighbor, 'complaints/similar', { ...input, description: 'Leaking tap' });
  assert.equal(noKey.matches[0]._id, old.complaint._id);
  process.env.GEMINI_API_KEY = 'test-only';
  assert.equal(await backfillEmbeddings(), 1);
  assert.equal(await backfillEmbeddings(), 0);
  const privateReport = await Complaint.findById(hidden.complaint._id).select('+embedding');
  assert.equal(privateReport.embedding, undefined);
});
