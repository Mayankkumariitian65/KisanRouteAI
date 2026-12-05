const Booking = require("../models/Booking");
const DeliverySlot = require("../models/DeliverySlot");
const Mandi = require("../models/Mandi");
const Vehicle = require("../models/Vehicle");
const ApiError = require("../utils/ApiError");
const { estimateDistanceKm, calculateEtaEstimate } = require("./etaService");
const { createNotification } = require("./notificationService");

const VALID_TRANSITIONS = {
  pending: ["confirmed", "assigned", "cancelled"],
  confirmed: ["assigned", "in_transit", "cancelled"],
  assigned: ["in_transit", "cancelled"],
  in_transit: ["arrived", "completed"],
  arrived: ["completed"],
  completed: [],
  cancelled: [],
};

async function createBooking(farmerId, payload, io = null) {
  const mandi = await Mandi.findById(payload.mandiId);
  if (!mandi || !mandi.isActive) {
    throw new ApiError(404, "Selected mandi not found or inactive");
  }

  let vehicle = null;
  if (payload.vehicleId) {
    vehicle = await Vehicle.findById(payload.vehicleId);
    if (!vehicle) {
      throw new ApiError(404, "Selected vehicle not found");
    }
    if (vehicle.status !== "available") {
      throw new ApiError(400, "Selected vehicle is currently unavailable");
    }
    if (vehicle.capacityKg < Number(payload.quantityKg)) {
      throw new ApiError(
        400,
        `Vehicle capacity (${vehicle.capacityKg} kg) is less than load (${payload.quantityKg} kg)`,
      );
    }
  }

  let slot = null;
  if (payload.slotId) {
    // Atomic capacity guard so concurrent bookings never overbook a slot
    slot = await DeliverySlot.findOneAndUpdate(
      {
        _id: payload.slotId,
        mandi: mandi._id,
        status: "open",
        $expr: {
          $and: [
            { $lt: ["$bookedCount", "$maxCapacityBookings"] },
            {
              $lte: [
                { $add: ["$bookedWeightKg", Number(payload.quantityKg)] },
                "$maxWeightKg",
              ],
            },
          ],
        },
      },
      {
        $inc: {
          bookedCount: 1,
          bookedWeightKg: Number(payload.quantityKg),
        },
      },
      { new: true },
    );

    if (!slot) {
      throw new ApiError(400, "Selected delivery slot is full, closed, or invalid for this mandi");
    }

    if (
      slot.bookedCount >= slot.maxCapacityBookings ||
      slot.bookedWeightKg >= slot.maxWeightKg
    ) {
      slot.status = "full";
      await slot.save();
    }
  }

  const distanceKm = estimateDistanceKm({
    originCoords: payload.pickupCoordinates,
    originDistrict: payload.pickupDistrict,
    destinationCoords: mandi.coordinates,
    destinationDistrict: mandi.district,
  });

  const ratePerKm = vehicle ? vehicle.ratePerKm : 22;
  const baseHandling = Math.round(Number(payload.quantityKg) * 0.25);
  const estimatedFare = Math.round(distanceKm * ratePerKm + baseHandling);

  const initialStatus = vehicle ? "confirmed" : "pending";

  const booking = await Booking.create({
    farmer: farmerId,
    mandi: mandi._id,
    vehicle: vehicle ? vehicle._id : null,
    slot: slot ? slot._id : null,
    bookingType: payload.bookingType || "individual",
    cropType: payload.cropType,
    quantityKg: Number(payload.quantityKg),
    pickupAddress: payload.pickupAddress,
    pickupDistrict: payload.pickupDistrict,
    pickupCoordinates: payload.pickupCoordinates || undefined,
    scheduledDate: payload.scheduledDate,
    distanceKm,
    estimatedFare,
    status: initialStatus,
    notes: payload.notes || "",
  });

  if (vehicle) {
    vehicle.status = "booked";
    await vehicle.save();

    await createNotification(
      {
        userId: vehicle.transporter,
        title: "New Transport Booking Request",
        message: `Booking ${booking.bookingCode} (${booking.cropType}, ${booking.quantityKg} kg) from ${booking.pickupDistrict} to ${mandi.name}.`,
        type: "booking",
        relatedModel: "Booking",
        relatedId: booking._id,
      },
      io,
    );
  }

  await createNotification(
    {
      userId: farmerId,
      title: "Transport Booking Created",
      message: `Your booking ${booking.bookingCode} to ${mandi.name} on ${booking.scheduledDate} has been recorded (${booking.status}).`,
      type: "booking",
      relatedModel: "Booking",
      relatedId: booking._id,
    },
    io,
  );

  const populated = await Booking.findById(booking._id)
    .populate("farmer", "name phone district")
    .populate("mandi", "name code district coordinates")
    .populate("vehicle", "registrationNumber vehicleType capacityKg ratePerKm status")
    .populate("slot", "date startTime endTime label status");

  const etaEstimate = calculateEtaEstimate({
    distanceKm,
    vehicleType: vehicle?.vehicleType || "mini_truck",
  });

  return { booking: populated, etaEstimate };
}

async function listBookingsForUser(user, query = {}) {
  const { status, page = 1, limit = 20 } = query;
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));

  const filter = {};
  if (status) {
    filter.status = status;
  }

  if (user.role === "farmer") {
    filter.farmer = user._id;
  } else if (user.role === "transporter") {
    const ownedVehicleIds = await Vehicle.find({ transporter: user._id }).distinct("_id");
    filter.vehicle = { $in: ownedVehicleIds };
  }

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate("farmer", "name phone district")
      .populate("mandi", "name code district")
      .populate("vehicle", "registrationNumber vehicleType capacityKg ratePerKm status")
      .populate("slot", "date startTime endTime label")
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit),
    Booking.countDocuments(filter),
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

async function updateBookingStatus(bookingId, actor, nextStatus, io = null) {
  const booking = await Booking.findById(bookingId)
    .populate("vehicle")
    .populate("mandi", "name");

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const isFarmerOwner = booking.farmer.toString() === actor._id.toString();
  const isTransporterOwner =
    booking.vehicle &&
    booking.vehicle.transporter.toString() === actor._id.toString();

  if (actor.role === "farmer") {
    if (!isFarmerOwner) {
      throw new ApiError(403, "You can only manage your own bookings");
    }
    if (nextStatus !== "cancelled") {
      throw new ApiError(403, "Farmers can only cancel their own bookings");
    }
  } else if (actor.role === "transporter" && !isTransporterOwner) {
    throw new ApiError(403, "This booking is not assigned to your vehicle");
  } else if (!["farmer", "transporter", "admin"].includes(actor.role)) {
    throw new ApiError(403, "Not authorized to update booking status");
  }

  const allowedNext = VALID_TRANSITIONS[booking.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Cannot transition booking from '${booking.status}' to '${nextStatus}'`,
    );
  }

  booking.status = nextStatus;
  await booking.save();

  if (nextStatus === "cancelled") {
    if (booking.slot) {
      const slot = await DeliverySlot.findById(booking.slot);
      if (slot && slot.bookedCount > 0) {
        slot.bookedCount = Math.max(0, slot.bookedCount - 1);
        slot.bookedWeightKg = Math.max(0, slot.bookedWeightKg - booking.quantityKg);
        if (slot.status === "full" && slot.bookedCount < slot.maxCapacityBookings) {
          slot.status = "open";
        }
        await slot.save();
      }
    }
    if (booking.vehicle && booking.vehicle.status === "booked") {
      booking.vehicle.status = "available";
      await booking.vehicle.save();
    }
  } else if (nextStatus === "completed" && booking.vehicle) {
    booking.vehicle.status = "available";
    await booking.vehicle.save();
  }

  await createNotification(
    {
      userId: booking.farmer,
      title: `Booking ${booking.bookingCode} Updated`,
      message: `Your booking status is now '${nextStatus}'.`,
      type: "booking",
      relatedModel: "Booking",
      relatedId: booking._id,
    },
    io,
  );

  return Booking.findById(booking._id)
    .populate("farmer", "name phone district")
    .populate("mandi", "name code district")
    .populate("vehicle", "registrationNumber vehicleType capacityKg status")
    .populate("slot", "date startTime endTime label");
}

module.exports = {
  createBooking,
  listBookingsForUser,
  updateBookingStatus,
};
