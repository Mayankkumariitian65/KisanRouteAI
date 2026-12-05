const BulkGroup = require("../models/BulkGroup");
const Mandi = require("../models/Mandi");
const Vehicle = require("../models/Vehicle");
const ApiError = require("../utils/ApiError");
const escapeRegex = require("../utils/escapeRegex");
const { createNotification } = require("./notificationService");

async function listBulkGroups(query = {}) {
  const { mandiId, pickupDistrict, status, page = 1, limit = 20 } = query;
  const filter = {};
  if (mandiId) filter.mandi = mandiId;
  if (pickupDistrict) {
    filter.pickupDistrict = new RegExp(
      `^${escapeRegex(pickupDistrict.trim())}$`,
      "i",
    );
  }
  if (status) filter.status = status;

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

  const [items, total] = await Promise.all([
    BulkGroup.find(filter)
      .populate("creator", "name district")
      .populate("mandi", "name code district")
      .populate("vehicle", "registrationNumber vehicleType capacityKg ratePerKm")
      .populate("members.farmer", "name")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    BulkGroup.countDocuments(filter),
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

async function createBulkGroup(farmer, payload, io = null) {
  const mandi = await Mandi.findById(payload.mandiId);
  if (!mandi || !mandi.isActive) {
    throw new ApiError(404, "Mandi not found or inactive");
  }

  const initialWeight = Number(payload.quantityKg) || 0;
  const targetCapacityKg = Math.max(500, Number(payload.targetCapacityKg) || 3000);

  const members =
    initialWeight > 0
      ? [
          {
            farmer: farmer._id,
            weightKg: initialWeight,
            pickupVillage: payload.pickupCluster || farmer.village || farmer.district,
          },
        ]
      : [];

  const group = await BulkGroup.create({
    creator: farmer._id,
    mandi: mandi._id,
    pickupDistrict: payload.pickupDistrict || farmer.district || "Patna",
    pickupCluster: payload.pickupCluster || farmer.village || "",
    cropType: payload.cropType,
    targetDate: payload.targetDate,
    targetCapacityKg,
    currentWeightKg: initialWeight,
    discountPercent: 20,
    members,
    status: "forming",
  });

  await createNotification(
    {
      userId: farmer._id,
      title: "Bulk Transport Group Created",
      message: `Bulk group for ${group.cropType} to ${mandi.name} on ${group.targetDate} is now open for co-farmers.`,
      type: "bulk",
      relatedModel: "BulkGroup",
      relatedId: group._id,
    },
    io,
  );

  return BulkGroup.findById(group._id)
    .populate("creator", "name district")
    .populate("mandi", "name code district")
    .populate("members.farmer", "name");
}

async function joinBulkGroup(groupId, farmer, payload, io = null) {
  const group = await BulkGroup.findById(groupId).populate("mandi", "name");
  if (!group) {
    throw new ApiError(404, "Bulk group not found");
  }

  if (group.status !== "forming") {
    throw new ApiError(400, `Cannot join bulk group with status '${group.status}'`);
  }

  if (
    group.members.some(
      (member) => member.farmer.toString() === farmer._id.toString(),
    )
  ) {
    throw new ApiError(409, "You have already joined this bulk group");
  }

  const weightKg = Number(payload.quantityKg);
  if (!weightKg || weightKg < 10) {
    throw new ApiError(400, "Quantity must be at least 10 kg");
  }

  if (group.currentWeightKg + weightKg > group.targetCapacityKg * 1.1) {
    throw new ApiError(400, "Joining load exceeds group capacity limit");
  }

  group.members.push({
    farmer: farmer._id,
    weightKg,
    pickupVillage: payload.pickupVillage || farmer.village || farmer.district,
  });
  group.currentWeightKg += weightKg;

  if (group.currentWeightKg >= group.targetCapacityKg * 0.75) {
    const candidateVehicle = await Vehicle.findOneAndUpdate(
      {
        status: "available",
        capacityKg: { $gte: group.currentWeightKg },
        baseDistrict: new RegExp(
          `^${escapeRegex(group.pickupDistrict)}$`,
          "i",
        ),
      },
      { $set: { status: "booked" } },
      { new: true },
    ).sort({ capacityKg: 1 });

    if (candidateVehicle) {
      group.vehicle = candidateVehicle._id;
      group.status = "matched";
    }
  }

  await group.save();

  await createNotification(
    {
      userId: group.creator,
      title: "Co-Farmer Joined Bulk Group",
      message: `${farmer.name} added ${weightKg} kg to your ${group.cropType} bulk group (${group.currentWeightKg}/${group.targetCapacityKg} kg).`,
      type: "bulk",
      relatedModel: "BulkGroup",
      relatedId: group._id,
    },
    io,
  );

  return BulkGroup.findById(group._id)
    .populate("creator", "name district")
    .populate("mandi", "name code district")
    .populate("vehicle", "registrationNumber vehicleType capacityKg ratePerKm")
    .populate("members.farmer", "name");
}

async function matchVehicleToBulkGroup(groupId, actor, vehicleId, io = null) {
  const group = await BulkGroup.findById(groupId).populate("mandi", "name");
  if (!group) {
    throw new ApiError(404, "Bulk group not found");
  }
  if (group.status !== "forming") {
    throw new ApiError(400, `Cannot match a bulk group with status '${group.status}'`);
  }

  const vehicle = await Vehicle.findById(vehicleId);
  if (!vehicle || vehicle.status !== "available") {
    throw new ApiError(404, "Available vehicle not found");
  }

  if (
    actor.role === "transporter" &&
    vehicle.transporter.toString() !== actor._id.toString()
  ) {
    throw new ApiError(403, "You can only assign your own vehicles");
  }

  if (vehicle.capacityKg < group.currentWeightKg) {
    throw new ApiError(400, "Vehicle capacity is smaller than current bulk weight");
  }

  const reservedVehicle = await Vehicle.findOneAndUpdate(
    {
      _id: vehicle._id,
      status: "available",
      capacityKg: { $gte: group.currentWeightKg },
    },
    { $set: { status: "booked" } },
    { new: true },
  );
  if (!reservedVehicle) {
    throw new ApiError(409, "Vehicle is no longer available for this bulk group");
  }

  group.vehicle = reservedVehicle._id;
  group.status = "matched";

  await group.save();

  const uniqueFarmerIds = [
    ...new Set(group.members.map((m) => m.farmer.toString())),
  ];

  await Promise.all(
    uniqueFarmerIds.map((farmerId) =>
      createNotification(
        {
          userId: farmerId,
          title: "Bulk Group Vehicle Matched",
          message: `Vehicle ${reservedVehicle.registrationNumber} has been matched to your bulk transport to ${group.mandi?.name || "mandi"}.`,
          type: "bulk",
          relatedModel: "BulkGroup",
          relatedId: group._id,
        },
        io,
      ),
    ),
  );

  return BulkGroup.findById(group._id)
    .populate("creator", "name district")
    .populate("mandi", "name code district")
    .populate("vehicle", "registrationNumber vehicleType capacityKg ratePerKm")
    .populate("members.farmer", "name");
}

module.exports = {
  listBulkGroups,
  createBulkGroup,
  joinBulkGroup,
  matchVehicleToBulkGroup,
};
