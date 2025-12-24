const express = require('express');
const router = express.Router();
const Razorpay = require('razorpay');
const crypto = require('crypto');
const authMiddleware = require('../middleware/auth');
const User = require('../models/User');
const admin = require('firebase-admin');

const rzp = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

router.post('/create-order', authMiddleware, async (req, res) => {
  const options = {
    amount: 9900, // ₹99 in paise
    currency: 'INR',
    receipt: `receipt_${req.user.userId}`
  };

  try {
    const order = await rzp.orders.create(options);
    res.send(order);
  } catch (err) {
    console.error(err);
    res.status(500).send('Error creating order');
  }
});

router.post('/verify', authMiddleware, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  if (expectedSignature === razorpay_signature) {
    // Activate subscription
    const now = new Date();
    const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const user = await User.findById(req.user.userId);
    user.subscription = { startDate: now, endDate };
    await user.save();

    // Send activation notification
    if (user.fcmToken) {
      try {
        await admin.messaging().send({
          token: user.fcmToken,
          notification: {
            title: 'Subscription Activated',
            body: 'Your book subscription is now active for 30 days! 🎉'
          }
        });
      } catch (err) {
        console.error('Error sending activation notification:', err);
      }
    }

    res.send({ status: 'success' });
  } else {
    res.status(400).send('Invalid signature');
  }
});

module.exports = router;