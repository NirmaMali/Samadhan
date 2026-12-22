const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

let io = null;

function init(server) {
  const origins = (process.env.CLIENT_ORIGINS || 'http://localhost:3000,http://localhost:3001')
    .split(',').map(origin => origin.trim());

  io = new Server(server, { cors: { origin: origins, credentials: true } });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));
      const user = jwt.verify(token, process.env.JWT_SECRET);
      socket.data.user = user;
      next();
    } catch (_) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', socket => {
    const user = socket.data.user;
    if (!user) return;

    if (user.type === 'citizen') socket.join(`citizen:${String(user.id)}`);
    if (user.type === 'staff' && user.officeCode) {
      if (user.role === 'head') socket.join(`city:${String(user.officeCode).split('-').slice(0, 3).join('-')}`);
      else socket.join(`office:${String(user.officeCode)}`);
    }

    socket.on('join-city', city => {
      const clean = String(city || '').trim().replace(/[^a-zA-Z0-9 _-]/g, '').toLowerCase().slice(0, 80);
      if (clean) socket.join(`public:${clean}`);
    });
  });

  return io;
}

function emitComplaint(event, complaint) {
  if (!io || !complaint) return;
  const assigned = complaint.assignedOfficeCode ? String(complaint.assignedOfficeCode) : '';
  const cityBase = assigned.split('-').slice(0, 3).join('-');
  const citizenId = complaint.citizenId ? String(complaint.citizenId) : '';
  const city = String(complaint.city || '').trim().replace(/[^a-zA-Z0-9 _-]/g, '').toLowerCase();
  const payload = {
    _id: String(complaint._id || ''),
    title: String(complaint.title || '').slice(0, 300),
    category: complaint.category,
    status: complaint.status,
    severity: complaint.severity,
    assignedOfficeCode: assigned,
    city: complaint.city,
    upvoteCount: Array.isArray(complaint.upvotes) ? complaint.upvotes.length : (Number(complaint.upvoteCount) || 0),
    updatedAt: complaint.updatedAt || complaint.createdAt || new Date()
  };

  if (assigned) io.to(`office:${assigned}`).emit(event, payload);
  if (cityBase) io.to(`city:${cityBase}`).emit(event, payload);
  if (citizenId) io.to(`citizen:${citizenId}`).emit(event, payload);
  if (city) io.to(`public:${city}`).emit(event, payload);
}

function getIO() {
  return io;
}

module.exports = { init, emitComplaint, getIO };
