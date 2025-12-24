const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');

router.get('/status', authMiddleware, async (req, res) => {
  const user = await User.findById(req.user.userId);
  let status = 'NOT_PURCHASED';
  let expiry = null;

  if (user.subscription && user.subscription.endDate) {
    const now = new Date();
    if (user.subscription.endDate > now) {
      status = 'ACTIVE';
      expiry = user.subscription.endDate;
    } else {
      status = 'EXPIRED';
    }
  }

  res.send({ status, expiry });
});

module.exports = router;