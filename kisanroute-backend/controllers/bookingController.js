const Booking = require("../models/Booking");
const Mandi = require("../models/Mandi");
const QueueToken = require("../models/QueueToken");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const bookingService = require("../services/bookingService");
const { getTransportAdvice } = require("../services/aiService");
const { getTodayDateString } = require("../services/queueService");

const listBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.listBookingsForUser(req.user, req.query);
  res.json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate("farmer", "name phone district")
    .populate("mandi", "name code district coordinates")
    .populate("vehicle", "registrationNumber vehicleType capacityKg ratePerKm transporter status")
    .populate("slot", "date startTime endTime label status");

  if (!booking) {
    throw new ApiError(404, "Booking not found");
  }

  const isFarmerOwner = booking.farmer._id.toString() === req.user._id.toString();
  const isTransporterOwner =
    booking.vehicle &&
    booking.vehicle.transporter?.toString() === req.user._id.toString();

  if (req.user.role !== "admin" && !isFarmerOwner && !isTransporterOwner) {
    throw new ApiError(403, "Not authorized to view this booking");
  }

  res.json({
    success: true,
    data: booking,
  });
});

const createBooking = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const result = await bookingService.createBooking(req.user._id, req.body, io);

  res.status(201).json({
    success: true,
    message: "Transport booking created",
    data: result.booking,
    etaEstimate: result.etaEstimate,
  });
});

const updateBookingStatus = asyncHandler(async (req, res) => {
  const io = req.app.get("io");
  const booking = await bookingService.updateBookingStatus(
    req.params.id,
    req.user,
    req.body.status,
    io,
  );

  res.json({
    success: true,
    message: "Booking status updated",
    data: booking,
  });
});

const getBookingAiAdvice = asyncHandler(async (req, res) => {
  const { mandiId, cropType, quantityKg, district } = req.body;
  let mandiName = "Nearest Mandi";
  let waitingCount = 0;

  if (mandiId) {
    const mandi = await Mandi.findById(mandiId);
    if (mandi) {
      mandiName = mandi.name;
      waitingCount = await QueueToken.countDocuments({
        mandi: mandi._id,
        queueDate: getTodayDateString(),
        status: "waiting",
      });
    }
  }

  const advice = await getTransportAdvice({
    cropType: cropType || "Grain",
    quantityKg: Number(quantityKg) || 500,
    mandiName,
    district: district || req.user.district || "Patna",
    waitingCount,
  });

  res.json({
    success: true,
    data: advice,
  });
});

module.exports = {
  listBookings,
  getBookingById,
  createBooking,
  updateBookingStatus,
  getBookingAiAdvice,
};
