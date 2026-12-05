const Vehicle = require("../models/Vehicle");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const vehicleService = require("../services/vehicleService");

const getVehicles = asyncHandler(async (req, res) => {
  const result = await vehicleService.listVehicles(req.query);
  res.json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

const getMyVehicles = asyncHandler(async (req, res) => {
  const result = await vehicleService.listVehicles({
    ...req.query,
    transporterId: req.user._id,
  });
  res.json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

const getVehicleById = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id)
    .populate("transporter", "name phone district")
    .populate("driver", "name phone licenseNumber");

  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  res.json({
    success: true,
    data: vehicle,
  });
});

const createVehicle = asyncHandler(async (req, res) => {
  const transporterId =
    req.user.role === "admin" && req.body.transporterId
      ? req.body.transporterId
      : req.user._id;

  const vehicle = await vehicleService.createVehicle(transporterId, req.body);

  res.status(201).json({
    success: true,
    message: "Vehicle registered",
    data: vehicle,
  });
});

const updateVehicle = asyncHandler(async (req, res) => {
  const vehicle = await vehicleService.updateVehicle(
    req.params.id,
    req.user,
    req.body,
  );

  res.json({
    success: true,
    message: "Vehicle updated",
    data: vehicle,
  });
});

const deleteVehicle = asyncHandler(async (req, res) => {
  const vehicle = await Vehicle.findById(req.params.id);
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  const isOwner = vehicle.transporter.toString() === req.user._id.toString();
  if (req.user.role !== "admin" && !isOwner) {
    throw new ApiError(403, "You can only remove your own vehicles");
  }

  vehicle.status = "inactive";
  await vehicle.save();

  res.json({
    success: true,
    message: "Vehicle deactivated",
    data: vehicle,
  });
});

module.exports = {
  getVehicles,
  getMyVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};
