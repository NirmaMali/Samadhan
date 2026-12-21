const mongoose = require('mongoose');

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
    enum: ['water', 'roads', 'electricity', 'sanitation', 'parks', 'other'],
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
    confidence: { type: Number },
    imageLabel: { type: String, trim: true, maxlength: 80 },
    imageMatch: { type: Boolean }
  }
}, { timestamps: true });

module.exports = mongoose.model('Complaint', complaintSchema);
