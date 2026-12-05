const router = require('express').Router();
const auth = require('../middleware/auth');
const Registration = require('../models/Registration');
const User = require('../models/User');
const Feedback = require('../models/Feedback');
const Booth = require('../models/Booth');

router.post('/register-event', auth, async (req, res) => {
  const { eventId } = req.body;
  const exists = await Registration.findOne({
    user: req.user.id,
    event: eventId,
  });
  if (exists) return res.status(400).json({ message: 'Already registered' });

  const reg = await Registration.create({
    user: req.user.id,
    event: eventId,
    type: 'attendee',
    status: 'pending',
  });

  req.app.get('io').emit('dataUpdated');
  res.status(201).json(reg);
});

router.get('/registrations', auth, async (req, res) => {
  const regs = await Registration.find({ user: req.user.id }).populate('event', 'title date location theme');
  res.json(regs);
});

router.get('/exhibitors', async (req, res) => {
  const search = req.query.search || '';
  const users = await User.find({
    role: 'exhibitor',
    $or: [{ company: new RegExp(search, 'i') }, { name: new RegExp(search, 'i') }],
  }).select('name company bio email');
  res.json(users);
});

router.post('/feedback', auth, async (req, res) => {
  const fb = await Feedback.create({
    user: req.user.id,
    event: req.body.eventId,
    type: req.body.type || 'suggestion',
    message: req.body.message,
  });
  res.status(201).json(fb);
});

/* ============ DELETE OWN REGISTRATION ============ */
router.delete('/registrations/:id', auth, async (req, res) => {
  try {
    const reg = await Registration.findOne({
      _id: req.params.id,
      user: req.user.id,   // Security: sirf apni registration delete ho sake
    });

    if (!reg) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    // Agar exhibitor hai to booth reservation bhi hatao
    if (reg.type === 'exhibitor') {
      await Booth.deleteMany({ event: reg.event, exhibitor: req.user.id });
    }

    await Registration.deleteOne({ _id: reg._id });

    const io = req.app.get('io');
    io.emit('dataUpdated');
    io.emit('boothsUpdated');

    res.json({ message: 'Registration cancelled successfully' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;