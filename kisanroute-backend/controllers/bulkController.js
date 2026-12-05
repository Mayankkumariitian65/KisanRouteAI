const BulkGroup = require("../models/BulkGroup");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const bulkMatchingService = require("../services/bulkMatchingService");

const listBulkGroups = asyncHandler(async (req, res) => {
  const result = await bulkMatchingService.listBulkGroups(req.query);
  res.json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

const getBulkGroupById = asyncHandler(async (req, res) => {
  const group = await BulkGroup.findById(req.params.id)
    .populate("creator", "name phone district")
    .populate("mandi", "name code district")
    .populate("vehicle", "registrationNumber vehicleType capacityKg ratePerKm")
    .populate("members.farmer", "name phone district");

  if (!group) {
    throw new ApiError(404, "Bulk group not found");
  }

  res.json({
    success: true,
    data: group,
  });
});

const createBulkGroup = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const group = await bulkMatchingService.createBulkGroup(req.user, req.body, io);

  res.status(201).json({
    success: true,
    message: "Bulk transport group created",
    data: group,
  });
});

const joinBulkGroup = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const group = await bulkMatchingService.joinBulkGroup(
    req.params.id,
    req.user,
    req.body,
    io,
  );

  res.json({
    success: true,
    message: "Joined bulk transport group",
    data: group,
  });
});

const matchVehicle = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const group = await bulkMatchingService.matchVehicleToBulkGroup(
    req.params.id,
    req.user,
    req.body.vehicleId,
    io,
  );

  res.json({
    success: true,
    message: "Vehicle matched to bulk group",
    data: group,
  });
});

module.exports = {
  listBulkGroups,
  getBulkGroupById,
  createBulkGroup,
  joinBulkGroup,
  matchVehicle,
};
