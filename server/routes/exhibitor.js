const router = require('express').Router();
const auth = require('../middleware/auth');
const Registration = require('../models/Registration');
const Booth = require('../models/Booth');
const Feedback = require('../models/Feedback');

router.post('/register', auth, async (req, res) => {
  const {
    eventId,
    company,
    products,
    documents,
    logoUrl,
    description,
    contactPhone,
    staffInfo,
  } = req.body;
  const reg = await Registration.create({
    user: req.user.id,
    event: eventId,
    type: 'exhibitor',
    company,
    products,
    documents,
    logoUrl,
    description,
    contactPhone,
    staffInfo,
  });
  req.app.get('io').emit('dataUpdated');
  res.status(201).json(reg);
});

router.get('/booths/:eventId', auth, async (req, res) => {
  const booths = await Booth.find({ event: req.params.eventId });
  res.json(booths);
});

router.post('/reserve-booth', auth, async (req, res) => {
  const { eventId, boothNumber } = req.body;
  const booth = await Booth.findOneAndUpdate(
    { event: eventId, boothNumber },
    { event: eventId, exhibitor: req.user.id, boothNumber, status: 'reserved' },
    { upsert: true, new: true }
  );
  req.app.get('io').emit('boothsUpdated');
  res.json(booth);
});

router.post('/inquiry', auth, async (req, res) => {
  const fb = await Feedback.create({
    user: req.user.id,
    type: 'inquiry',
    message: req.body.message,
  });
  res.status(201).json(fb);
});

module.exports = router;