const mongoose = require("mongoose");

const QUEUE_ACTIONS = [
  "token_issued",
  "called_to_gate",
  "gate_arrived",
  "unloading_started",
  "completed",
  "cancelled",
  "no_show",
  "reordered",
];

const queueActivitySchema = new mongoose.Schema(
  {
    mandi: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mandi",
      required: [true, "Mandi reference is required"],
    },
    queueToken: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "QueueToken",
      required: [true, "QueueToken reference is required"],
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    action: {
      type: String,
      enum: {
        values: QUEUE_ACTIONS,
        message: "Invalid queue activity action",
      },
      required: [true, "Action is required"],
    },
    previousStatus: {
      type: String,
      default: null,
    },
    newStatus: {
      type: String,
      default: null,
    },
    message: {
      type: String,
      required: [true, "Activity message is required"],
      trim: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  },
);

queueActivitySchema.index({ mandi: 1, createdAt: -1 });
queueActivitySchema.index({ queueToken: 1, createdAt: -1 });

module.exports = mongoose.model("QueueActivity", queueActivitySchema);
module.exports.QUEUE_ACTIONS = QUEUE_ACTIONS;
