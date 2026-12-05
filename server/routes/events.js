const router = require('express').Router();
const Event = require('../models/Event');
const auth = require('../middleware/auth');

router.get('/', async (req, res) => {
  res.json(await Event.find().sort({ date: 1 }));
});

router.get('/:id', async (req, res) => {
  res.json(await Event.findById(req.params.id));
});

router.post('/', auth, auth.adminOnly, async (req, res) => {
  const event = await Event.create({ ...req.body, createdBy: req.user.id });
  req.app.get('io').emit('eventsUpdated');
  res.status(201).json(event);
});

router.put('/:id', auth, auth.adminOnly, async (req, res) => {
  const event = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
  req.app.get('io').emit('eventsUpdated');
  res.json(event);
});

/* ============ NEW — CANCEL EVENT ============ */
router.put('/:id/cancel', auth, auth.adminOnly, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ message: 'Cancellation reason required' });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      {
        status: 'cancelled',
        cancelReason: reason.trim(),
        cancelledAt: new Date(),
      },
      { new: true }
    );

    if (!event) return res.status(404).json({ message: 'Event not found' });

    const io = req.app.get('io');
    // Broadcast for anyone who needs to see
    io.emit('eventsUpdated');
    // Broadcast for notifications
    io.emit('eventCancelled', {
      eventId: event._id,
      title: event.title,
      reason: event.cancelReason,
    });

    res.json(event);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

/* Reopen / reactivate (optional) */
router.put('/:id/reactivate', auth, auth.adminOnly, async (req, res) => {
  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { status: 'active', cancelReason: null, cancelledAt: null },
    { new: true }
  );
  req.app.get('io').emit('eventsUpdated');
  res.json(event);
});

router.delete('/:id', auth, auth.adminOnly, async (req, res) => {
  await Event.findByIdAndDelete(req.params.id);
  req.app.get('io').emit('eventsUpdated');
  res.json({ message: 'Event deleted' });
});

module.exports = router;