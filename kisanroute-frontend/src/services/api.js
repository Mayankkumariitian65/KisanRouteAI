import axios from "axios";

const TOKEN_STORAGE_KEY = "kisanroute_auth_token";

export function getStoredToken() {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function clearStoredToken() {
  setStoredToken("");
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "/api" : "http://localhost:5000/api");

export const SOCKET_BASE_URL = API_BASE_URL.startsWith("/")
  ? ""
  : API_BASE_URL.replace(/\/api\/?$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const message =
      error?.response?.data?.message ||
      error?.message ||
      "Unable to reach KisanRoute server. Please try again.";

    if (status === 401) {
      clearStoredToken();
      window.dispatchEvent(new CustomEvent("kisanroute:unauthorized"));
    }

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.errors = error?.response?.data?.errors || [];
    return Promise.reject(normalizedError);
  },
);

let cachedHealth = null;
let cachedAt = 0;
let pendingProbe = null;

export async function probeBackendHealth({ force = false } = {}) {
  const now = Date.now();
  if (!force && cachedHealth && now - cachedAt < 30000) {
    return cachedHealth;
  }
  if (pendingProbe) {
    return pendingProbe;
  }

  // Only probe if a real API URL is explicitly set or running on local dev proxy
  const isLocalHost =
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1"].includes(window.location.hostname);

  if (!import.meta.env.VITE_API_URL && !isLocalHost) {
    cachedHealth = { reachable: false, database: "disconnected", mode: "local_only" };
    cachedAt = now;
    return cachedHealth;
  }

  pendingProbe = api
    .get("/health", { timeout: 3000 })
    .then((res) => {
      cachedHealth = {
        reachable: true,
        database: res?.data?.database || "disconnected",
        mode: res?.data?.mode || "demo_standby",
      };
      cachedAt = Date.now();
      return cachedHealth;
    })
    .catch(() => {
      cachedHealth = { reachable: false, database: "disconnected", mode: "offline" };
      cachedAt = Date.now();
      return cachedHealth;
    })
    .finally(() => {
      pendingProbe = null;
    });

  return pendingProbe;
}

export default api;
