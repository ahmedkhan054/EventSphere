const mongoose = require('mongoose');

const boothSchema = new mongoose.Schema(
  {
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    exhibitor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    boothNumber: { type: String, required: true },
    status: { type: String, enum: ['available', 'reserved', 'occupied'], default: 'available' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booth', boothSchema);