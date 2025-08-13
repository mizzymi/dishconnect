const webpush = require('web-push');
const PushSub = require('../models/PushSub');

webpush.setVapidDetails(
  process.env.VAPID_CONTACT || 'mailto:admin@example.com',
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

async function sendPushToUser(userId, payload) {
  const subs = await PushSub.find({ user: userId }).lean();
  if (!subs.length) return { sent: 0, removed: 0 };

  let sent = 0, removed = 0;

  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({
        endpoint: s.endpoint,
        keys: s.keys
      }, JSON.stringify(payload), {
        TTL: 60,
      });
      sent++;
    } catch (err) {
      // 410/404 => borrar suscripción caducada
      if (err.statusCode === 410 || err.statusCode === 404) {
        await PushSub.deleteOne({ endpoint: s.endpoint });
        removed++;
      } else {
        console.error('Push error', err.statusCode, err.body);
      }
    }
  }));

  return { sent, removed };
}

module.exports = { sendPushToUser };
