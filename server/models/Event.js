const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    date: { type: Date, required: true },
    location: String,
    description: String,
    theme: String,
    keyPeople: String,          // ← NEW (VIPs / Speakers)
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
    },
    cancelReason: String,
    cancelledAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);