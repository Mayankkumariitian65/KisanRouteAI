import { useEffect, useState } from "react";
import { connectSocket, getSocket } from "../services/socket";

export function useSocket({ roomEvent, roomLeaveEvent, roomId, onEvent }) {
  const [connected, setConnected] = useState(() => getSocket().connected);
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);

  useEffect(() => {
    const socket = connectSocket();

    const handleConnect = () => {
      setConnected(true);
      if (roomEvent && roomId) {
        socket.emit(roomEvent, roomId);
      }
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    if (socket.connected && roomEvent && roomId) {
      socket.emit(roomEvent, roomId);
    }

    const cleanups = [];
    if (onEvent && typeof onEvent === "object") {
      for (const [eventName, handler] of Object.entries(onEvent)) {
        const wrapped = (payload) => {
          setLastUpdatedAt(new Date());
          handler(payload);
        };
        socket.on(eventName, wrapped);
        cleanups.push(() => socket.off(eventName, wrapped));
      }
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      if (roomLeaveEvent && roomId) {
        socket.emit(roomLeaveEvent, roomId);
      }
      cleanups.forEach((fn) => fn());
    };
  }, [roomEvent, roomLeaveEvent, roomId, onEvent]);

  return { connected, lastUpdatedAt, socket: getSocket() };
}
