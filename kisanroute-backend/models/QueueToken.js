const mongoose = require("mongoose");

const QUEUE_PRIORITIES = ["normal", "perishable", "slot_verified"];
const QUEUE_STATUSES = [
  "waiting",
  "called",
  "at_gate",
  "unloading",
  "completed",
  "cancelled",
  "no_show",
];

const queueTokenSchema = new mongoose.Schema(
  {
    tokenNumber: {
      type: String,
      required: [true, "Token number is required"],
      trim: true,
      uppercase: true,
    },
    sequenceNumber: {
      type: Number,
      required: [true, "Sequence number is required"],
      min: [1, "Sequence number must be at least 1"],
    },
    mandi: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mandi",
      required: [true, "Mandi reference is required"],
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Farmer reference is required"],
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    slot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DeliverySlot",
      default: null,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },
    queueDate: {
      type: String,
      required: [true, "Queue date (YYYY-MM-DD) is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    gateNumber: {
      type: Number,
      min: 1,
      default: 1,
    },
    position: {
      type: Number,
      min: 0,
      default: 1,
    },
    estimatedWaitMinutes: {
      type: Number,
      min: 0,
      default: 0,
    },
    priority: {
      type: String,
      enum: {
        values: QUEUE_PRIORITIES,
        message: "Invalid queue priority",
      },
      default: "normal",
    },
    status: {
      type: String,
      enum: {
        values: QUEUE_STATUSES,
        message: "Invalid queue status",
      },
      default: "waiting",
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

queueTokenSchema.index(
  { mandi: 1, queueDate: 1, sequenceNumber: 1 },
  { unique: true },
);
queueTokenSchema.index({ mandi: 1, queueDate: 1, status: 1 });
queueTokenSchema.index({ farmer: 1, createdAt: -1 });

module.exports = mongoose.model("QueueToken", queueTokenSchema);
module.exports.QUEUE_PRIORITIES = QUEUE_PRIORITIES;
module.exports.QUEUE_STATUSES = QUEUE_STATUSES;
