const cors = require("cors");
const express = require("express");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");

const { env } = require("./config/env");
const { getDbStatus } = require("./config/db");
const errorMiddleware = require("./middleware/errorMiddleware");
const notFoundMiddleware = require("./middleware/notFoundMiddleware");

const adminRoutes = require("./routes/adminRoutes");
const aiRoutes = require("./routes/aiRoutes");
const authRoutes = require("./routes/authRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const bulkRoutes = require("./routes/bulkRoutes");
const mandiRoutes = require("./routes/mandiRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const queueRoutes = require("./routes/queueRoutes");
const slotRoutes = require("./routes/slotRoutes");
const tripRoutes = require("./routes/tripRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");

const app = express();

const allowedOrigins = Array.from(
  new Set(
    [
      env.clientUrl,
      ...(env.nodeEnv !== "production"
        ? ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:5174"]
        : []),
    ].filter(Boolean),
  ),
);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);

app.get("/api/health", (_request, response) => {
  const database = getDbStatus();
  response.json({
    status: "ok",
    service: "kisanroute-api",
    database,
    mode: database === "connected" ? "atlas" : "demo_standby",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/mandis", mandiRoutes);
app.use("/api/slots", slotRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/bulk", bulkRoutes);
app.use("/api/queue", queueRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/notifications", notificationRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
