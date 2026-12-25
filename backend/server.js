const path = require('node:path');
const http = require('node:http');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./app');
const realtime = require('./utils/realtime');

async function start() {
  if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
    throw new Error('Set JWT_SECRET and MONGO_URI in backend/.env');
  }
  await mongoose.connect(process.env.MONGO_URI);
  const server = http.createServer(app);
  realtime.init(server);
  const port = process.env.PORT || 5000;
  server.listen(port, () => console.log('Samadhan backend listening on port', port));
}

if (require.main === module) {
  start().catch(error => {
    console.error('Backend startup failed:', error.name === 'Error' ? error.message : error.name);
    process.exit(1);
  });
}

module.exports = app;
