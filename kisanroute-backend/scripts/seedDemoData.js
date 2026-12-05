/**
 * Optional, non-destructive demo seed script for KisanRoute AI.
 * Run manually via: npm run seed
 * Never deletes or overwrites existing database records.
 */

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

function getDateOffset(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

async function ensureUser(payload) {
  let user = await User.findOne({ phone: payload.phone });
  if (!user) {
    user = await User.create(payload);
    console.log(`Seeded user: ${user.name} (${user.role})`);
  }
  return user;
}

async function ensureMandi(payload) {
  let mandi = await Mandi.findOne({ code: payload.code });
  if (!mandi) {
    mandi = await Mandi.create(payload);
    console.log(`Seeded mandi: ${mandi.name} (${mandi.code})`);
  }
  return mandi;
}

async function runSeed() {
  await connectDB();

  const demoPassword = process.env.DEMO_SEED_PASSWORD || "KisanDemo@123";

  const farmer = await ensureUser({
    name: "Ramesh Kumar",
    phone: "9876543210",
    email: "farmer.demo@kisanroute.in",
    password: demoPassword,
    role: "farmer",
    village: "Bihta",
    district: "Patna",
    address: "Ward 4, Bihta Krishi Kendra Road",
  });

  const transporter = await ensureUser({
    name: "Maurya Agri Logistics",
    phone: "9876543211",
    email: "transporter.demo@kisanroute.in",
    password: demoPassword,
    role: "transporter",
    district: "Patna",
    address: "Transport Nagar, Zero Mile, Patna",
  });

  const driver = await ensureUser({
    name: "Suresh Yadav",
    phone: "9876543212",
    email: "driver.demo@kisanroute.in",
    password: demoPassword,
    role: "driver",
    district: "Patna",
    licenseNumber: "BR01-2021-88412",
    assignedTransporter: transporter._id,
  });

  const admin = await ensureUser({
    name: "Mandi Operations Admin",
    phone: "9876543213",
    email: "admin.demo@kisanroute.in",
    password: demoPassword,
    role: "admin",
    district: "Patna",
  });

  const patnaMandi = await ensureMandi({
    name: "Musallahpur Hat Mandi",
    code: "PAT-MSH",
    district: "Patna",
    address: "Bazar Samiti, Musallahpur, Patna",
    coordinates: { lat: 25.611, lng: 85.167 },
    supportedCrops: ["Potato", "Onion", "Tomato", "Wheat", "Rice"],
    dailyCapacityTons: 350,
    gateCount: 3,
    avgUnloadingMinutes: 20,
  });

  const nalandaMandi = await ensureMandi({
    name: "Bihar Sharif Bazar Samiti",
    code: "NAL-BHS",
    district: "Nalanda",
    address: "Sohsarai Mandi Yard, Bihar Sharif",
    coordinates: { lat: 25.203, lng: 85.518 },
    supportedCrops: ["Potato", "Onion", "Maize", "Vegetables"],
    dailyCapacityTons: 280,
    gateCount: 2,
    avgUnloadingMinutes: 25,
  });

  await ensureMandi({
    name: "Muzaffarpur Bazar Samiti",
    code: "MUZ-BZS",
    district: "Muzaffarpur",
    address: "Ahiyapur Agricultural Market Yard, Muzaffarpur",
    coordinates: { lat: 26.142, lng: 85.394 },
    supportedCrops: ["Litchi", "Maize", "Wheat", "Vegetables"],
    dailyCapacityTons: 300,
    gateCount: 2,
    avgUnloadingMinutes: 20,
  });

  let vehicle = await Vehicle.findOne({ registrationNumber: "BR01GA4521" });
  if (!vehicle) {
    vehicle = await Vehicle.create({
      transporter: transporter._id,
      driver: driver._id,
      registrationNumber: "BR01GA4521",
      vehicleType: "mini_truck",
      modelName: "Tata Ace Gold HT",
      capacityKg: 1500,
      ratePerKm: 24,
      baseDistrict: "Patna",
      status: "available",
    });
    console.log(`Seeded vehicle: ${vehicle.registrationNumber}`);
  }

  let secondaryVehicle = await Vehicle.findOne({ registrationNumber: "BR06GB7710" });
  if (!secondaryVehicle) {
    secondaryVehicle = await Vehicle.create({
      transporter: transporter._id,
      driver: driver._id,
      registrationNumber: "BR06GB7710",
      vehicleType: "tractor_trolley",
      modelName: "Mahindra 575 DI Trolley",
      capacityKg: 3500,
      ratePerKm: 28,
      baseDistrict: "Nalanda",
      status: "available",
    });
    console.log(`Seeded vehicle: ${secondaryVehicle.registrationNumber}`);
  }

  const today = getDateOffset(0);
  const tomorrow = getDateOffset(1);

  const slotTemplates = [
    { mandi: patnaMandi._id, date: today, startTime: "06:00", endTime: "08:00" },
    { mandi: patnaMandi._id, date: today, startTime: "08:30", endTime: "10:30" },
    { mandi: patnaMandi._id, date: tomorrow, startTime: "06:00", endTime: "08:00" },
    { mandi: nalandaMandi._id, date: today, startTime: "07:00", endTime: "09:00" },
  ];

  let firstSlot = null;
  for (const tpl of slotTemplates) {
    let slot = await DeliverySlot.findOne({
      mandi: tpl.mandi,
      date: tpl.date,
      startTime: tpl.startTime,
    });
    if (!slot) {
      slot = await DeliverySlot.create({
        ...tpl,
        label: `${tpl.startTime} - ${tpl.endTime}`,
        maxCapacityBookings: 15,
        maxWeightKg: 25000,
      });
      console.log(`Seeded slot: ${slot.date} ${slot.label}`);
    }
    if (!firstSlot) firstSlot = slot;
  }

  const existingBookings = await Booking.countDocuments({ farmer: farmer._id });
  let demoBooking = await Booking.findOne({ farmer: farmer._id });
  if (existingBookings === 0) {
    demoBooking = await Booking.create({
      farmer: farmer._id,
      mandi: patnaMandi._id,
      vehicle: vehicle._id,
      slot: firstSlot._id,
      bookingType: "individual",
      cropType: "Potato",
      quantityKg: 850,
      pickupAddress: "Bihta Krishi Kendra",
      pickupDistrict: "Patna",
      scheduledDate: today,
      distanceKm: 28,
      estimatedFare: 885,
      status: "assigned",
    });
    console.log(`Seeded booking: ${demoBooking.bookingCode}`);
  }

  const existingBulk = await BulkGroup.countDocuments({ creator: farmer._id });
  if (existingBulk === 0) {
    await BulkGroup.create({
      creator: farmer._id,
      mandi: patnaMandi._id,
      pickupDistrict: "Patna",
      pickupCluster: "Bihta - Danapur Belt",
      cropType: "Onion",
      targetDate: tomorrow,
      targetCapacityKg: 3000,
      currentWeightKg: 950,
      discountPercent: 20,
      members: [
        {
          farmer: farmer._id,
          weightKg: 950,
          pickupVillage: "Bihta",
        },
      ],
      status: "forming",
    });
    console.log("Seeded bulk group");
  }

  const existingTrip = await Trip.countDocuments({ driver: driver._id });
  if (existingTrip === 0 && demoBooking) {
    await Trip.create({
      booking: demoBooking._id,
      vehicle: vehicle._id,
      driver: driver._id,
      transporter: transporter._id,
      mandi: patnaMandi._id,
      originAddress: "Bihta Krishi Kendra, Patna",
      destinationAddress: "Musallahpur Hat Mandi, Patna",
      distanceKm: 28,
      estimatedMinutes: 54,
      etaTimestamp: new Date(Date.now() + 54 * 60 * 1000),
      status: "assigned",
    });
    console.log("Seeded trip");
  }

  const existingToken = await QueueToken.findOne({
    mandi: patnaMandi._id,
    queueDate: today,
    sequenceNumber: 1,
  });
  if (!existingToken) {
    const compactDate = today.replace(/-/g, "").slice(2);
    const token = await QueueToken.create({
      tokenNumber: `${patnaMandi.code}-${compactDate}-001`,
      sequenceNumber: 1,
      mandi: patnaMandi._id,
      farmer: farmer._id,
      booking: demoBooking?._id || null,
      slot: firstSlot?._id || null,
      vehicle: vehicle._id,
      queueDate: today,
      gateNumber: 1,
      position: 1,
      estimatedWaitMinutes: 0,
      priority: "slot_verified",
      status: "waiting",
    });

    await QueueActivity.create({
      mandi: patnaMandi._id,
      queueToken: token._id,
      actor: admin._id,
      action: "token_issued",
      previousStatus: null,
      newStatus: "waiting",
      message: `Demo token ${token.tokenNumber} issued`,
    });
    console.log(`Seeded queue token: ${token.tokenNumber}`);
  }

  const existingNotif = await Notification.countDocuments({ user: farmer._id });
  if (existingNotif === 0) {
    await Notification.create({
      user: farmer._id,
      title: "Welcome to KisanRoute AI",
      message: "Your demo farmer profile is ready with active mandi slots and queue access.",
      type: "system",
    });
    console.log("Seeded notification");
  }

  console.log("Non-destructive seed complete.");
}

runSeed()
  .catch((err) => {
    console.error("Seed failed:", err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
