const mongoose = require("mongoose");

const BULK_GROUP_STATUSES = [
  "forming",
  "matched",
  "dispatched",
  "completed",
  "cancelled",
];

const bulkMemberSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    weightKg: {
      type: Number,
      required: true,
      min: [10, "Member quantity must be at least 10 kg"],
    },
    pickupVillage: {
      type: String,
      trim: true,
      default: "",
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true },
);

const bulkGroupSchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Group creator is required"],
    },
    mandi: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mandi",
      required: [true, "Destination mandi is required"],
    },
    pickupDistrict: {
      type: String,
      required: [true, "Pickup district is required"],
      trim: true,
    },
    pickupCluster: {
      type: String,
      trim: true,
      default: "",
    },
    cropType: {
      type: String,
      required: [true, "Crop type is required"],
      trim: true,
    },
    targetDate: {
      type: String,
      required: [true, "Target date (YYYY-MM-DD) is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    targetCapacityKg: {
      type: Number,
      required: [true, "Target capacity is required"],
      min: [500, "Target capacity must be at least 500 kg"],
    },
    currentWeightKg: {
      type: Number,
      min: [0, "Current weight cannot be negative"],
      default: 0,
    },
    estimatedCostPerKg: {
      type: Number,
      min: 0,
      default: 1.5,
    },
    discountPercent: {
      type: Number,
      min: 0,
      max: 80,
      default: 20,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },
    members: {
      type: [bulkMemberSchema],
      default: [],
    },
    status: {
      type: String,
      enum: {
        values: BULK_GROUP_STATUSES,
        message: "Invalid bulk group status",
      },
      default: "forming",
    },
  },
  {
    timestamps: true,
  },
);

bulkGroupSchema.index({ mandi: 1, targetDate: 1, status: 1 });
bulkGroupSchema.index({ pickupDistrict: 1, status: 1 });
bulkGroupSchema.index({ creator: 1, createdAt: -1 });

module.exports = mongoose.model("BulkGroup", bulkGroupSchema);
module.exports.BULK_GROUP_STATUSES = BULK_GROUP_STATUSES;
