import api from "./api";
import {
  demoListNotifications,
  demoMarkAllNotificationsRead,
  demoMarkNotificationRead,
  isDemoModeActive,
} from "./demoStore";

export async function fetchNotifications(params = {}) {
  if (isDemoModeActive()) return demoListNotifications();
  const { data } = await api.get("/notifications", { params });
  return data;
}

export async function markNotificationRead(id) {
  if (isDemoModeActive()) return demoMarkNotificationRead(id);
  const { data } = await api.patch(`/notifications/${id}/read`);
  return data.data;
}

export async function markAllNotificationsRead() {
  if (isDemoModeActive()) return demoMarkAllNotificationsRead();
  const { data } = await api.patch("/notifications/read-all");
  return data.data;
}
