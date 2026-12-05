const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    type: { type: String, enum: ['attendee', 'exhibitor'], required: true },

    // Exhibitor fields
    company: String,
    products: String,
    documents: String,
    logoUrl: String,
    description: String,
    contactPhone: String,
    staffInfo: String,
    booth: String,

    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Registration', registrationSchema);