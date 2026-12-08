import api from "./api";
import {
  demoCreateBooking,
  demoCreateMandi,
  demoCreateSlot,
  demoDeleteMandi,
  demoDeleteSlot,
  demoGetAdminAnalytics,
  demoGetAiAdvice,
  demoListAdminUsers,
  demoListBookings,
  demoListMandis,
  demoListSlots,
  demoUpdateAdminUserStatus,
  demoUpdateBookingStatus,
  isDemoModeActive,
  resetDemoDatabase,
} from "./demoStore";

export async function fetchMandis(params = {}) {
  if (isDemoModeActive()) return demoListMandis(params);
  const { data } = await api.get("/mandis", { params });
  return data;
}

export async function fetchMandiById(id) {
  const { data } = await api.get(`/mandis/${id}`);
  return data.data;
}

export async function createMandi(payload) {
  if (isDemoModeActive()) return demoCreateMandi(payload);
  const { data } = await api.post("/mandis", payload);
  return data.data;
}

export async function updateMandi(id, payload) {
  const { data } = await api.put(`/mandis/${id}`, payload);
  return data.data;
}

export async function deleteMandi(id) {
  if (isDemoModeActive()) return demoDeleteMandi(id);
  const { data } = await api.delete(`/mandis/${id}`);
  return data.data;
}

export async function fetchSlots(params = {}) {
  if (isDemoModeActive()) return demoListSlots(params);
  const { data } = await api.get("/slots", { params });
  return data.data;
}

export async function createSlot(payload) {
  if (isDemoModeActive()) return demoCreateSlot(payload);
  const { data } = await api.post("/slots", payload);
  return data.data;
}

export async function updateSlot(id, payload) {
  const { data } = await api.put(`/slots/${id}`, payload);
  return data.data;
}

export async function deleteSlot(id) {
  if (isDemoModeActive()) return demoDeleteSlot(id);
  const { data } = await api.delete(`/slots/${id}`);
  return data;
}

export async function fetchBookings(params = {}) {
  if (isDemoModeActive()) return demoListBookings(params);
  const { data } = await api.get("/bookings", { params });
  return data;
}

export async function createBooking(payload) {
  if (isDemoModeActive()) return demoCreateBooking(payload);
  const { data } = await api.post("/bookings", payload);
  return data;
}

export async function updateBookingStatus(id, status) {
  if (isDemoModeActive()) return demoUpdateBookingStatus(id, status);
  const { data } = await api.patch(`/bookings/${id}/status`, { status });
  return data.data;
}

export async function fetchBookingAiAdvice(payload) {
  if (isDemoModeActive()) return demoGetAiAdvice(payload);
  const { data } = await api.post("/bookings/ai-advice", payload);
  return data.data;
}

export async function fetchAdminAnalytics(params = {}) {
  if (isDemoModeActive()) return demoGetAdminAnalytics(params);
  const { data } = await api.get("/admin/analytics", { params });
  return data.data;
}

export async function fetchAdminUsers(params = {}) {
  if (isDemoModeActive()) return demoListAdminUsers(params);
  const { data } = await api.get("/admin/users", { params });
  return data;
}

export async function updateAdminUserStatus(id, payload) {
  if (isDemoModeActive()) return demoUpdateAdminUserStatus(id, payload);
  const { data } = await api.patch(`/admin/users/${id}/status`, payload);
  return data.data;
}

export async function resetDemoDataset() {
  if (isDemoModeActive()) {
    resetDemoDatabase();
    return {
      success: true,
      message: "Demo sample data reset. Registered user accounts were preserved.",
    };
  }
  const { data } = await api.post("/admin/reset-demo");
  return data;
}
