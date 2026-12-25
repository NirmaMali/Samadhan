const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['head', 'officer'],
    required: true
  },
  officeCode: {
    type: String,
    required: true,
    trim: true
  },
  mustResetPassword: {
    type: Boolean,
    default: false
  },
  sessionVersion: { type: Number, default: 0 },
  lastLogin: {
    type: Date,
    default: null
  }
}, { timestamps: true });

module.exports = mongoose.model('Staff', staffSchema);
