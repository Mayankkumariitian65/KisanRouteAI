const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const notificationService = require("../services/notificationService");

const getMyNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listUserNotifications(req.user._id, {
    page: req.query.page,
    limit: req.query.limit,
    unreadOnly: req.query.unreadOnly === "true",
  });

  res.json({
    success: true,
    data: result.items,
    unreadCount: result.unreadCount,
    pagination: result.pagination,
  });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(
    req.params.id,
    req.user._id,
  );
  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  res.json({
    success: true,
    message: "Notification marked as read",
    data: notification,
  });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const updatedCount = await notificationService.markAllAsRead(req.user._id);

  res.json({
    success: true,
    message: "All notifications marked as read",
    data: { updatedCount },
  });
});

module.exports = {
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
