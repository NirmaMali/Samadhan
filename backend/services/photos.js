const path = require('node:path');
const Complaint = require('../models/Complaint');
const { assignedTo } = require('../utils/routing');

function visibleTo(user) {
  const scopes = [{ isPublic: true }];
  if (user?.type === 'citizen') scopes.push({ citizenId: user.id });
  if (user?.type === 'staff' && !user.mustResetPassword) scopes.push(assignedTo(user));
  return { $or: scopes };
}

function photoHeaders(res) {
  res.set('Cache-Control', 'private, no-store');
  res.set('X-Content-Type-Options', 'nosniff');
}

async function servePhoto(req, res, next) {
  try {
    const report = await Complaint.findOne({ _id: req.params.id, ...visibleTo(req.user) }).select('photo');
    if (!report?.photo?.data) return res.sendStatus(404);
    photoHeaders(res);
    res.type(report.photo.mimeType).send(Buffer.from(report.photo.data));
  } catch (error) { next(error); }
}

async function serveLegacyPhoto(req, res, next) {
  try {
    const { filename } = req.params;
    if (!/^[\w.-]+\.(?:png|jpe?g|webp)$/i.test(filename)) return res.sendStatus(404);
    const report = await Complaint.exists({ imageUrl: '/uploads/' + filename, ...visibleTo(req.user) });
    if (!report) return res.sendStatus(404);
    photoHeaders(res);
    res.sendFile(filename, { root: path.join(__dirname, '..', 'uploads') }, error => {
      if (error?.status === 404) return res.sendStatus(404);
      if (error) next(error);
    });
  } catch (error) { next(error); }
}

module.exports = { servePhoto, serveLegacyPhoto };
