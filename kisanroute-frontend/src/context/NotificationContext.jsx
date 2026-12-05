import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../hooks/useAuth";
import { NotificationContext } from "../hooks/useNotifications";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";
import { getSocket } from "../services/socket";

export function NotificationProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchNotifications({ limit: 30 });
      setNotifications(res.data || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // Keep UI resilient if notification fetch fails transiently
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let active = true;
    fetchNotifications({ limit: 30 })
      .then((res) => {
        if (!active) return;
        setNotifications(res.data || []);
        setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?._id]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const socket = getSocket();

    const onNewNotification = (item) => {
      setNotifications((prev) => [item, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };

    socket.on("notification:new", onNewNotification);
    return () => {
      socket.off("notification:new", onNewNotification);
    };
  }, [isAuthenticated]);

  const markRead = async (id) => {
    const updated = await markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: updated.readAt } : n)),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  };

  const markAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  const visibleNotifications = isAuthenticated ? notifications : [];
  const visibleUnread = isAuthenticated ? unreadCount : 0;

  return (
    <NotificationContext.Provider
      value={{
        notifications: visibleNotifications,
        unreadCount: visibleUnread,
        loading,
        reload: loadNotifications,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
