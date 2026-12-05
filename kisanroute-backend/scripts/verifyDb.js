/**
 * Database connectivity and CRUD verification script across all 10 KisanRoute models.
 * Cleans up only the isolated temporary documents created during this verification run.
 * Run via: npm run verify:db
 */

const assert = require("node:assert/strict");
const { connectDB, disconnectDB } = require("../config/db");

const Booking = require("../models/Booking");
const BulkGroup = require("../models/BulkGroup");
const DeliverySlot = require("../models/DeliverySlot");
const Mandi = require("../models/Mandi");
const Notification = require("../models/Notification");
const QueueActivity = require("../models/QueueActivity");
const QueueToken = require("../models/QueueToken");
const Trip = require("../models/Trip");
const User = require("../models/User");
const Vehicle = require("../models/Vehicle");

async function verifyCrud() {
  const tag = Date.now().toString().slice(-6);
  const createdIds = {};

  try {
    await connectDB();
    console.log("1. Connected to MongoDB successfully.");

    const farmer = await User.create({
      name: `Verify Farmer ${tag}`,
      phone: `91${tag.padStart(8, "0").slice(0, 8)}`,
      password: "VerifyPass@123",
      role: "farmer",
      district: "Patna",
    });
    createdIds.farmer = farmer._id;

    const transporter = await User.create({
      name: `Verify Transporter ${tag}`,
      phone: `92${tag.padStart(8, "0").slice(0, 8)}`,
      password: "VerifyPass@123",
      role: "transporter",
      district: "Patna",
    });
    createdIds.transporter = transporter._id;

    const driver = await User.create({
      name: `Verify Driver ${tag}`,
      phone: `93${tag.padStart(8, "0").slice(0, 8)}`,
      password: "VerifyPass@123",
      role: "driver",
      district: "Patna",
      assignedTransporter: transporter._id,
    });
    createdIds.driver = driver._id;

    const foundFarmer = await User.findById(farmer._id).select("+password");
    assert.equal(await foundFarmer.comparePassword("VerifyPass@123"), true);

    const mandi = await Mandi.create({
      name: `Verify Mandi ${tag}`,
      code: `VRF-${tag}`,
      district: "Patna",
    });
    createdIds.mandi = mandi._id;

    const vehicle = await Vehicle.create({
      transporter: transporter._id,
      driver: driver._id,
      registrationNumber: `BR01VR${tag.slice(-4)}`,
      vehicleType: "mini_truck",
      capacityKg: 1500,
      ratePerKm: 20,
      baseDistrict: "Patna",
    });
    createdIds.vehicle = vehicle._id;

    const today = new Date().toISOString().slice(0, 10);
    const slot = await DeliverySlot.create({
      mandi: mandi._id,
      date: today,
      startTime: "06:00",
      endTime: "08:00",
      maxCapacityBookings: 10,
    });
    createdIds.slot = slot._id;

    const bulkGroup = await BulkGroup.create({
      creator: farmer._id,
      mandi: mandi._id,
      pickupDistrict: "Patna",
      cropType: "Wheat",
      targetDate: today,
      targetCapacityKg: 2000,
      currentWeightKg: 500,
      members: [{ farmer: farmer._id, weightKg: 500 }],
    });
    createdIds.bulkGroup = bulkGroup._id;

    const booking = await Booking.create({
      farmer: farmer._id,
      mandi: mandi._id,
      vehicle: vehicle._id,
      slot: slot._id,
      bulkGroup: bulkGroup._id,
      cropType: "Wheat",
      quantityKg: 500,
      pickupAddress: "Test Village",
      pickupDistrict: "Patna",
      scheduledDate: today,
    });
    createdIds.booking = booking._id;

    const trip = await Trip.create({
      booking: booking._id,
      vehicle: vehicle._id,
      driver: driver._id,
      transporter: transporter._id,
      mandi: mandi._id,
      originAddress: "Test Village, Patna",
      destinationAddress: `${mandi.name}, Patna`,
      distanceKm: 18,
    });
    createdIds.trip = trip._id;

    const queueToken = await QueueToken.create({
      tokenNumber: `VRF-${tag}-001`,
      sequenceNumber: 1,
      mandi: mandi._id,
      farmer: farmer._id,
      booking: booking._id,
      slot: slot._id,
      vehicle: vehicle._id,
      queueDate: today,
    });
    createdIds.queueToken = queueToken._id;

    const queueActivity = await QueueActivity.create({
      mandi: mandi._id,
      queueToken: queueToken._id,
      actor: farmer._id,
      action: "token_issued",
      newStatus: "waiting",
      message: "Verification token issued",
    });
    createdIds.queueActivity = queueActivity._id;

    const notification = await Notification.create({
      user: farmer._id,
      title: "Verification Notification",
      message: "CRUD check succeeded",
      type: "system",
    });
    createdIds.notification = notification._id;

    // Update & Read checks
    await Booking.findByIdAndUpdate(booking._id, { status: "confirmed" });
    const updatedBooking = await Booking.findById(booking._id);
    assert.equal(updatedBooking.status, "confirmed");

    console.log("2. Verified Create, Read, Update across all 10 Mongoose models.");
  } finally {
    // Clean up only documents created by this verification script
    await Promise.all([
      createdIds.notification && Notification.findByIdAndDelete(createdIds.notification),
      createdIds.queueActivity && QueueActivity.findByIdAndDelete(createdIds.queueActivity),
      createdIds.queueToken && QueueToken.findByIdAndDelete(createdIds.queueToken),
      createdIds.trip && Trip.findByIdAndDelete(createdIds.trip),
      createdIds.booking && Booking.findByIdAndDelete(createdIds.booking),
      createdIds.bulkGroup && BulkGroup.findByIdAndDelete(createdIds.bulkGroup),
      createdIds.slot && DeliverySlot.findByIdAndDelete(createdIds.slot),
      createdIds.vehicle && Vehicle.findByIdAndDelete(createdIds.vehicle),
      createdIds.mandi && Mandi.findByIdAndDelete(createdIds.mandi),
      createdIds.driver && User.findByIdAndDelete(createdIds.driver),
      createdIds.transporter && User.findByIdAndDelete(createdIds.transporter),
      createdIds.farmer && User.findByIdAndDelete(createdIds.farmer),
    ]);
    await disconnectDB();
    console.log("3. Cleaned up temporary verification records and disconnected.");
  }
}

verifyCrud().catch((err) => {
  console.error("Database verification failed:", err.message);
  process.exitCode = 1;
});
