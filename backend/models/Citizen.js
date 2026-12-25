const mongoose = require('mongoose');

const citizenSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true,
    default: ''
  },
  phone: {
    type: String,
    trim: true,
    sparse: true
  },
  aadhaarKey: { type: String, select: false, unique: true, sparse: true },
  aadhaar: {
    type: String,
    trim: true,
    sparse: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

citizenSchema.pre('validate', function (next) {
  if (!this.phone && !this.aadhaar) {
    return next(new Error('Either phone or aadhaar must be provided'));
  }
  next();
});

module.exports = mongoose.model('Citizen', citizenSchema);
