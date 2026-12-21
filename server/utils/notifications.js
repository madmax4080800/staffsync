const { Notification, User } = require('../models');

/**
 * Create a single notification for a recipient user.
 */
const createNotification = async ({ recipientId, message, type }) => {
  if (!recipientId || !message || !type) return null;
  return Notification.create({ recipientId, message, type, isRead: false });
};

/**
 * Broadcast notifications to all active users matching targetRole ('all' | 'employee' | 'manager').
 */
const notifyByRole = async ({ targetRole, message, type, excludeUserId = null }) => {
  const filter = { isActive: true };
  if (targetRole === 'employee' || targetRole === 'manager') {
    filter.role = targetRole;
  } else {
    filter.role = { $in: ['employee', 'manager', 'hr'] };
  }
  if (excludeUserId) {
    filter._id = { $ne: excludeUserId };
  }

  const users = await User.find(filter).select('_id').lean();
  if (!users.length) return [];

  const docs = users.map((u) => ({
    recipientId: u._id,
    message,
    type,
    isRead: false,
  }));

  return Notification.insertMany(docs);
};

module.exports = { createNotification, notifyByRole };
