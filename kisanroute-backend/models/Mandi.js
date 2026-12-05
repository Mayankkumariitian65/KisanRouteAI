const mongoose = require("mongoose");

const mandiSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Mandi name is required"],
      trim: true,
      maxlength: [120, "Mandi name cannot exceed 120 characters"],
    },
    code: {
      type: String,
      required: [true, "Mandi code is required"],
      trim: true,
      uppercase: true,
      maxlength: [24, "Mandi code cannot exceed 24 characters"],
    },
    district: {
      type: String,
      required: [true, "District is required"],
      trim: true,
    },
    state: {
      type: String,
      trim: true,
      default: "Bihar",
    },
    address: {
      type: String,
      trim: true,
      default: "",
    },
    coordinates: {
      lat: { type: Number, min: -90, max: 90, default: 25.5941 },
      lng: { type: Number, min: -180, max: 180, default: 85.1376 },
    },
    supportedCrops: {
      type: [String],
      default: ["Wheat", "Rice", "Maize", "Potato", "Onion", "Vegetables"],
    },
    operatingHours: {
      open: { type: String, default: "05:00" },
      close: { type: String, default: "20:00" },
    },
    dailyCapacityTons: {
      type: Number,
      min: [1, "Daily capacity must be at least 1 ton"],
      default: 250,
    },
    gateCount: {
      type: Number,
      min: [1, "Gate count must be at least 1"],
      default: 2,
    },
    avgUnloadingMinutes: {
      type: Number,
      min: [5, "Average unloading minutes must be at least 5"],
      default: 20,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

mandiSchema.index({ code: 1 }, { unique: true });
mandiSchema.index({ district: 1, isActive: 1 });
mandiSchema.index({ name: "text", district: "text" });

module.exports = mongoose.model("Mandi", mandiSchema);
