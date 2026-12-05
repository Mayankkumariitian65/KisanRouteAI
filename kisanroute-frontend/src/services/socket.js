import { io } from "socket.io-client";
import { getStoredToken, SOCKET_BASE_URL } from "./api";

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    socketInstance = io(SOCKET_BASE_URL, {
      autoConnect: false,
      transports: ["websocket", "polling"],
      reconnectionAttempts: 6,
      reconnectionDelay: 1500,
    });
  }
  return socketInstance;
}

export function connectSocket() {
  const socket = getSocket();
  const token = getStoredToken();
  socket.auth = token ? { token } : {};
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

export function disconnectSocket() {
  if (socketInstance && socketInstance.connected) {
    socketInstance.disconnect();
  }
}
