import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { sendEmail } from './email.js';
import { env } from '../config/env.js';

/** Creates an in-app notification (and optional email) honouring the user's preferences. Duplicates are skipped via dedupeKey. */
export async function notify(userId, { type = 'system', title, message, link, dedupeKey }) {
  try {
    const user = await User.findById(userId).select('email notificationPrefs status');
    if (!user || user.status !== 'active') return null;
    let doc = null;
    if (user.notificationPrefs?.inApp !== false) {
      doc = await Notification.create({ user: userId, type, title, message, link, dedupeKey });
    } else if (dedupeKey) {
      return null;
    }
    if (user.notificationPrefs?.email !== false) {
      const sent = await sendEmail({ to: user.email, subject: `DonateLife: ${title}`, text: `${message}${link ? `\n\n${env.clientUrls[0]}${link}` : ''}` });
      if (doc && sent) await Notification.updateOne({ _id: doc._id }, { emailSent: true });
    }
    return doc;
  } catch (e) {
    if (e.code !== 11000) console.error('notify error:', e.message); // 11000 = duplicate, expected
    return null;
  }
}

export async function notifyAdmins(payload) {
  const admins = await User.find({ role: 'admin', status: 'active' }).select('_id');
  await Promise.all(admins.map((a) => notify(a._id, payload)));
}
