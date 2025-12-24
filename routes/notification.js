const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');

router.post('/fcm-token', authMiddleware, async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).send('Token required');

  await User.findByIdAndUpdate(req.user.userId, { fcmToken: token });
  res.send({ message: 'FCM token saved' });
});

module.exports = router;