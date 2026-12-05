const Vehicle = require("../models/Vehicle");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const escapeRegex = require("../utils/escapeRegex");

async function listVehicles(query = {}) {
  const {
    district,
    status,
    vehicleType,
    minCapacityKg,
    transporterId,
    page = 1,
    limit = 20,
  } = query;

  const filter = {};
  if (district) {
    filter.baseDistrict = new RegExp(`^${escapeRegex(district.trim())}$`, "i");
  }
  if (status) {
    filter.status = status;
  }
  if (vehicleType) {
    filter.vehicleType = vehicleType;
  }
  if (minCapacityKg) {
    filter.capacityKg = { $gte: Number(minCapacityKg) };
  }
  if (transporterId) {
    filter.transporter = transporterId;
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

  const [items, total] = await Promise.all([
    Vehicle.find(filter)
      .populate("transporter", "name district")
      .populate("driver", "name licenseNumber")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    Vehicle.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      pages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

async function createVehicle(transporterId, payload) {
  let driverId = payload.driverId || null;
  if (driverId) {
    const driverUser = await User.findOne({ _id: driverId, role: "driver" });
    if (!driverUser) {
      throw new ApiError(404, "Assigned driver user not found");
    }
  }

  const vehicle = await Vehicle.create({
    transporter: transporterId,
    driver: driverId,
    registrationNumber: payload.registrationNumber,
    vehicleType: payload.vehicleType,
    modelName: payload.modelName || "",
    capacityKg: payload.capacityKg,
    ratePerKm: payload.ratePerKm,
    baseDistrict: payload.baseDistrict,
    status: payload.status || "available",
  });

  return vehicle.populate([
    { path: "transporter", select: "name phone district" },
    { path: "driver", select: "name phone licenseNumber" },
  ]);
}

async function updateVehicle(vehicleId, actor, updates) {
  const vehicle = await Vehicle.findById(vehicleId);
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  const isOwner = vehicle.transporter.toString() === actor._id.toString();
  if (actor.role !== "admin" && !isOwner) {
    throw new ApiError(403, "You can only update your own vehicles");
  }

  if (updates.driverId !== undefined) {
    if (updates.driverId) {
      const driverUser = await User.findOne({
        _id: updates.driverId,
        role: "driver",
      });
      if (!driverUser) {
        throw new ApiError(404, "Driver not found");
      }
      vehicle.driver = driverUser._id;
    } else {
      vehicle.driver = null;
    }
  }

  const allowedFields = [
    "vehicleType",
    "modelName",
    "capacityKg",
    "ratePerKm",
    "baseDistrict",
    "status",
    "currentLocation",
  ];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      vehicle[field] = updates[field];
    }
  }

  if (actor.role === "admin" && updates.isVerified !== undefined) {
    vehicle.isVerified = Boolean(updates.isVerified);
  }

  await vehicle.save();
  return vehicle.populate([
    { path: "transporter", select: "name phone district" },
    { path: "driver", select: "name phone licenseNumber" },
  ]);
}

module.exports = {
  listVehicles,
  createVehicle,
  updateVehicle,
};
