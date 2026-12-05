const router = require('express').Router();
const auth = require('../middleware/auth');
const Registration = require('../models/Registration');
const Booth = require('../models/Booth');
const Event = require('../models/Event');
const User = require('../models/User');

/* ---- Exhibitor applications ---- */
router.get('/exhibitors', auth, auth.adminOnly, async (req, res) => {
  const regs = await Registration.find({ type: 'exhibitor' })
    .populate('user', 'name email company')
    .populate('event', 'title date')
    .sort({ createdAt: -1 });
  res.json(regs);
});

/* ---- Attendee registrations (NEW) ---- */
router.get('/attendees', auth, auth.adminOnly, async (req, res) => {
  const regs = await Registration.find({ type: 'attendee' })
    .populate('user', 'name email')
    .populate('event', 'title date')
    .sort({ createdAt: -1 });
  res.json(regs);
});

/* ---- Single registration detail (NEW) ---- */
router.get('/registrations/:id', auth, auth.adminOnly, async (req, res) => {
  const reg = await Registration.findById(req.params.id)
    .populate('user', 'name email company')
    .populate('event', 'title date location description theme');
  if (!reg) return res.status(404).json({ message: 'Not found' });
  res.json(reg);
});

/* ---- Approve / Reject ---- */
router.put('/exhibitors/:id/approve', auth, auth.adminOnly, async (req, res) => {
  const reg = await Registration.findByIdAndUpdate(
    req.params.id,
    { status: 'approved' },
    { new: true }
  );
  const io = req.app.get('io');
  io.emit('dataUpdated');
  io.emit('boothsUpdated');
  res.json(reg);
});

router.put('/exhibitors/:id/reject', auth, auth.adminOnly, async (req, res) => {
  const reg = await Registration.findByIdAndUpdate(
    req.params.id,
    { status: 'rejected' },
    { new: true }
  );
  req.app.get('io').emit('dataUpdated');
  res.json(reg);
});

router.put('/registrations/:id/approve', auth, auth.adminOnly, async (req, res) => {
  const reg = await Registration.findByIdAndUpdate(
    req.params.id,
    { status: 'approved' },
    { new: true }
  );
  req.app.get('io').emit('dataUpdated');
  res.json(reg);
});

router.put('/registrations/:id/reject', auth, auth.adminOnly, async (req, res) => {
  const reg = await Registration.findByIdAndUpdate(
    req.params.id,
    { status: 'rejected' },
    { new: true }
  );
  req.app.get('io').emit('dataUpdated');
  res.json(reg);
});

/* ---- Booth assign ---- */
router.post('/booths/assign', auth, auth.adminOnly, async (req, res) => {
  const { eventId, exhibitorId, boothNumber } = req.body;
  const booth = await Booth.findOneAndUpdate(
    { event: eventId, exhibitor: exhibitorId },
    { event: eventId, exhibitor: exhibitorId, boothNumber, status: 'reserved' },
    { upsert: true, new: true }
  );
  req.app.get('io').emit('boothsUpdated');
  res.json(booth);
});

/* ---- Analytics with pending counts ---- */
router.get('/analytics', auth, auth.adminOnly, async (req, res) => {
  const [events, exhibitors, attendees, pendingExhibitors, pendingAttendees] =
    await Promise.all([
      Event.countDocuments(),
      User.countDocuments({ role: 'exhibitor' }),
      User.countDocuments({ role: 'attendee' }),
      Registration.countDocuments({ type: 'exhibitor', status: 'pending' }),
      Registration.countDocuments({ type: 'attendee', status: 'pending' }),
    ]);
  res.json({ events, exhibitors, attendees, pendingExhibitors, pendingAttendees });
});

module.exports = router;