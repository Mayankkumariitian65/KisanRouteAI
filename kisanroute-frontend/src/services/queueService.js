import api from "./api";
import {
  demoGetMandiQueue,
  demoGetMyQueueTokens,
  demoIssueQueueToken,
  demoUpdateQueueTokenStatus,
  isDemoModeActive,
} from "./demoStore";

export async function fetchMandiQueue(mandiId, date) {
  if (isDemoModeActive()) return demoGetMandiQueue(mandiId);
  const { data } = await api.get(`/queue/mandi/${mandiId}`, {
    params: date ? { date } : {},
  });
  return data.data;
}

export async function fetchMyQueueTokens() {
  if (isDemoModeActive()) return demoGetMyQueueTokens();
  const { data } = await api.get("/queue/my");
  return data.data;
}

export async function issueQueueToken(payload) {
  if (isDemoModeActive()) return demoIssueQueueToken(payload);
  const { data } = await api.post("/queue/token", payload);
  return data.data;
}

export async function updateQueueTokenStatus(tokenId, payload) {
  if (isDemoModeActive()) return demoUpdateQueueTokenStatus(tokenId, payload);
  const { data } = await api.patch(`/queue/token/${tokenId}/status`, payload);
  return data.data;
}
