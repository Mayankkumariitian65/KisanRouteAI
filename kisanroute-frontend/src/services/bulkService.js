import api from "./api";
import {
  demoCreateBulkGroup,
  demoJoinBulkGroup,
  demoListBulkGroups,
  isDemoModeActive,
} from "./demoStore";

export async function fetchBulkGroups(params = {}) {
  if (isDemoModeActive()) return demoListBulkGroups();
  const { data } = await api.get("/bulk", { params });
  return data;
}

export async function createBulkGroup(payload) {
  if (isDemoModeActive()) return demoCreateBulkGroup(payload);
  const { data } = await api.post("/bulk", payload);
  return data.data;
}

export async function joinBulkGroup(id, payload) {
  if (isDemoModeActive()) return demoJoinBulkGroup(id, payload);
  const { data } = await api.post(`/bulk/${id}/join`, payload);
  return data.data;
}

export async function matchBulkVehicle(id, vehicleId) {
  const { data } = await api.post(`/bulk/${id}/match-vehicle`, { vehicleId });
  return data.data;
}
