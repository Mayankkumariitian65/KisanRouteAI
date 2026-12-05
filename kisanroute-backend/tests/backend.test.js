const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { isMongoConfigured, validateEnv } = require("../config/env");
const { getDbStatus } = require("../config/db");
const { calculateEtaEstimate, estimateDistanceKm } = require("../services/etaService");
const { getTransportAdvice } = require("../services/aiService");
const ApiError = require("../utils/ApiError");

const User = require("../models/User");
const Mandi = require("../models/Mandi");
const Vehicle = require("../models/Vehicle");
const DeliverySlot = require("../models/DeliverySlot");
const Booking = require("../models/Booking");
const BulkGroup = require("../models/BulkGroup");
const Trip = require("../models/Trip");
const QueueToken = require("../models/QueueToken");
const QueueActivity = require("../models/QueueActivity");
const Notification = require("../models/Notification");

describe("KisanRoute Backend Configuration & Models", () => {
  it("reports disconnected DB status cleanly when no Atlas connection is active", () => {
    assert.equal(getDbStatus(), "disconnected");
    assert.equal(typeof isMongoConfigured(), "boolean");
    assert.doesNotThrow(() => validateEnv({ requireMongo: false, requireJwt: false }));
  });

  it("validates all 10 Mongoose model schemas cleanly", async () => {
    const farmer = new User({
      name: "Ramesh Kumar",
      phone: "9876543210",
      password: "Password@123",
      role: "farmer",
      district: "Patna",
    });
    await farmer.validate();

    const mandi = new Mandi({
      name: "Musallahpur Hat Mandi",
      code: "PAT-MSH",
      district: "Patna",
    });
    await mandi.validate();

    const vehicle = new Vehicle({
      transporter: farmer._id,
      registrationNumber: "BR01GA4521",
      vehicleType: "mini_truck",
      capacityKg: 1500,
      ratePerKm: 24,
      baseDistrict: "Patna",
    });
    await vehicle.validate();

    const slot = new DeliverySlot({
      mandi: mandi._id,
      date: "2026-12-06",
      startTime: "06:00",
      endTime: "08:00",
      maxCapacityBookings: 15,
    });
    await slot.validate();

    const booking = new Booking({
      farmer: farmer._id,
      mandi: mandi._id,
      cropType: "Potato",
      quantityKg: 800,
      pickupAddress: "Bihta Krishi Kendra",
      pickupDistrict: "Patna",
      scheduledDate: "2026-12-06",
    });
    await booking.validate();

    const bulk = new BulkGroup({
      creator: farmer._id,
      mandi: mandi._id,
      pickupDistrict: "Patna",
      cropType: "Onion",
      targetDate: "2026-12-06",
      targetCapacityKg: 3000,
    });
    await bulk.validate();

    const trip = new Trip({
      booking: booking._id,
      vehicle: vehicle._id,
      driver: farmer._id,
      transporter: farmer._id,
      mandi: mandi._id,
      originAddress: "Bihta, Patna",
      destinationAddress: "Musallahpur Hat Mandi, Patna",
    });
    await trip.validate();

    const token = new QueueToken({
      tokenNumber: "PAT-MSH-261206-001",
      sequenceNumber: 1,
      mandi: mandi._id,
      farmer: farmer._id,
      queueDate: "2026-12-06",
    });
    await token.validate();

    const activity = new QueueActivity({
      mandi: mandi._id,
      queueToken: token._id,
      action: "token_issued",
      message: "Token issued",
    });
    await activity.validate();

    const notification = new Notification({
      user: farmer._id,
      title: "Booking Created",
      message: "Booking confirmed",
      type: "booking",
    });
    await notification.validate();
  });

  it("computes honest distance & ETA estimates", () => {
    const distanceKm = estimateDistanceKm({
      originDistrict: "Nalanda",
      destinationDistrict: "Patna",
    });
    assert.ok(distanceKm > 0);
    const eta = calculateEtaEstimate({ distanceKm, vehicleType: "mini_truck" });
    assert.equal(eta.isEstimate, true);
    assert.equal(eta.source, "distance_heuristic");
    assert.ok(eta.estimatedMinutes > 0);
  });

  it("returns deterministic heuristic transport advice when GEMINI_API_KEY is absent", async () => {
    const advice = await getTransportAdvice({
      cropType: "Tomato",
      quantityKg: 800,
      mandiName: "Musallahpur Hat Mandi",
      district: "Patna",
      waitingCount: 4,
    });
    assert.equal(advice.isAiGenerated, false);
    assert.equal(advice.provider, "heuristic");
    assert.ok(advice.recommendedSlot);
  });

  it("constructs operational ApiError instances", () => {
    const err = new ApiError(403, "Access denied");
    assert.equal(err.statusCode, 403);
    assert.equal(err.message, "Access denied");
  });

  it("wires auth and admin reset-demo routes cleanly", () => {
    const authRouter = require("../routes/authRoutes");
    const adminRouter = require("../routes/adminRoutes");
    const authPaths = authRouter.stack.filter((l) => l.route).map((l) => l.route.path);
    const adminPaths = adminRouter.stack.filter((l) => l.route).map((l) => l.route.path);
    assert.ok(authPaths.includes("/register"));
    assert.ok(authPaths.includes("/login"));
    assert.ok(adminPaths.includes("/reset-demo"));
  });

  it("returns 503 immediately on auth register/login when DB is disconnected", async () => {
    const authController = require("../controllers/authController");
    let capturedErr = null;
    await authController.login(
      { body: { identifier: "9876543210", password: "Password@123" } },
      {},
      (err) => {
        capturedErr = err;
      },
    );
    assert.equal(capturedErr.statusCode, 503);
  });
});
