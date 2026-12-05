import api from "./api";
import {
  demoGetCurrentUser,
  demoListDrivers,
  demoLogin,
  demoRegister,
  demoUpdateProfile,
  getDemoCredentialsList,
  isDemoModeActive,
  setDemoModeActive,
} from "./demoStore";

export function isUsingDemoData() {
  return isDemoModeActive();
}

export async function loginWithDemoRole(role) {
  const account = getDemoCredentialsList().find((a) => a.role === role);
  if (!account) throw new Error("Demo role not found.");
  return demoLogin({ identifier: account.phone, password: account.password });
}

export async function loginUser(credentials) {
  if (credentials.useDemo) {
    return demoLogin(credentials);
  }
  try {
    const { data } = await api.post("/auth/login", credentials);
    setDemoModeActive(false);
    return data.data;
  } catch (err) {
    // If backend is offline or running without MongoDB in Round 1, allow valid demo credentials cleanly
    const isDemoAccount = getDemoCredentialsList().some(
      (a) =>
        a.phone === credentials.identifier ||
        `farmer.demo@kisanroute.in` === credentials.identifier,
    );
    if (!err.status || err.status >= 500 || isDemoAccount) {
      return demoLogin(credentials);
    }
    throw err;
  }
}

export async function registerUser(payload) {
  try {
    const { data } = await api.post("/auth/register", payload);
    setDemoModeActive(false);
    return data.data;
  } catch (err) {
    if (!err.status || err.status >= 500) {
      return demoRegister(payload);
    }
    throw err;
  }
}

export async function fetchCurrentUser() {
  if (isDemoModeActive()) {
    return demoGetCurrentUser();
  }
  const { data } = await api.get("/auth/me");
  return data.data.user;
}

export async function updateUserProfile(payload) {
  if (isDemoModeActive()) {
    return demoUpdateProfile(payload);
  }
  const { data } = await api.put("/auth/profile", payload);
  return data.data.user;
}

export async function fetchDrivers(params = {}) {
  if (isDemoModeActive()) {
    return demoListDrivers();
  }
  const { data } = await api.get("/auth/drivers", { params });
  return data.data;
}
