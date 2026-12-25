const mongoose = require('mongoose');
const { CATEGORY_MAP } = require('../utils/routing');

const complaintSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: Object.keys(CATEGORY_MAP),
    required: true
  },
  state: {
    type: String,
    required: true,
    trim: true
  },
  district: {
    type: String,
    required: true,
    trim: true
  },
  city: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    lat: { type: Number },
    lng: { type: Number }
  },
  photo: {
    type: new mongoose.Schema({ data: Buffer, mimeType: String }, { _id: false }),
    select: false
  },
  imageUrl: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['open', 'in-progress', 'resolved', 'closed'],
    default: 'open'
  },
  citizenId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Citizen',
    required: true
  },
  assignedOfficeCode: {
    type: String,
    required: true
  },
  upvotes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Citizen'
  }],
  isPublic: {
    type: Boolean,
    default: true
  },
  resolvedAt: {
    type: Date,
    default: null
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  aiMeta: {
    source: { type: String, enum: ['gemini', 'keyword', 'manual'] },
    suggestedCategory: { type: String, enum: Object.keys(CATEGORY_MAP) },
    confidence: { type: Number },
    imageLabel: { type: String, trim: true, maxlength: 80 },
    imageCategory: { type: String, enum: Object.keys(CATEGORY_MAP) },
    imageConfidence: Number,
    isCivicIssue: Boolean,
    imageMatch: { type: Boolean }
  },
  embedding: {
    type: new mongoose.Schema({ model: String, vector: [Number] }, { _id: false }),
    select: false
  }
}, { timestamps: true });

complaintSchema.index({ city: 1, isPublic: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
