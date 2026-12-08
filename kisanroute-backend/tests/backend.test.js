const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { isMongoConfigured, validateEnv } = require("../config/env");
const { getDbStatus } = require("../config/db");
const { calculateEtaEstimate, estimateDistanceKm } = require("../services/etaService");
const { getTransportAdvice } = require("../services/aiService");
const ApiError = require("../utils/ApiError");
const mongoose = require("mongoose");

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

  it("escapes user-supplied values before building database search regexes", () => {
    const escapeRegex = require("../utils/escapeRegex");
    const pattern = new RegExp(escapeRegex("Pat.*(north)"), "i");
    assert.equal(pattern.test("Pat.*(north)"), true);
    assert.equal(pattern.test("Patanynorth"), false);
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

  it("registers an account without accepting a privileged public role", async (t) => {
    const authController = require("../controllers/authController");
    const originalReadyState = mongoose.connection.readyState;
    mongoose.connection.readyState = 1;
    t.after(() => {
      mongoose.connection.readyState = originalReadyState;
    });

    let createdUser;
    t.mock.method(User, "findOne", async () => null);
    t.mock.method(User, "create", async (input) => {
      createdUser = input;
      return {
        _id: new mongoose.Types.ObjectId(),
        role: input.role,
        toJSON: () => ({ role: input.role }),
      };
    });

    const result = await new Promise((resolve, reject) => {
      authController.register(
        {
          body: {
            name: "Ramesh Kumar",
            phone: "9876543210",
            password: "Password@123",
            role: "admin",
          },
        },
        {
          status: (code) => ({
            json: (body) => resolve({ code, body }),
          }),
        },
        reject,
      );
    });

    assert.equal(result.code, 201);
    assert.equal(createdUser.role, "farmer");
    assert.equal(result.body.data.user.role, "farmer");
  });

  it("authenticates valid credentials and rejects an incorrect password", async (t) => {
    const authController = require("../controllers/authController");
    const bcrypt = require("bcryptjs");
    const originalReadyState = mongoose.connection.readyState;
    mongoose.connection.readyState = 1;
    t.after(() => {
      mongoose.connection.readyState = originalReadyState;
    });

    const passwordHash = await bcrypt.hash("Password@123", 4);
    const user = {
      _id: new mongoose.Types.ObjectId(),
      role: "farmer",
      isActive: true,
      comparePassword: (candidate) => bcrypt.compare(candidate, passwordHash),
      save: async () => {},
      toJSON: () => ({ role: "farmer" }),
    };
    t.mock.method(User, "findOne", () => ({
      select: async () => user,
    }));

    const invoke = (password) =>
      new Promise((resolve, reject) => {
        authController.login(
          { body: { identifier: "9876543210", password } },
          {
            json: (body) => resolve(body),
          },
          reject,
        );
      });

    const response = await invoke("Password@123");
    assert.equal(response.success, true);
    assert.ok(response.data.token);

    await assert.rejects(invoke("Incorrect@123"), (error) => {
      assert.equal(error.statusCode, 401);
      return true;
    });
  });

  it("prevents creating a booking that would exceed slot weight capacity", async (t) => {
    const bookingService = require("../services/bookingService");
    const mandi = {
      _id: new mongoose.Types.ObjectId(),
      isActive: true,
    };
    let slotFilter;
    t.mock.method(Mandi, "findById", async () => mandi);
    t.mock.method(DeliverySlot, "findOneAndUpdate", async (filter) => {
      slotFilter = filter;
      return null;
    });

    await assert.rejects(
      bookingService.createBooking(new mongoose.Types.ObjectId(), {
        mandiId: mandi._id,
        slotId: new mongoose.Types.ObjectId(),
        cropType: "Potato",
        quantityKg: 700,
        pickupAddress: "Bihta",
        pickupDistrict: "Patna",
        scheduledDate: "2026-12-06",
      }),
      (error) => error.statusCode === 400,
    );
    assert.deepEqual(slotFilter.$expr.$and[1].$lte[0].$add, [
      "$bookedWeightKg",
      700,
    ]);
    assert.equal(slotFilter.$expr.$and[1].$lte[1], "$maxWeightKg");
  });

  it("rejects a vehicle with insufficient capacity for an individual booking", async (t) => {
    const bookingService = require("../services/bookingService");
    const mandi = {
      _id: new mongoose.Types.ObjectId(),
      isActive: true,
    };
    t.mock.method(Mandi, "findById", async () => mandi);
    t.mock.method(Vehicle, "findById", async () => ({
      capacityKg: 500,
      status: "available",
    }));

    await assert.rejects(
      bookingService.createBooking(new mongoose.Types.ObjectId(), {
        mandiId: mandi._id,
        vehicleId: new mongoose.Types.ObjectId(),
        cropType: "Potato",
        quantityKg: 700,
      }),
      (error) => error.statusCode === 400 && /capacity/i.test(error.message),
    );
  });

  it("creates a transport booking and returns an explicitly estimated ETA", async (t) => {
    const bookingService = require("../services/bookingService");
    const mandi = {
      _id: new mongoose.Types.ObjectId(),
      name: "Musallahpur Hat Mandi",
      district: "Patna",
      coordinates: { lat: 25.5941, lng: 85.1376 },
      isActive: true,
    };
    const booking = {
      _id: new mongoose.Types.ObjectId(),
      bookingCode: "KR-261206-TEST",
      status: "pending",
    };
    t.mock.method(Mandi, "findById", async () => mandi);
    t.mock.method(Booking, "create", async () => booking);
    t.mock.method(Booking, "findById", () => ({
      populate() {
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve(booking).then(resolve, reject);
      },
    }));
    t.mock.method(Notification, "create", async () => ({}));

    const result = await bookingService.createBooking(
      new mongoose.Types.ObjectId(),
      {
        mandiId: mandi._id,
        cropType: "Potato",
        quantityKg: 700,
        pickupAddress: "Bihta",
        pickupDistrict: "Patna",
        scheduledDate: "2026-12-06",
      },
    );

    assert.equal(result.booking.bookingCode, booking.bookingCode);
    assert.equal(result.booking.status, "pending");
    assert.equal(result.etaEstimate.isEstimate, true);
  });

  it("rejects a vehicle that cannot carry a bulk group's current load", async (t) => {
    const bulkMatchingService = require("../services/bulkMatchingService");
    const transporterId = new mongoose.Types.ObjectId();
    const group = {
      _id: new mongoose.Types.ObjectId(),
      status: "forming",
      currentWeightKg: 1200,
      members: [],
      mandi: { name: "Musallahpur Hat Mandi" },
    };
    t.mock.method(BulkGroup, "findById", () => ({
      populate: async () => group,
    }));
    t.mock.method(Vehicle, "findById", async () => ({
      _id: new mongoose.Types.ObjectId(),
      status: "available",
      capacityKg: 1000,
      transporter: transporterId,
    }));

    await assert.rejects(
      bulkMatchingService.matchVehicleToBulkGroup(
        group._id,
        { _id: transporterId, role: "transporter" },
        new mongoose.Types.ObjectId(),
      ),
      (error) => error.statusCode === 400 && /capacity/i.test(error.message),
    );
  });

  it("matches a bulk group only after atomically reserving the vehicle", async (t) => {
    const bulkMatchingService = require("../services/bulkMatchingService");
    const farmerId = new mongoose.Types.ObjectId();
    const transporterId = new mongoose.Types.ObjectId();
    const vehicleId = new mongoose.Types.ObjectId();
    const group = {
      _id: new mongoose.Types.ObjectId(),
      status: "forming",
      currentWeightKg: 1200,
      members: [{ farmer: farmerId }],
      mandi: { name: "Musallahpur Hat Mandi" },
      save: async () => {},
    };
    const reservedVehicle = {
      _id: vehicleId,
      registrationNumber: "BR01GA4521",
      status: "booked",
    };
    let groupRead = 0;
    let reservationFilter;
    t.mock.method(BulkGroup, "findById", () => {
      groupRead += 1;
      if (groupRead === 1) {
        return { populate: async () => group };
      }
      return {
        populate() {
          return this;
        },
        then(resolve, reject) {
          return Promise.resolve(group).then(resolve, reject);
        },
      };
    });
    t.mock.method(Vehicle, "findById", async () => ({
      _id: vehicleId,
      status: "available",
      capacityKg: 1500,
      transporter: transporterId,
    }));
    t.mock.method(Vehicle, "findOneAndUpdate", async (filter) => {
      reservationFilter = filter;
      return reservedVehicle;
    });
    t.mock.method(Notification, "create", async () => ({}));

    await bulkMatchingService.matchVehicleToBulkGroup(
      group._id,
      { _id: transporterId, role: "transporter" },
      vehicleId,
    );

    assert.equal(group.status, "matched");
    assert.equal(group.vehicle, vehicleId);
    assert.equal(reservationFilter.status, "available");
    assert.deepEqual(reservationFilter.capacityKg, { $gte: 1200 });
  });

  it("enforces role checks and handles HTTP validation and not-found errors", async (t) => {
    const { authorize } = require("../middleware/roleMiddleware");
    let farmerError;
    authorize("admin")({ user: { role: "farmer" } }, {}, (error) => {
      farmerError = error;
    });
    assert.equal(farmerError.statusCode, 403);

    const bookingRouter = require("../routes/bookingRoutes");
    const listBookingsRoute = bookingRouter.stack.find(
      (layer) => layer.route && layer.route.path === "/",
    );
    let driverError;
    listBookingsRoute.route.stack[0].handle(
      { user: { role: "driver" } },
      {},
      (error) => {
        driverError = error;
      },
    );
    assert.equal(driverError.statusCode, 403);

    const app = require("../app");
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    t.after(
      () =>
        new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        }),
    );
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.equal((await health.json()).mode, "demo_standby");

    const invalidRegistration = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Farmer Name",
        phone: "123",
        password: "Password@123",
      }),
    });
    assert.equal(invalidRegistration.status, 400);
    assert.equal((await invalidRegistration.json()).success, false);

    const missingRoute = await fetch(`${baseUrl}/api/not-a-route`);
    assert.equal(missingRoute.status, 404);
    assert.equal((await missingRoute.json()).success, false);

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const login = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          identifier: "9876543210",
          password: "Password@123",
        }),
      });
      assert.equal(login.status, 503);
    }
    const throttledLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        identifier: "9876543210",
        password: "Password@123",
      }),
    });
    assert.equal(throttledLogin.status, 429);
  });

  it("issues queue tokens with sequential numbering and calculated position/ETA", async (t) => {
    const queueService = require("../services/queueService");
    const mandi = {
      _id: new mongoose.Types.ObjectId(),
      name: "Musallahpur Hat Mandi",
      code: "PAT-MSH",
      district: "Patna",
      gateCount: 2,
      avgUnloadingMinutes: 20,
      isActive: true,
    };
    const token = {
      _id: new mongoose.Types.ObjectId(),
      status: "waiting",
      sequenceNumber: 8,
      tokenNumber: "PAT-MSH-261206-008",
      position: 3,
      estimatedWaitMinutes: 40,
      queueDate: "2026-12-06",
      farmer: new mongoose.Types.ObjectId(),
      mandi: mandi._id,
    };
    let tokenFindOneCalls = 0;
    const populatedQuery = (result) => ({
      populate() {
        return this;
      },
      then(resolve, reject) {
        return Promise.resolve(result).then(resolve, reject);
      },
    });

    t.mock.method(Mandi, "findById", async () => mandi);
    t.mock.method(QueueToken, "findOne", () => {
      tokenFindOneCalls += 1;
      if (tokenFindOneCalls === 1) {
        return Promise.resolve(null);
      }
      return {
        sort: async () => ({ sequenceNumber: 7 }),
      };
    });
    t.mock.method(QueueToken, "countDocuments", async () => 2);
    t.mock.method(QueueToken, "create", async () => token);
    let farmerProjection;
    t.mock.method(QueueToken, "find", () => ({
      populate(path, selection) {
        if (path === "farmer") {
          farmerProjection = selection;
        }
        return this;
      },
      sort: async () => [token],
    }));
    t.mock.method(QueueToken, "findById", () => populatedQuery(token));
    t.mock.method(QueueActivity, "create", async () => ({}));
    t.mock.method(QueueActivity, "find", () => ({
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      limit: async () => [],
    }));
    t.mock.method(Notification, "create", async () => ({}));

    const issued = await queueService.issueQueueToken(
      new mongoose.Types.ObjectId(),
      { mandiId: mandi._id, queueDate: "2026-12-06" },
    );

    assert.equal(issued.tokenNumber, "PAT-MSH-261206-008");
    assert.equal(issued.position, 3);
    assert.equal(issued.estimatedWaitMinutes, 40);
    assert.equal(/\bphone\b/.test(farmerProjection), false);
  });

  it("restricts live trip Socket.IO rooms to authenticated trip participants", async (t) => {
    const { initQueueSocket } = require("../sockets/queueSocket");
    const generateToken = require("../utils/generateToken");
    const userId = new mongoose.Types.ObjectId();
    const tripId = new mongoose.Types.ObjectId().toString();
    const trip = {
      driver: new mongoose.Types.ObjectId(),
      transporter: new mongoose.Types.ObjectId(),
      booking: { farmer: new mongoose.Types.ObjectId() },
    };
    t.mock.method(Trip, "findById", () => ({
      populate: async () => trip,
    }));

    const io = {
      use(middleware) {
        this.middleware = middleware;
      },
      on(eventName, handler) {
        if (eventName === "connection") this.connectionHandler = handler;
      },
    };
    initQueueSocket(io);

    const socketEvents = new Map();
    const joinedRooms = [];
    const emittedEvents = [];
    const socket = {
      handshake: {
        auth: {
          token: generateToken({ _id: userId, role: "farmer" }),
        },
      },
      on(eventName, handler) {
        socketEvents.set(eventName, handler);
      },
      join(room) {
        joinedRooms.push(room);
      },
      emit(eventName) {
        emittedEvents.push(eventName);
      },
    };
    await new Promise((resolve, reject) => {
      io.middleware(socket, (error) => (error ? reject(error) : resolve()));
    });
    io.connectionHandler(socket);

    joinedRooms.length = 0;
    await socketEvents.get("trip:join")(tripId);
    assert.deepEqual(joinedRooms, []);
    assert.ok(emittedEvents.includes("trip:error"));

    trip.booking.farmer = userId;
    await socketEvents.get("trip:join")(tripId);
    assert.deepEqual(joinedRooms, [`trip:${tripId}`]);
  });

  it("denies non-admin queue status changes and keeps token numbers unique", async (t) => {
    const queueService = require("../services/queueService");
    let tokenStatus = "waiting";
    const farmerId = new mongoose.Types.ObjectId();
    t.mock.method(QueueToken, "findById", () => ({
      populate: async () => ({
        status: tokenStatus,
        farmer: farmerId,
        mandi: {},
      }),
    }));

    await assert.rejects(
      queueService.updateQueueTokenStatus(
        new mongoose.Types.ObjectId(),
        { _id: new mongoose.Types.ObjectId(), role: "transporter" },
        "called",
      ),
      (error) => error.statusCode === 403,
    );

    tokenStatus = "called";
    await assert.rejects(
      queueService.updateQueueTokenStatus(
        new mongoose.Types.ObjectId(),
        {
          _id: farmerId,
          role: "farmer",
        },
        "cancelled",
      ),
      (error) => error.statusCode === 400,
    );

    const first = queueService.formatQueueTokenNumber(
      "PAT-MSH",
      "2026-12-06",
      1,
    );
    const second = queueService.formatQueueTokenNumber(
      "PAT-MSH",
      "2026-12-06",
      2,
    );
    assert.equal(first, "PAT-MSH-261206-001");
    assert.notEqual(first, second);
  });

  it("serializes API errors without exposing internal stack traces in production", () => {
    const errorMiddleware = require("../middleware/errorMiddleware");
    const { env } = require("../config/env");
    const previousNodeEnv = env.nodeEnv;
    env.nodeEnv = "production";

    const response = {
      statusCode: null,
      payload: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        this.payload = payload;
        return this;
      },
    };
    try {
      errorMiddleware(
        Object.assign(new Error("Internal failure"), { statusCode: 500 }),
        {},
        response,
        () => {},
      );
    } finally {
      env.nodeEnv = previousNodeEnv;
    }

    assert.equal(response.statusCode, 500);
    assert.equal(response.payload.message, "Internal failure");
    assert.equal("stack" in response.payload, false);
  });

  it("assigns queue positions and ETA in sequence", async (t) => {
    const queueService = require("../services/queueService");
    const waitingTokens = [
      { save: async () => {} },
      { save: async () => {} },
      { save: async () => {} },
    ];
    t.mock.method(QueueToken, "find", () => ({
      sort: async () => waitingTokens,
    }));

    const count = await queueService.recalculateWaitingPositions(
      new mongoose.Types.ObjectId(),
      "2026-12-06",
      25,
    );

    assert.equal(count, 3);
    assert.deepEqual(
      waitingTokens.map(({ position, estimatedWaitMinutes }) => ({
        position,
        estimatedWaitMinutes,
      })),
      [
        { position: 1, estimatedWaitMinutes: 0 },
        { position: 2, estimatedWaitMinutes: 25 },
        { position: 3, estimatedWaitMinutes: 50 },
      ],
    );
  });

  it("computes grounded Smart ETA breakdown, congestion wait, and missing telemetry flags", () => {
    const {
      estimateQueueGateWait,
      computeTripEtaBreakdown,
    } = require("../services/etaService");

    const gateStats = estimateQueueGateWait({
      waitingCount: 12,
      avgUnloadingMinutes: 20,
      gateCount: 2,
      tokenPosition: 4,
    });
    assert.equal(gateStats.estimatedWaitMinutes, 30);
    assert.equal(gateStats.congestionLevel, "high");

    const emptyEta = computeTripEtaBreakdown({});
    assert.equal(emptyEta.hasActiveRecord, false);
    assert.equal(emptyEta.dataConfidence, "unavailable");

    const bookingOnlyEta = computeTripEtaBreakdown({
      booking: {
        bookingCode: "KR-TEST-01",
        status: "pending",
        cropType: "Potato",
        quantityKg: 800,
        distanceKm: 24,
        vehicle: null,
        slot: null,
      },
      queueMetrics: gateStats,
    });
    assert.equal(bookingOnlyEta.hasActiveRecord, true);
    assert.equal(bookingOnlyEta.isApproximate, true);
    assert.ok(bookingOnlyEta.missingFields.includes("assigned_trip"));
    assert.ok(bookingOnlyEta.missingFields.includes("assigned_vehicle"));
    assert.ok(bookingOnlyEta.totalEstimatedMinutes > bookingOnlyEta.queueWaitMinutes);

    const overdueTripEta = computeTripEtaBreakdown({
      trip: {
        tripCode: "TRP-TEST-9",
        status: "in_transit",
        originAddress: "Bihta, Patna",
        destinationAddress: "Musallahpur Hat Mandi, Patna",
        distanceKm: 30,
        estimatedMinutes: 55,
        etaTimestamp: new Date(Date.now() - 25 * 60 * 1000),
        startedAt: new Date(Date.now() - 65 * 60 * 1000),
        checkpoints: [{ label: "DELAY (+15m)", note: "Heavy market traffic" }],
        currentCoordinates: {},
        vehicle: { vehicleType: "mini_truck" },
      },
      mandi: { name: "Musallahpur Hat Mandi" },
      queueMetrics: gateStats,
    });
    assert.ok(overdueTripEta.missingFields.includes("live_gps_coordinates"));
    assert.ok(overdueTripEta.delayReasons.some((d) => d.includes("past its initial scheduled ETA")));
    assert.ok(overdueTripEta.delayReasons.some((d) => d.includes("Heavy market traffic")));
  });

  it("enforces auth, role scoping, and safe Gemini key fallback on /api/ai routes", async (t) => {
    const app = require("../app");
    const generateToken = require("../utils/generateToken");
    const { env } = require("../config/env");
    const { getAiStatusSnapshot } = require("../services/aiService");
    const { buildRoleOperationalContext } = require("../services/etaService");

    const status = getAiStatusSnapshot({ role: "transporter" });
    assert.equal(status.role, "transporter");
    assert.equal(Array.isArray(status.suggestedQuestions), true);
    assert.equal(status.suggestedQuestions.length > 0, true);
    assert.equal("geminiApiKey" in status, false);

    // Ownership check blocks farmer from reading another farmer's booking context
    const ownerId = new mongoose.Types.ObjectId();
    const otherFarmerId = new mongoose.Types.ObjectId();
    t.mock.method(Booking, "findById", () => ({
      populate: () => ({
        populate: () => ({
          populate: async () => ({
            _id: new mongoose.Types.ObjectId(),
            farmer: ownerId,
            vehicle: null,
          }),
        }),
      }),
    }));
    await assert.rejects(
      buildRoleOperationalContext({
        user: { _id: otherFarmerId, role: "farmer" },
        bookingId: new mongoose.Types.ObjectId().toString(),
      }),
      (err) => err.statusCode === 403,
    );

    const prevKey = env.jwtSecret;
    env.jwtSecret = "test-ai-secret-key";
    const farmerId = new mongoose.Types.ObjectId();
    const farmerToken = generateToken({ _id: farmerId, role: "farmer" });
    t.mock.method(User, "findById", async () => ({
      _id: farmerId,
      role: "farmer",
      isActive: true,
    }));

    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    t.after(async () => {
      env.jwtSecret = prevKey;
      await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
    });
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const unauth = await fetch(`${baseUrl}/api/ai/status`);
    assert.equal(unauth.status, 401);

    const authStatus = await fetch(`${baseUrl}/api/ai/status`, {
      headers: { Authorization: `Bearer ${farmerToken}` },
    });
    assert.equal(authStatus.status, 200);
    const statusJson = await authStatus.json();
    assert.equal(statusJson.data.role, "farmer");

    const badChat = await fetch(`${baseUrl}/api/ai/chat`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${farmerToken}`,
      },
      body: JSON.stringify({ message: "   " }),
    });
    assert.equal(badChat.status, 400);

    const forbiddenDelay = await fetch(
      `${baseUrl}/api/ai/trips/${new mongoose.Types.ObjectId().toString()}/report-delay`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${farmerToken}`,
        },
        body: JSON.stringify({ reason: "Road blocked", delayMinutes: 25 }),
      },
    );
    assert.equal(forbiddenDelay.status, 403);
  });
});
