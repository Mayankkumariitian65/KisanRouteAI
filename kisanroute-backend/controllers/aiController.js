const Trip = require("../models/Trip");
const { getDbStatus } = require("../config/db");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const {
  askRoleAssistant,
  getAiStatusSnapshot,
} = require("../services/aiService");
const { buildRoleOperationalContext } = require("../services/etaService");
const { createNotification } = require("../services/notificationService");
const { emitTripUpdate } = require("../sockets/queueSocket");

const getAiStatus = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: getAiStatusSnapshot(req.user),
  });
});

const getSmartEta = asyncHandler(async (req, res) => {
  if (getDbStatus() !== "connected") {
    throw new ApiError(
      503,
      "Database is not connected (standby mode). Connect MongoDB Atlas to query live Smart ETA.",
    );
  }

  const { tripId, bookingId, mandiId } = req.query;
  const context = await buildRoleOperationalContext({
    user: req.user,
    tripId: tripId || null,
    bookingId: bookingId || null,
    mandiId: mandiId || null,
  });

  res.json({
    success: true,
    data: context,
  });
});

const chatWithAssistant = asyncHandler(async (req, res) => {
  const { message, tripId, bookingId, mandiId } = req.body;
  const result = await askRoleAssistant({
    user: req.user,
    message,
    tripId: tripId || null,
    bookingId: bookingId || null,
    mandiId: mandiId || null,
  });

  res.json({
    success: true,
    data: result,
  });
});

const reportTripDelay = asyncHandler(async (req, res) => {
  if (getDbStatus() !== "connected") {
    throw new ApiError(503, "Database is not connected (standby mode).");
  }

  const { reason, delayMinutes = 20 } = req.body;
  const io = req.app.get("io");
  const extraMinutes = Math.max(5, Math.min(360, Number(delayMinutes) || 20));

  const trip = await Trip.findById(req.params.id).populate("booking", "farmer bookingCode");
  if (!trip) {
    throw new ApiError(404, "Trip not found");
  }

  const isAssignedDriver = trip.driver.toString() === req.user._id.toString();
  if (req.user.role !== "admin" && !isAssignedDriver) {
    throw new ApiError(403, "Only the assigned driver or admin can report trip delays.");
  }

  if (["completed", "cancelled"].includes(trip.status)) {
    throw new ApiError(400, `Cannot report delay for a ${trip.status} trip.`);
  }

  const baseEta = trip.etaTimestamp ? new Date(trip.etaTimestamp).getTime() : Date.now();
  trip.etaTimestamp = new Date(Math.max(baseEta, Date.now()) + extraMinutes * 60 * 1000);
  trip.estimatedMinutes = (trip.estimatedMinutes || 30) + extraMinutes;
  trip.checkpoints.push({
    label: `DELAY (+${extraMinutes}m)`,
    status: trip.status,
    timestamp: new Date(),
    note: reason,
  });
  await trip.save();

  const notifyPromises = [];
  if (trip.booking?.farmer) {
    notifyPromises.push(
      createNotification(
        {
          userId: trip.booking.farmer,
          title: `Trip ${trip.tripCode} Delay Notice (+${extraMinutes}m)`,
          message: `Driver reported a delay (+${extraMinutes} min): ${reason}`,
          type: "trip",
          relatedModel: "Trip",
          relatedId: trip._id,
        },
        io,
      ),
    );
  }
  if (trip.transporter) {
    notifyPromises.push(
      createNotification(
        {
          userId: trip.transporter,
          title: `Fleet Delay Alert (${trip.tripCode})`,
          message: `Reported delay (+${extraMinutes} min): ${reason}`,
          type: "trip",
          relatedModel: "Trip",
          relatedId: trip._id,
        },
        io,
      ),
    );
  }
  await Promise.all(notifyPromises);

  emitTripUpdate(io, trip._id, {
    tripId: trip._id,
    status: trip.status,
    etaTimestamp: trip.etaTimestamp,
    estimatedMinutes: trip.estimatedMinutes,
    checkpoints: trip.checkpoints,
  });

  res.json({
    success: true,
    message: `Delay (+${extraMinutes} mins) recorded and stakeholders notified.`,
    data: {
      tripId: trip._id,
      tripCode: trip.tripCode,
      estimatedMinutes: trip.estimatedMinutes,
      etaTimestamp: trip.etaTimestamp,
      checkpoints: trip.checkpoints,
    },
  });
});

module.exports = {
  getAiStatus,
  getSmartEta,
  chatWithAssistant,
  reportTripDelay,
};
