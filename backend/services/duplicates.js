const Complaint = require('../models/Complaint');
const { embedText, complaintText } = require('./aiService');

const ACTIVE = ['open', 'in-progress'];
const RADIUS_METERS = 1000;

function coordinates({ lat, lng }) {
  const valid = value => typeof value === 'number' || (typeof value === 'string' && value.trim() !== '');
  if (!valid(lat) || !valid(lng)) return null;
  lat = Number(lat);
  lng = Number(lng);
  if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180) || (!lat && !lng)) return null;
  return { lat, lng };
}

function distance(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function cosine(a, b) {
  if (!a?.length || a.length !== b?.length) return 0;
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    aa += a[i] ** 2;
    bb += b[i] ** 2;
  }
  return dot / Math.sqrt(aa * bb) || 0;
}

// Legacy reports and provider outages still support exact and near-exact wording.
// Preserve combining marks in Kannada and Hindi words.
function terms(text) {
  const words = text.normalize('NFC').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
  return new Set(words.filter(w => !/^(a|an|the|at|is|has|on|in|and|of|to|near|please|by|for|के|है|पास|में|ಬಳಿ|ಇದೆ)$/.test(w)));
}

function overlap(a, b) {
  if (!a.size || !b.size) return 0;
  let common = 0;
  for (const word of a) if (b.has(word)) common++;
  if (common < 2) return 0;
  return 2 * common / (a.size + b.size);
}

function rankMatches(input, embedding, candidates, citizenId) {
  const origin = coordinates(input);
  const words = terms(complaintText(input));
  const matches = [];
  for (const report of candidates) {
    const point = coordinates(report.location || {});
    const meters = origin && point ? distance(origin, point) : null;
    if (meters !== null && meters > RADIUS_METERS) continue;
    const lexical = Math.max(overlap(words, terms(report.title)), overlap(words, terms(report.description)),
      overlap(words, terms(complaintText(report))));
    const semantic = embedding && embedding.model === report.embedding?.model
      ? cosine(embedding.vector, report.embedding.vector) : 0;
    const nearby = meters !== null;
    // Shared landmarks alone can give unrelated issues high cosine similarity.
    const semanticThreshold = nearby ? 0.92 : 0.95;
    const lexicalThreshold = nearby ? 0.72 : 0.85;
    if (semantic < semanticThreshold && lexical < lexicalThreshold) continue;
    const votes = report.upvotes || [];
    matches.push({
      _id: report._id, title: report.title, description: report.description.slice(0, 240),
      category: report.category, city: report.city, status: report.status,
      upvoteCount: votes.length, hasUpvoted: votes.some(id => String(id) === citizenId),
      distanceMeters: nearby ? Math.round(meters) : null,
      score: Math.max(semantic, lexical)
    });
  }
  return matches.sort((a, b) => b.score - a.score || b.upvoteCount - a.upvoteCount).slice(0, 3);
}

async function findSimilar(input, citizenId) {
  const filter = { city: input.city, isPublic: true, status: { $in: ACTIVE } };
  const origin = coordinates(input);
  if (origin) {
    // Narrow the database query before the exact distance check. Older entries use (0,0).
    const latSpan = RADIUS_METERS / 110000;
    const lngSpan = latSpan / Math.cos(origin.lat * Math.PI / 180);
    filter.$or = [
      { 'location.lat': { $gte: origin.lat - latSpan, $lte: origin.lat + latSpan },
        'location.lng': { $gte: origin.lng - lngSpan, $lte: origin.lng + lngSpan } },
      { 'location.lat': null }, { 'location.lng': null }, { 'location.lat': 0, 'location.lng': 0 }
    ];
  }
  const candidates = await Complaint.find(filter)
    .select('title description category city status location upvotes embedding').sort({ createdAt: -1 }).limit(250).lean();
  if (!candidates.length) return [];
  const embedding = candidates.some(c => c.embedding) ? await embedText(input) : null;
  return rankMatches(input, embedding, candidates, citizenId);
}

module.exports = { ACTIVE, coordinates, findSimilar, rankMatches };
