const { createServer } = require("node:http");
const { Server } = require("socket.io");

const { env, isMongoConfigured, validateEnv } = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const app = require("./app");
const { initQueueSocket } = require("./sockets/queueSocket");

let server;
let io;

async function startServer() {
  try {
    validateEnv({ requireMongo: false, requireJwt: true });

    if (isMongoConfigured()) {
      await connectDB();
    } else {
      console.warn(
        "MONGO_URI not configured. Starting KisanRoute API in standby mode without MongoDB.",
      );
    }

    server = createServer(app);
    io = new Server(server, {
      cors: {
        origin: env.clientUrl,
        credentials: true,
      },
    });

    initQueueSocket(io);
    app.set("io", io);

    server.listen(env.port, () => {
      console.log(`KisanRoute API listening on port ${env.port}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down KisanRoute API gracefully...`);
  try {
    if (io) {
      io.close();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error("Error during graceful shutdown:", error.message);
    process.exit(1);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
