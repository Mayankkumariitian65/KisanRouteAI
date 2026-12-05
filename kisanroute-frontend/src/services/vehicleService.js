import api from "./api";
import {
  demoCreateTrip,
  demoCreateVehicle,
  demoGetTripById,
  demoListMyVehicles,
  demoListTrips,
  demoListVehicles,
  demoUpdateTripLocation,
  demoUpdateTripStatus,
  demoUpdateVehicle,
  isDemoModeActive,
} from "./demoStore";

export async function fetchVehicles(params = {}) {
  if (isDemoModeActive()) return demoListVehicles(params);
  const { data } = await api.get("/vehicles", { params });
  return data;
}

export async function fetchMyVehicles(params = {}) {
  if (isDemoModeActive()) return demoListMyVehicles();
  const { data } = await api.get("/vehicles/my", { params });
  return data;
}

export async function createVehicle(payload) {
  if (isDemoModeActive()) return demoCreateVehicle(payload);
  const { data } = await api.post("/vehicles", payload);
  return data.data;
}

export async function updateVehicle(id, payload) {
  if (isDemoModeActive()) return demoUpdateVehicle(id, payload);
  const { data } = await api.put(`/vehicles/${id}`, payload);
  return data.data;
}

export async function deleteVehicle(id) {
  const { data } = await api.delete(`/vehicles/${id}`);
  return data.data;
}

export async function fetchTrips(params = {}) {
  if (isDemoModeActive()) return demoListTrips();
  const { data } = await api.get("/trips", { params });
  return data;
}

export async function fetchTripById(id) {
  if (isDemoModeActive()) return demoGetTripById(id);
  const { data } = await api.get(`/trips/${id}`);
  return data;
}

export async function createTrip(payload) {
  if (isDemoModeActive()) return demoCreateTrip(payload);
  const { data } = await api.post("/trips", payload);
  return data;
}

export async function updateTripStatus(id, payload) {
  if (isDemoModeActive()) return demoUpdateTripStatus(id, payload);
  const { data } = await api.patch(`/trips/${id}/status`, payload);
  return data.data;
}

export async function updateTripLocation(id, payload) {
  if (isDemoModeActive()) return demoUpdateTripLocation(id, payload);
  const { data } = await api.patch(`/trips/${id}/location`, payload);
  return data.data;
}
