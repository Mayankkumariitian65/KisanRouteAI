const Booking = require("../models/Booking");
const Trip = require("../models/Trip");
const User = require("../models/User");
const Vehicle = require("../models/Vehicle");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { calculateEtaEstimate } = require("../services/etaService");
const { createNotification } = require("../services/notificationService");
const { emitTripUpdate } = require("../sockets/queueSocket");

const listTrips = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  if (req.user.role === "driver") {
    filter.driver = req.user._id;
  } else if (req.user.role === "transporter") {
    filter.transporter = req.user._id;
  } else if (req.user.role === "farmer") {
    const myBookingIds = await Booking.find({ farmer: req.user._id }).distinct("_id");
    filter.booking = { $in: myBookingIds };
  }

  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

  const [items, total] = await Promise.all([
    Trip.find(filter)
      .populate("booking", "bookingCode cropType quantityKg farmer status scheduledDate")
      .populate("vehicle", "registrationNumber vehicleType capacityKg currentLocation")
      .populate("driver", "name phone licenseNumber")
      .populate("transporter", "name phone")
      .populate("mandi", "name code district coordinates")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    Trip.countDocuments(filter),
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

const getTripById = asyncHandler(async (req, res) => {
  const trip = await Trip.findById(req.params.id)
    .populate("booking", "bookingCode cropType quantityKg farmer pickupAddress pickupDistrict status")
    .populate("vehicle", "registrationNumber vehicleType capacityKg currentLocation")
    .populate("driver", "name phone licenseNumber")
    .populate("transporter", "name phone")
    .populate("mandi", "name code district address coordinates");

  if (!trip) {
    throw new ApiError(404, "Trip not found");
  }

  const isDriver = trip.driver._id.toString() === req.user._id.toString();
  const isTransporter = trip.transporter._id.toString() === req.user._id.toString();
  const isFarmer = trip.booking?.farmer?.toString() === req.user._id.toString();

  if (req.user.role !== "admin" && !isDriver && !isTransporter && !isFarmer) {
    throw new ApiError(403, "Not authorized to inspect this trip");
  }

  const etaEstimate = calculateEtaEstimate({
    distanceKm: trip.distanceKm,
    vehicleType: trip.vehicle?.vehicleType || "mini_truck",
  });

  res.json({
    success: true,
    data: trip,
    etaEstimate,
  });
});

const createTrip = asyncHandler(async (req, res) => {
  const { bookingId, vehicleId, driverId } = req.body;
  const io = req.app.get("io");

  const booking = await Booking.findById(bookingId).populate("mandi");
  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const vehicle = await Vehicle.findById(vehicleId || booking.vehicle);
  if (!vehicle) {
    throw new ApiError(404, "Vehicle not found");
  }

  if (
    req.user.role === "transporter" &&
    vehicle.transporter.toString() !== req.user._id.toString()
  ) {
    throw new ApiError(403, "You can only assign trips to your own vehicles");
  }

  const resolvedDriverId = driverId || vehicle.driver;
  if (!resolvedDriverId) {
    throw new ApiError(400, "A driver must be assigned to start a trip");
  }

  const driver = await User.findOne({ _id: resolvedDriverId, role: "driver" });
  if (!driver) {
    throw new ApiError(404, "Driver user not found");
  }

  const etaEstimate = calculateEtaEstimate({
    distanceKm: booking.distanceKm || 20,
    vehicleType: vehicle.vehicleType,
  });

  const trip = await Trip.create({
    booking: booking._id,
    bulkGroup: booking.bulkGroup || null,
    vehicle: vehicle._id,
    driver: driver._id,
    transporter: vehicle.transporter,
    mandi: booking.mandi._id,
    originAddress: `${booking.pickupAddress}, ${booking.pickupDistrict}`,
    destinationAddress: `${booking.mandi.name}, ${booking.mandi.district}`,
    distanceKm: etaEstimate.distanceKm,
    estimatedMinutes: etaEstimate.estimatedMinutes,
    etaTimestamp: etaEstimate.etaTimestamp,
    status: "assigned",
  });

  booking.vehicle = vehicle._id;
  booking.status = "assigned";
  vehicle.status = "booked";
  vehicle.driver = driver._id;

  await Promise.all([booking.save(), vehicle.save()]);

  await Promise.all([
    createNotification(
      {
        userId: driver._id,
        title: `New Trip Assigned (${trip.tripCode})`,
        message: `Pickup ${booking.cropType} (${booking.quantityKg} kg) from ${booking.pickupDistrict} to ${booking.mandi.name}.`,
        type: "trip",
        relatedModel: "Trip",
        relatedId: trip._id,
      },
      io,
    ),
    createNotification(
      {
        userId: booking.farmer,
        title: `Driver Assigned (${trip.tripCode})`,
        message: `Driver ${driver.name} (${vehicle.registrationNumber}) has been assigned to booking ${booking.bookingCode}.`,
        type: "trip",
        relatedModel: "Trip",
        relatedId: trip._id,
      },
      io,
    ),
  ]);

  const populated = await Trip.findById(trip._id)
    .populate("booking", "bookingCode cropType quantityKg farmer status")
    .populate("vehicle", "registrationNumber vehicleType capacityKg")
    .populate("driver", "name phone licenseNumber")
    .populate("mandi", "name code district");

  res.status(201).json({
    success: true,
    message: "Trip created and driver assigned",
    data: populated,
    etaEstimate,
  });
});

const updateTripStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const io = req.app.get("io");

  const trip = await Trip.findById(req.params.id).populate("booking").populate("vehicle");
  if (!trip) {
    throw new ApiError(404, "Trip not found");
  }

  const isDriver = trip.driver.toString() === req.user._id.toString();
  const isTransporter = trip.transporter.toString() === req.user._id.toString();

  if (req.user.role !== "admin" && !isDriver && !isTransporter) {
    throw new ApiError(403, "Not authorized to update this trip");
  }

  trip.status = status;
  trip.checkpoints.push({
    label: status.replace(/_/g, " ").toUpperCase(),
    status,
    timestamp: new Date(),
    note: note || "",
  });

  if (["en_route_pickup", "loaded", "in_transit"].includes(status) && !trip.startedAt) {
    trip.startedAt = new Date();
  }
  if (status === "completed") {
    trip.completedAt = new Date();
  }

  if (trip.booking) {
    if (status === "in_transit" || status === "loaded") {
      trip.booking.status = "in_transit";
    } else if (status === "arrived_mandi") {
      trip.booking.status = "arrived";
    } else if (status === "completed") {
      trip.booking.status = "completed";
    } else if (status === "cancelled") {
      trip.booking.status = "cancelled";
    }
    await trip.booking.save();
  }

  if (trip.vehicle) {
    if (["loaded", "in_transit"].includes(status)) {
      trip.vehicle.status = "in_transit";
    } else if (["completed", "cancelled"].includes(status)) {
      trip.vehicle.status = "available";
    }
    await trip.vehicle.save();
  }

  await trip.save();

  if (trip.booking?.farmer) {
    await createNotification(
      {
        userId: trip.booking.farmer,
        title: `Trip ${trip.tripCode} Update`,
        message: `Trip status updated to '${status.replace(/_/g, " ")}'.`,
        type: "trip",
        relatedModel: "Trip",
        relatedId: trip._id,
      },
      io,
    );
  }

  emitTripUpdate(io, trip._id, {
    tripId: trip._id,
    status: trip.status,
    checkpoints: trip.checkpoints,
  });

  const populated = await Trip.findById(trip._id)
    .populate("booking", "bookingCode cropType quantityKg farmer status")
    .populate("vehicle", "registrationNumber vehicleType capacityKg currentLocation")
    .populate("driver", "name phone licenseNumber")
    .populate("mandi", "name code district");

  res.json({
    success: true,
    message: "Trip status updated",
    data: populated,
  });
});

const updateTripLocation = asyncHandler(async (req, res) => {
  const { lat, lng, address } = req.body;
  const io = req.app.get("io");

  const trip = await Trip.findById(req.params.id).populate("vehicle");
  if (!trip) {
    throw new ApiError(404, "Trip not found");
  }

  const isDriver = trip.driver.toString() === req.user._id.toString();
  if (req.user.role !== "admin" && !isDriver) {
    throw new ApiError(403, "Only assigned driver can update trip coordinates");
  }

  const now = new Date();
  trip.currentCoordinates = {
    lat: Number(lat),
    lng: Number(lng),
    updatedAt: now,
  };
  await trip.save();

  if (trip.vehicle) {
    trip.vehicle.currentLocation = {
      lat: Number(lat),
      lng: Number(lng),
      address: address || trip.vehicle.currentLocation?.address || "",
      updatedAt: now,
    };
    await trip.vehicle.save();
  }

  emitTripUpdate(io, trip._id, {
    tripId: trip._id,
    currentCoordinates: trip.currentCoordinates,
  });

  res.json({
    success: true,
    message: "Trip location updated",
    data: trip.currentCoordinates,
  });
});

module.exports = {
  listTrips,
  getTripById,
  createTrip,
  updateTripStatus,
  updateTripLocation,
};
