const QueueActivity = require("../models/QueueActivity");
const QueueToken = require("../models/QueueToken");
const { getDbStatus } = require("../config/db");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const queueService = require("../services/queueService");

const getMandiQueue = asyncHandler(async (req, res) => {
  if (getDbStatus() !== "connected") {
    throw new ApiError(503, "Database is not connected (standby mode).");
  }
  const board = await queueService.getMandiQueueBoard(
    req.params.mandiId,
    req.query.date || queueService.getTodayDateString(),
  );

  res.json({
    success: true,
    data: board,
  });
});

const getMyQueueTokens = asyncHandler(async (req, res) => {
  const tokens = await QueueToken.find({ farmer: req.user._id })
    .populate("mandi", "name code district")
    .populate("slot", "date startTime endTime label")
    .populate("vehicle", "registrationNumber vehicleType")
    .sort({ createdAt: -1 })
    .limit(25);

  res.json({
    success: true,
    data: tokens,
  });
});

const issueToken = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const farmerId =
    req.user.role === "admin" && req.body.farmerId
      ? req.body.farmerId
      : req.user._id;

  const token = await queueService.issueQueueToken(farmerId, req.body, io);

  res.status(201).json({
    success: true,
    message: "Queue token issued",
    data: token,
  });
});

const updateTokenStatus = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const token = await queueService.updateQueueTokenStatus(
    req.params.id,
    req.user,
    req.body.status,
    req.body.gateNumber,
    io,
  );

  res.json({
    success: true,
    message: "Queue token updated",
    data: token,
  });
});

const getQueueActivities = asyncHandler(async (req, res) => {
  const activities = await QueueActivity.find({ mandi: req.params.mandiId })
    .populate("queueToken", "tokenNumber status")
    .populate("actor", "name role")
    .sort({ createdAt: -1 })
    .limit(30);

  res.json({
    success: true,
    data: activities,
  });
});

module.exports = {
  getMandiQueue,
  getMyQueueTokens,
  issueToken,
  updateTokenStatus,
  getQueueActivities,
};
