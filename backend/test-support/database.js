const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { spawn, spawnSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const mongoose = require('mongoose');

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
  const reconnect = () => mongoose.connect('mongodb://127.0.0.1:' + port + '/samadhan_test', { serverSelectionTimeoutMS: 15000 });
  await reconnect();
  return reconnect;
}

const hasMongo = spawnSync('mongod', ['--version'], { windowsHide: true }).status === 0;

const useCluster = process.env.SAMADHAN_TEST_ATLAS === '1';
const skip = useCluster || hasMongo ? false : 'mongod is not on PATH';

async function testDatabase(t) {
  if (!useCluster) return localMongo(t);
  // Only the cluster connection string is read. Never use the application DB for tests.
  const { MONGO_URI } = require('dotenv').parse(await fs.readFile(path.join(__dirname, '../.env')));
  const name = 'samadhan_test_' + randomUUID().replaceAll('-', '').slice(0, 20);
  const reconnect = async () => {
    await mongoose.connect(MONGO_URI, { dbName: name, autoCreate: false, autoIndex: false });
    if (mongoose.connection.db.databaseName !== name) throw new Error('Wrong test database');
  };
  try {
    await reconnect();
    if (await mongoose.connection.db.listCollections().hasNext()) throw new Error('Expected a new test database');
  } catch (error) {
    await mongoose.disconnect();
    throw error;
  }
  t.after(async () => {
    try {
      if (!mongoose.connection.readyState) await reconnect();
      const testDb = mongoose.connection.db;
      if (testDb.databaseName !== name || !/^samadhan_test_[a-f0-9]{20}$/.test(name)) throw new Error('Unexpected database');
      for (const collection of ['citizens', 'staffs', 'complaints']) {
        if (await testDb.listCollections({ name: collection }).hasNext()) await testDb.dropCollection(collection);
      }
      if (await testDb.listCollections().hasNext()) throw new Error('Temporary collections still present');
    } finally { await mongoose.disconnect(); }
  });
  for (const model of Object.values(mongoose.models)) await model.createIndexes();
  return reconnect;
}

module.exports = { testDatabase, skip };
