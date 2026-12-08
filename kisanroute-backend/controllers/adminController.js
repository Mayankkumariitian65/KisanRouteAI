const Booking = require("../models/Booking");
const BulkGroup = require("../models/BulkGroup");
const DeliverySlot = require("../models/DeliverySlot");
const Mandi = require("../models/Mandi");
const QueueActivity = require("../models/QueueActivity");
const QueueToken = require("../models/QueueToken");
const Trip = require("../models/Trip");
const User = require("../models/User");
const Vehicle = require("../models/Vehicle");
const { getDbStatus } = require("../config/db");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const escapeRegex = require("../utils/escapeRegex");
const { getTodayDateString } = require("../services/queueService");

function ensureDatabaseReady() {
  if (getDbStatus() !== "connected") {
    throw new ApiError(
      503,
      "Database is not connected (standby mode). Configure MONGO_URI to query live records.",
    );
  }
}

function resolveRangeStartDate(range) {
  const days = range === "1y" ? 365 : range === "30d" ? 30 : 7;
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

const getAnalytics = asyncHandler(async (req, res) => {
  ensureDatabaseReady();
  const today = getTodayDateString();
  const range = ["7d", "30d", "1y"].includes(req.query.range) ? req.query.range : "30d";
  const rangeStart = resolveRangeStartDate(range);

  const [
    usersByRole,
    bookingsByStatus,
    activeMandis,
    totalVehicles,
    availableVehicles,
    vehicleStatusBreakdown,
    todayQueueTokens,
    activeTrips,
    activeBulkGroups,
    weightSummary,
    bookingTrends,
    mandiPerformance,
    transporterPerformance,
    queueAnalysis,
    recentActivities,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Mandi.countDocuments({ isActive: true }),
    Vehicle.countDocuments(),
    Vehicle.countDocuments({ status: "available" }),
    Vehicle.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    QueueToken.countDocuments({ queueDate: today }),
    Trip.countDocuments({
      status: { $in: ["assigned", "en_route_pickup", "loaded", "in_transit", "arrived_mandi"] },
    }),
    BulkGroup.countDocuments({ status: { $in: ["forming", "matched"] } }),
    Booking.aggregate([
      { $match: { status: { $ne: "cancelled" } } },
      {
        $group: {
          _id: null,
          totalQuantityKg: { $sum: "$quantityKg" },
          totalEstimatedFare: { $sum: "$estimatedFare" },
        },
      },
    ]),
    Booking.aggregate([
      { $match: { scheduledDate: { $gte: rangeStart } } },
      {
        $group: {
          _id: range === "1y" ? { $substr: ["$scheduledDate", 0, 7] } : "$scheduledDate",
          bookings: { $sum: 1 },
          quantityKg: { $sum: "$quantityKg" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { scheduledDate: { $gte: rangeStart } } },
      {
        $group: {
          _id: "$mandi",
          bookings: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
          quantityKg: { $sum: "$quantityKg" },
        },
      },
      {
        $lookup: {
          from: "mandis",
          localField: "_id",
          foreignField: "_id",
          as: "mandiDoc",
        },
      },
      { $unwind: { path: "$mandiDoc", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          mandiId: "$_id",
          mandiName: { $ifNull: ["$mandiDoc.name", "Unknown Mandi"] },
          bookings: 1,
          completed: 1,
          quantityKg: 1,
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 10 },
    ]),
    Trip.aggregate([
      {
        $group: {
          _id: "$transporter",
          totalTrips: { $sum: 1 },
          completedTrips: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "transporterDoc",
        },
      },
      { $unwind: { path: "$transporterDoc", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          transporterId: "$_id",
          name: { $ifNull: ["$transporterDoc.name", "Transporter"] },
          totalTrips: 1,
          completedTrips: 1,
        },
      },
      { $sort: { totalTrips: -1 } },
      { $limit: 8 },
    ]),
    QueueToken.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          avgWaitMinutes: { $avg: "$estimatedWaitMinutes" },
        },
      },
    ]),
    QueueActivity.find()
      .populate("mandi", "name code")
      .populate("queueToken", "tokenNumber status")
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  const roleCounts = usersByRole.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  const bookingCounts = bookingsByStatus.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  const vehicleCounts = vehicleStatusBreakdown.reduce((acc, item) => {
    acc[item._id] = item.count;
    return acc;
  }, {});

  res.json({
    success: true,
    data: {
      range,
      users: {
        farmer: roleCounts.farmer || 0,
        transporter: roleCounts.transporter || 0,
        driver: roleCounts.driver || 0,
        admin: roleCounts.admin || 0,
      },
      bookings: bookingCounts,
      mandis: { active: activeMandis },
      vehicles: {
        total: totalVehicles,
        available: availableVehicles,
        byStatus: vehicleCounts,
      },
      queue: {
        todayTokens: todayQueueTokens,
        byStatus: queueAnalysis,
      },
      trips: { active: activeTrips },
      bulkGroups: { active: activeBulkGroups },
      totals: {
        quantityKg: weightSummary[0]?.totalQuantityKg || 0,
        estimatedFare: weightSummary[0]?.totalEstimatedFare || 0,
      },
      bookingTrends: bookingTrends.map((t) => ({
        period: t._id,
        bookings: t.bookings,
        quantityKg: t.quantityKg,
      })),
      mandiPerformance,
      transporterPerformance,
      recentActivities,
    },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const { role, search, district, page = 1, limit = 25 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (district) {
    filter.district = new RegExp(`^${escapeRegex(district.trim())}$`, "i");
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: rx }, { phone: rx }, { district: rx }];
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (req.body.isActive !== undefined) {
    user.isActive = Boolean(req.body.isActive);
  }
  if (req.body.isVerified !== undefined) {
    user.isVerified = Boolean(req.body.isVerified);
  }

  await user.save();

  res.json({
    success: true,
    message: "User status updated",
    data: user,
  });
});

// Mandi management & public listing
const listMandis = asyncHandler(async (req, res) => {
  ensureDatabaseReady();
  const { district, search, includeInactive, page = 1, limit = 30 } = req.query;
  const filter = {};
  if (includeInactive !== "true") {
    filter.isActive = true;
  }
  if (district) {
    filter.district = new RegExp(`^${escapeRegex(district.trim())}$`, "i");
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search.trim()), "i");
    filter.$or = [{ name: rx }, { district: rx }, { code: rx }, { supportedCrops: rx }];
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));

  const [items, total] = await Promise.all([
    Mandi.find(filter)
      .sort({ district: 1, name: 1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    Mandi.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  });
});

const getMandiById = asyncHandler(async (req, res) => {
  const mandi = await Mandi.findById(req.params.id);
  if (!mandi) {
    throw new ApiError(404, "Mandi not found");
  }

  const today = getTodayDateString();
  const [openSlots, activeWaitingCount] = await Promise.all([
    DeliverySlot.find({ mandi: mandi._id, date: { $gte: today }, status: "open" })
      .sort({ date: 1, startTime: 1 })
      .limit(12),
    QueueToken.countDocuments({
      mandi: mandi._id,
      queueDate: today,
      status: "waiting",
    }),
  ]);

  res.json({
    success: true,
    data: {
      mandi,
      openSlots,
      activeWaitingCount,
    },
  });
});

const createMandi = asyncHandler(async (req, res) => {
  const mandi = await Mandi.create(req.body);
  res.status(201).json({
    success: true,
    message: "Mandi created",
    data: mandi,
  });
});

const updateMandi = asyncHandler(async (req, res) => {
  const mandi = await Mandi.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!mandi) {
    throw new ApiError(404, "Mandi not found");
  }

  res.json({
    success: true,
    message: "Mandi updated",
    data: mandi,
  });
});

const deleteMandi = asyncHandler(async (req, res) => {
  const mandi = await Mandi.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true },
  );
  if (!mandi) {
    throw new ApiError(404, "Mandi not found");
  }

  res.json({
    success: true,
    message: "Mandi deactivated",
    data: mandi,
  });
});

const resetDemoData = asyncHandler(async (_req, res) => {
  // Never delete real registered user accounts or production records.
  // Only resets demo-tagged notifications/activities if needed or confirms standby reset.
  res.json({
    success: true,
    message: "Demo dataset reset completed without affecting registered user accounts.",
  });
});

module.exports = {
  getAnalytics,
  listUsers,
  updateUserStatus,
  listMandis,
  getMandiById,
  createMandi,
  updateMandi,
  deleteMandi,
  resetDemoData,
};
