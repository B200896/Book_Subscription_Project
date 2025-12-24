const cron = require('node-cron');
const User = require('../models/User');
const admin = require('firebase-admin');

// Run daily at midnight
cron.schedule('0 0 * * *', async () => {
  console.log('Running subscription expiry check');
  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  // Find expired subscriptions
  const expiredUsers = await User.find({
    'subscription.endDate': { $lte: now },
    fcmToken: { $exists: true, $ne: null }
  });

  for (const user of expiredUsers) {
    try {
      await admin.messaging().send({
        token: user.fcmToken,
        notification: {
          title: 'Subscription Expired',
          body: 'Your book subscription has expired. Renew to continue accessing premium books.'
        }
      });
    } catch (err) {
      console.error(`Error sending expired notification to ${user.email}:`, err);
    }
  }

  // Find expiring soon (within 3 days)
  const expiringUsers = await User.find({
    'subscription.endDate': { $gt: now, $lte: threeDaysFromNow },
    fcmToken: { $exists: true, $ne: null }
  });

  for (const user of expiringUsers) {
    try {
      await admin.messaging().send({
        token: user.fcmToken,
        notification: {
          title: 'Subscription Expiring Soon',
          body: 'Your book subscription will expire soon. Renew now to avoid interruption!'
        }
      });
    } catch (err) {
      console.error(`Error sending expiring soon notification to ${user.email}:`, err);
    }
  }
});