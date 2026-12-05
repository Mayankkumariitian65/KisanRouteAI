const mongoose = require("mongoose");

const TRIP_STATUSES = [
  "assigned",
  "en_route_pickup",
  "loaded",
  "in_transit",
  "arrived_mandi",
  "completed",
  "cancelled",
];

const checkpointSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    status: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    note: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const tripSchema = new mongoose.Schema(
  {
    tripCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: [true, "Booking reference is required"],
    },
    bulkGroup: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BulkGroup",
      default: null,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      required: [true, "Vehicle reference is required"],
    },
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Driver reference is required"],
    },
    transporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Transporter reference is required"],
    },
    mandi: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mandi",
      required: [true, "Mandi reference is required"],
    },
    originAddress: {
      type: String,
      required: [true, "Origin address is required"],
      trim: true,
    },
    destinationAddress: {
      type: String,
      required: [true, "Destination address is required"],
      trim: true,
    },
    distanceKm: {
      type: Number,
      min: 0,
      default: 0,
    },
    estimatedMinutes: {
      type: Number,
      min: 0,
      default: null,
    },
    etaTimestamp: {
      type: Date,
      default: null,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    currentCoordinates: {
      lat: { type: Number, min: -90, max: 90, default: null },
      lng: { type: Number, min: -180, max: 180, default: null },
      updatedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: {
        values: TRIP_STATUSES,
        message: "Invalid trip status",
      },
      default: "assigned",
    },
    checkpoints: {
      type: [checkpointSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

tripSchema.index({ tripCode: 1 }, { unique: true, sparse: true });
tripSchema.index({ driver: 1, status: 1 });
tripSchema.index({ transporter: 1, status: 1 });
tripSchema.index({ booking: 1 });
tripSchema.index({ vehicle: 1, status: 1 });

tripSchema.pre("save", function () {
  if (!this.tripCode) {
    const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
    this.tripCode = `TRP-${suffix}`;
  }
  if (this.isNew && this.checkpoints.length === 0) {
    this.checkpoints.push({
      label: "Trip Assigned",
      status: this.status,
      timestamp: new Date(),
      note: "Driver assigned to transport booking",
    });
  }
});

module.exports = mongoose.model("Trip", tripSchema);
module.exports.TRIP_STATUSES = TRIP_STATUSES;
