const DeliverySlot = require("../models/DeliverySlot");
const Mandi = require("../models/Mandi");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const listSlots = asyncHandler(async (req, res) => {
  const { mandiId, date, status } = req.query;
  const filter = {};
  if (mandiId) filter.mandi = mandiId;
  if (date) filter.date = date;
  if (status) filter.status = status;

  const slots = await DeliverySlot.find(filter)
    .populate("mandi", "name code district")
    .sort({ date: 1, startTime: 1 })
    .limit(100);

  res.json({
    success: true,
    data: slots,
  });
});

const createSlot = asyncHandler(async (req, res) => {
  const { mandiId, date, startTime, endTime, label, maxCapacityBookings, maxWeightKg } =
    req.body;

  const mandi = await Mandi.findById(mandiId);
  if (!mandi) {
    throw new ApiError(404, "Mandi not found");
  }

  const slot = await DeliverySlot.create({
    mandi: mandi._id,
    date,
    startTime,
    endTime,
    label: label || `${startTime} - ${endTime}`,
    maxCapacityBookings: maxCapacityBookings || 15,
    maxWeightKg: maxWeightKg || 30000,
  });

  const populated = await slot.populate("mandi", "name code district");

  res.status(201).json({
    success: true,
    message: "Delivery slot created",
    data: populated,
  });
});

const updateSlot = asyncHandler(async (req, res) => {
  const slot = await DeliverySlot.findById(req.params.id);
  if (!slot) {
    throw new ApiError(404, "Delivery slot not found");
  }

  const allowed = ["startTime", "endTime", "label", "maxCapacityBookings", "maxWeightKg", "status"];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      slot[field] = req.body[field];
    }
  }

  await slot.save();
  const populated = await slot.populate("mandi", "name code district");

  res.json({
    success: true,
    message: "Delivery slot updated",
    data: populated,
  });
});

const deleteSlot = asyncHandler(async (req, res) => {
  const slot = await DeliverySlot.findById(req.params.id);
  if (!slot) {
    throw new ApiError(404, "Delivery slot not found");
  }

  if (slot.bookedCount > 0) {
    slot.status = "closed";
    await slot.save();
    return res.json({
      success: true,
      message: "Slot has existing bookings and was closed instead of deleted",
      data: slot,
    });
  }

  await slot.deleteOne();
  return res.json({
    success: true,
    message: "Delivery slot deleted",
  });
});

module.exports = {
  listSlots,
  createSlot,
  updateSlot,
  deleteSlot,
};
