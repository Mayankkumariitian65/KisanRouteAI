const mongoose = require("mongoose");

const VEHICLE_TYPES = [
  "tractor_trolley",
  "pickup_van",
  "mini_truck",
  "truck",
  "tempo",
];

const VEHICLE_STATUSES = [
  "available",
  "booked",
  "in_transit",
  "maintenance",
  "inactive",
];

const vehicleSchema = new mongoose.Schema(
  {
    transporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Transporter reference is required"],
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    registrationNumber: {
      type: String,
      required: [true, "Registration number is required"],
      trim: true,
      uppercase: true,
    },
    vehicleType: {
      type: String,
      enum: {
        values: VEHICLE_TYPES,
        message: "Invalid vehicle type",
      },
      required: [true, "Vehicle type is required"],
    },
    modelName: {
      type: String,
      trim: true,
      default: "",
    },
    capacityKg: {
      type: Number,
      required: [true, "Vehicle capacity in kg is required"],
      min: [100, "Capacity must be at least 100 kg"],
    },
    ratePerKm: {
      type: Number,
      required: [true, "Rate per km is required"],
      min: [1, "Rate per km must be positive"],
    },
    baseDistrict: {
      type: String,
      required: [true, "Base district is required"],
      trim: true,
    },
    currentLocation: {
      lat: { type: Number, min: -90, max: 90, default: null },
      lng: { type: Number, min: -180, max: 180, default: null },
      address: { type: String, trim: true, default: "" },
      updatedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: {
        values: VEHICLE_STATUSES,
        message: "Invalid vehicle status",
      },
      default: "available",
    },
    isVerified: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

vehicleSchema.index({ registrationNumber: 1 }, { unique: true });
vehicleSchema.index({ transporter: 1, status: 1 });
vehicleSchema.index({ driver: 1, status: 1 });
vehicleSchema.index({ baseDistrict: 1, status: 1, capacityKg: 1 });

module.exports = mongoose.model("Vehicle", vehicleSchema);
module.exports.VEHICLE_TYPES = VEHICLE_TYPES;
module.exports.VEHICLE_STATUSES = VEHICLE_STATUSES;
