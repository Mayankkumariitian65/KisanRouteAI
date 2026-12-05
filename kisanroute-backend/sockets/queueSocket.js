const { verifyToken } = require("../utils/generateToken");

function initQueueSocket(io) {
  io.use((socket, next) => {
    const rawToken = socket.handshake.auth?.token;
    if (!rawToken) {
      return next();
    }

    const token = rawToken.startsWith("Bearer ")
      ? rawToken.slice(7).trim()
      : rawToken;

    try {
      const decoded = verifyToken(token);
      socket.user = { id: decoded.id, role: decoded.role };
    } catch {
      // Allow public queue board connection even if token expired.
      socket.user = null;
    }

    return next();
  });

  io.on("connection", (socket) => {
    if (socket.user?.id) {
      socket.join(`user:${socket.user.id}`);
    }

    socket.on("queue:join", (mandiId) => {
      if (typeof mandiId === "string" && mandiId.trim()) {
        socket.join(`mandi:${mandiId.trim()}`);
      }
    });

    socket.on("queue:leave", (mandiId) => {
      if (typeof mandiId === "string" && mandiId.trim()) {
        socket.leave(`mandi:${mandiId.trim()}`);
      }
    });

    socket.on("trip:join", (tripId) => {
      if (typeof tripId === "string" && tripId.trim()) {
        socket.join(`trip:${tripId.trim()}`);
      }
    });

    socket.on("trip:leave", (tripId) => {
      if (typeof tripId === "string" && tripId.trim()) {
        socket.leave(`trip:${tripId.trim()}`);
      }
    });
  });

  return io;
}

function emitQueueUpdate(io, mandiId, payload) {
  if (!io || !mandiId) return;
  io.to(`mandi:${mandiId.toString()}`).emit("queue:updated", payload);
}

function emitNotification(io, userId, notification) {
  if (!io || !userId) return;
  io.to(`user:${userId.toString()}`).emit("notification:new", notification);
}

function emitTripUpdate(io, tripId, payload) {
  if (!io || !tripId) return;
  io.to(`trip:${tripId.toString()}`).emit("trip:updated", payload);
}

module.exports = {
  initQueueSocket,
  emitQueueUpdate,
  emitNotification,
  emitTripUpdate,
};
