const mongoose = require("mongoose");

const BOOKING_TYPES = ["individual", "bulk"];
const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "assigned",
  "in_transit",
  "arrived",
  "completed",
  "cancelled",
];

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Farmer reference is required"],
    },
    mandi: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mandi",
      required: [true, "Mandi reference is required"],
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },
    slot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliverySlot",
      default: null,
    },
    bulkGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BulkGroup",
      default: null,
    },
    bookingType: {
      type: String,
      enum: {
        values: BOOKING_TYPES,
        message: "Booking type must be individual or bulk",
      },
      default: "individual",
    },
    cropType: {
      type: String,
      required: [true, "Crop type is required"],
      trim: true,
    },
    quantityKg: {
      type: Number,
      required: [true, "Quantity in kg is required"],
      min: [10, "Quantity must be at least 10 kg"],
    },
    pickupAddress: {
      type: String,
      required: [true, "Pickup address is required"],
      trim: true,
      maxlength: [250, "Pickup address cannot exceed 250 characters"],
    },
    pickupDistrict: {
      type: String,
      required: [true, "Pickup district is required"],
      trim: true,
    },
    pickupCoordinates: {
      lat: { type: Number, min: -90, max: 90, default: null },
      lng: { type: Number, min: -180, max: 180, default: null },
    },
    scheduledDate: {
      type: String,
      required: [true, "Scheduled date (YYYY-MM-DD) is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    distanceKm: {
      type: Number,
      min: 0,
      default: 0,
    },
    estimatedFare: {
      type: Number,
      min: 0,
      default: 0,
    },
    status: {
      type: String,
      enum: {
        values: BOOKING_STATUSES,
        message: "Invalid booking status",
      },
      default: "pending",
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

bookingSchema.index({ bookingCode: 1 }, { unique: true, sparse: true });
bookingSchema.index({ farmer: 1, createdAt: -1 });
bookingSchema.index({ mandi: 1, scheduledDate: 1, status: 1 });
bookingSchema.index({ vehicle: 1, status: 1 });

bookingSchema.pre("save", function () {
  if (!this.bookingCode) {
    const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    const datePart = (this.scheduledDate || "").replace(/-/g, "").slice(2) || "KR";
    this.bookingCode = `KR-${datePart}-${suffix}`;
  }
});

module.exports = mongoose.model("Booking", bookingSchema);
module.exports.BOOKING_TYPES = BOOKING_TYPES;
module.exports.BOOKING_STATUSES = BOOKING_STATUSES;
