const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const OTP = require('../models/OTP');
const sendEmail = require('../utils/sendEmail');

router.post('/send-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).send('Email required');

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = new Date(Date.now() + 5 * 60 * 1000);

  await OTP.findOneAndUpdate({ email }, { otp, expires }, { upsert: true, new: true });

  try {
    await sendEmail(email, 'Your OTP for Registration', `Your OTP is ${otp}. It expires in 5 minutes.`);
    res.send({ message: 'OTP sent to email' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Error sending OTP');
  }
});

router.post('/verify-otp', async (req, res) => {
  const { email, otp, username, password } = req.body;
  if (!email || !otp || !username || !password) return res.status(400).send('All fields required');

  const otpDoc = await OTP.findOne({ email, otp, expires: { $gt: new Date() } });
  if (!otpDoc) return res.status(400).send('Invalid or expired OTP');

  const existingUser = await User.findOne({ email });
  if (existingUser) return res.status(400).send('User already exists');

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = new User({ username, email, password: hashedPassword });
  await user.save();

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

  await OTP.deleteOne({ email });

  res.send({ token });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).send('Email and password required');

  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).send('Invalid credentials');
  }

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.send({ token });
});

module.exports = router;