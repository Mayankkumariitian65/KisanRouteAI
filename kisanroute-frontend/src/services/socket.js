import { io } from "socket.io-client";
import { getStoredToken, probeBackendHealth, SOCKET_BASE_URL } from "./api";
import { isDemoModeActive } from "./demoStore";

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_BASE_URL || undefined, {
      autoConnect: false,
      transports: ["polling", "websocket"],
      reconnectionAttempts: 4,
      reconnectionDelay: 2000,
    });
  }
  return socketInstance;
}

export function connectSocket() {
  const socket = getSocket();
  if (isDemoModeActive()) {
    return socket;
  }

  probeBackendHealth().then((health) => {
    if (!health.reachable) return;
    const token = getStoredToken();
    socket.auth = token ? { token } : {};
    if (!socket.connected) {
      socket.connect();
    }
  });

  return socket;
}

export function disconnectSocket() {
  if (socketInstance && socketInstance.connected) {
    socketInstance.disconnect();
  }
}
