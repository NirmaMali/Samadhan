const { verifySession } = require('../middleware/authMiddleware');
const { Server } = require('socket.io');

let io = null;

function init(server) {
  const origins = (process.env.CLIENT_ORIGINS || 'http://localhost:3000,http://localhost:3001')
    .split(',').map(origin => origin.trim());

  io = new Server(server, { cors: { origin: (origin, callback) => {
      const configured = origins;
      if (!origin || configured.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
      return callback(new Error('Origin not allowed'));
    }, credentials: true } });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth && socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));
      const user = await verifySession(token);
      if (!user || user.mustResetPassword) return next(new Error('Sign-in required'));
      socket.data.user = user;
      next();
    } catch (_) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', socket => {
    const user = socket.data.user;
    if (!user) return;
    if (user.exp) {
      const timer = setTimeout(() => socket.disconnect(true), Math.max(0, user.exp * 1000 - Date.now()));
      socket.on('disconnect', () => clearTimeout(timer));
    }

    if (user.type === 'citizen') socket.join([`citizen:${user.id}`, 'citizen-feed']);
    if (user.type === 'staff' && user.officeCode) {
      socket.join('staff:' + user.id);
      if (user.role === 'head') socket.join(`city:${String(user.officeCode).split('-').slice(0, 3).join('-')}`);
      else socket.join(`office:${String(user.officeCode)}`);
    }
  });

  return io;
}

function emitComplaint(event, complaint) {
  if (!io || !complaint) return;
  const assigned = complaint.assignedOfficeCode ? String(complaint.assignedOfficeCode) : '';
  const cityBase = assigned.split('-').slice(0, 3).join('-');
  const citizenId = complaint.citizenId ? String(complaint.citizenId) : '';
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
  if (complaint.isPublic) {
    io.to('citizen-feed').emit('feed:changed', { _id: payload._id, city: payload.city, event });
  }
}

function getIO() {
  return io;
}

module.exports = { init, emitComplaint, getIO };
