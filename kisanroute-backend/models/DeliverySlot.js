const mongoose = require("mongoose");

const SLOT_STATUSES = ["open", "full", "closed"];

const deliverySlotSchema = new mongoose.Schema(
  {
    mandi: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mandi",
      required: [true, "Mandi reference is required"],
    },
    date: {
      type: String,
      required: [true, "Slot date (YYYY-MM-DD) is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      trim: true,
    },
    label: {
      type: String,
      trim: true,
      default: "",
    },
    maxCapacityBookings: {
      type: Number,
      required: true,
      min: [1, "Max capacity bookings must be at least 1"],
      default: 15,
    },
    bookedCount: {
      type: Number,
      min: [0, "Booked count cannot be negative"],
      default: 0,
    },
    maxWeightKg: {
      type: Number,
      min: [100, "Max weight must be at least 100 kg"],
      default: 30000,
    },
    bookedWeightKg: {
      type: Number,
      min: [0, "Booked weight cannot be negative"],
      default: 0,
    },
    status: {
      type: String,
      enum: {
        values: SLOT_STATUSES,
        message: "Slot status must be open, full, or closed",
      },
      default: "open",
    },
  },
  {
    timestamps: true,
  },
);

deliverySlotSchema.index({ mandi: 1, date: 1, startTime: 1 }, { unique: true });
deliverySlotSchema.index({ mandi: 1, date: 1, status: 1 });

deliverySlotSchema.pre("save", function () {
  if (!this.label) {
    this.label = `${this.startTime} - ${this.endTime}`;
  }
  if (this.status !== "closed") {
    this.status =
      this.bookedCount >= this.maxCapacityBookings ||
      this.bookedWeightKg >= this.maxWeightKg
        ? "full"
        : "open";
  }
});

module.exports = mongoose.model("DeliverySlot", deliverySlotSchema);
module.exports.SLOT_STATUSES = SLOT_STATUSES;
