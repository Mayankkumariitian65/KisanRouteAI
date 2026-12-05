const Notification = require("../models/Notification");
const { emitNotification } = require("../sockets/queueSocket");

async function createNotification(
  {
    userId,
    title,
    message,
    type = "system",
    relatedModel = null,
    relatedId = null,
  },
  io = null,
) {
  if (!userId) return null;

  const notification = await Notification.create({
    user: userId,
    title,
    message,
    type,
    relatedModel,
    relatedId,
  });

  if (io) {
    emitNotification(io, userId, notification.toObject());
  }

  return notification;
}

async function listUserNotifications(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const filter = { user: userId };
  if (unreadOnly) {
    filter.isRead = false;
  }

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);

  return {
    items,
    unreadCount,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

async function markAsRead(notificationId, userId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { isRead: true, readAt: new Date() },
    { new: true },
  );
}

async function markAllAsRead(userId) {
  const result = await Notification.updateMany(
    { user: userId, isRead: false },
    { isRead: true, readAt: new Date() },
  );
  return result.modifiedCount || 0;
}

module.exports = {
  createNotification,
  listUserNotifications,
  markAsRead,
  markAllAsRead,
};
