// Distance, Smart ETA, and grounded role-context operational analyzer.
// Computes estimates purely from persisted MongoDB records without fabricating GPS, traffic, or external feeds.

const Booking = require("../models/Booking");
const BulkGroup = require("../models/BulkGroup");
const DeliverySlot = require("../models/DeliverySlot");
const Mandi = require("../models/Mandi");
const QueueToken = require("../models/QueueToken");
const Trip = require("../models/Trip");
const Vehicle = require("../models/Vehicle");
const ApiError = require("../utils/ApiError");

const DISTRICT_CENTERS = {
  patna: { lat: 25.5941, lng: 85.1376 },
  nalanda: { lat: 25.1365, lng: 85.4438 },
  gaya: { lat: 24.7914, lng: 85.0002 },
  muzaffarpur: { lat: 26.1197, lng: 85.391 },
  bhagalpur: { lat: 25.2425, lng: 86.9842 },
  darbhanga: { lat: 26.1542, lng: 85.8918 },
  purnia: { lat: 25.7771, lng: 87.4753 },
  begusarai: { lat: 25.4182, lng: 86.1272 },
  vaishali: { lat: 25.6858, lng: 85.2089 },
  saran: { lat: 25.7811, lng: 84.7495 },
  rohtas: { lat: 24.9504, lng: 84.0167 },
  bhojpur: { lat: 25.556, lng: 84.6603 },
};

const ROLE_SUGGESTED_QUESTIONS = {
  farmer: [
    "What is the estimated arrival time and delay risk for my active booking?",
    "How many vehicles are ahead of me in the mandi queue today?",
    "Should I reserve a delivery slot or join a bulk transport pool?",
  ],
  transporter: [
    "Which of my active trips are currently delayed or awaiting dispatch?",
    "Summarize my fleet utilization and idle vehicles right now.",
    "What operational actions will speed up turnaround for today's dispatches?",
  ],
  driver: [
    "What is the Smart ETA and next checkpoint for my assigned trip?",
    "What is the current queue load at my destination mandi gate?",
    "What should I report if loading or road transit is delayed?",
  ],
  admin: [
    "Which mandis currently have the highest gate queue congestion?",
    "Summarize delayed trips, active bookings, and fleet capacity across the platform.",
    "Where should slot capacity or gate dispatch be prioritized today?",
  ],
};

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function haversineKm(coordA, coordB) {
  if (
    !coordA ||
    !coordB ||
    typeof coordA.lat !== "number" ||
    typeof coordA.lng !== "number" ||
    typeof coordB.lat !== "number" ||
    typeof coordB.lng !== "number"
  ) {
    return null;
  }

  const R = 6371;
  const dLat = toRadians(coordB.lat - coordA.lat);
  const dLng = toRadians(coordB.lng - coordA.lng);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coordA.lat)) *
      Math.cos(toRadians(coordB.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 1.25 * 10) / 10; // 1.25 road winding factor
}

function resolveDistrictCoordinates(districtName) {
  if (!districtName) return DISTRICT_CENTERS.patna;
  const key = districtName.trim().toLowerCase();
  return DISTRICT_CENTERS[key] || DISTRICT_CENTERS.patna;
}

function estimateDistanceKm({ originCoords, originDistrict, destinationCoords, destinationDistrict }) {
  const from =
    originCoords && typeof originCoords.lat === "number"
      ? originCoords
      : resolveDistrictCoordinates(originDistrict);
  const to =
    destinationCoords && typeof destinationCoords.lat === "number"
      ? destinationCoords
      : resolveDistrictCoordinates(destinationDistrict);

  const km = haversineKm(from, to);
  if (km === null || km < 5) {
    return 18;
  }
  return km;
}

function calculateEtaEstimate({ distanceKm, vehicleType = "mini_truck" }) {
  const avgSpeedKmph =
    vehicleType === "tractor_trolley"
      ? 24
      : vehicleType === "truck"
        ? 34
        : 38;

  const safeDistance = Math.max(2, Number(distanceKm) || 15);
  const travelMinutes = Math.round((safeDistance / avgSpeedKmph) * 60) + 10;
  const etaTimestamp = new Date(Date.now() + travelMinutes * 60 * 1000);

  return {
    distanceKm: safeDistance,
    estimatedMinutes: travelMinutes,
    etaTimestamp,
    avgSpeedKmph,
    isEstimate: true,
    source: "distance_heuristic",
    disclaimer:
      "Estimated travel time based on rural road distance and vehicle type. Actual arrival may vary with traffic and mandi gate load.",
  };
}

function estimateQueueGateWait({
  waitingCount = 0,
  avgUnloadingMinutes = 20,
  gateCount = 2,
  tokenPosition = null,
}) {
  const gates = Math.max(1, Number(gateCount) || 2);
  const avgMin = Math.max(5, Number(avgUnloadingMinutes) || 20);
  const effectiveAhead =
    typeof tokenPosition === "number" && tokenPosition > 0
      ? Math.max(0, tokenPosition - 1)
      : Math.max(0, Number(waitingCount) || 0);

  const estimatedMinutes = Math.round((effectiveAhead * avgMin) / gates);
  return {
    waitingCount: Number(waitingCount) || 0,
    gateCount: gates,
    avgUnloadingMinutes: avgMin,
    tokenPosition,
    estimatedWaitMinutes: estimatedMinutes,
    congestionLevel:
      waitingCount >= gates * 5
        ? "high"
        : waitingCount >= gates * 2
          ? "moderate"
          : "low",
  };
}

function computeTripEtaBreakdown({
  trip = null,
  booking = null,
  mandi = null,
  queueMetrics = null,
  activeToken = null,
}) {
  const missingFields = [];
  const delayReasons = [];
  const nextSteps = [];

  if (!trip && !booking) {
    return {
      hasActiveRecord: false,
      isEstimate: true,
      isApproximate: true,
      dataConfidence: "unavailable",
      distanceKm: null,
      transitMinutesRemaining: null,
      queueWaitMinutes: queueMetrics?.estimatedWaitMinutes ?? null,
      totalEstimatedMinutes: null,
      etaTimestamp: null,
      statusSummary: "No active booking or trip found for ETA calculation.",
      delayReasons: [],
      missingFields: ["active_booking_or_trip"],
      nextSteps: ["Create a transport booking or select a mandi queue to track ETA."],
    };
  }

  const resolvedMandi = mandi || trip?.mandi || booking?.mandi || null;
  const vehicleType = trip?.vehicle?.vehicleType || booking?.vehicle?.vehicleType || "mini_truck";
  const rawDistance = trip?.distanceKm || booking?.distanceKm || null;

  if (!rawDistance) {
    missingFields.push("route_distance");
  }

  const baseEta = calculateEtaEstimate({
    distanceKm: rawDistance || 20,
    vehicleType,
  });

  if (!trip) {
    missingFields.push("assigned_trip");
    if (!booking?.vehicle) {
      missingFields.push("assigned_vehicle");
      delayReasons.push("No transporter vehicle or driver has been assigned to this booking yet.");
      nextSteps.push("Confirm or assign an available vehicle to lock in pickup dispatch.");
    }
    if (!booking?.slot) {
      missingFields.push("reserved_delivery_slot");
      nextSteps.push("Reserve an open mandi delivery slot to minimize gate wait time.");
    }

    const queueWait = queueMetrics?.estimatedWaitMinutes ?? 0;
    const totalMinutes = baseEta.estimatedMinutes + queueWait;

    return {
      hasActiveRecord: true,
      referenceCode: booking.bookingCode,
      referenceType: "booking",
      status: booking.status,
      isEstimate: true,
      isApproximate: true,
      dataConfidence: rawDistance ? "moderate" : "approximate",
      distanceKm: rawDistance || baseEta.distanceKm,
      transitMinutesRemaining: baseEta.estimatedMinutes,
      queueWaitMinutes: queueWait,
      totalEstimatedMinutes: totalMinutes,
      etaTimestamp: new Date(Date.now() + totalMinutes * 60 * 1000).toISOString(),
      statusSummary: `Booking ${booking.bookingCode} is '${booking.status.replace(/_/g, " ")}' (${booking.cropType}, ${booking.quantityKg} kg) without an active driver trip yet.`,
      delayReasons,
      missingFields,
      nextSteps:
        nextSteps.length > 0
          ? nextSteps
          : ["Monitor booking acceptance and driver dispatch notifications."],
    };
  }

  const hasLiveGps =
    typeof trip.currentCoordinates?.lat === "number" &&
    typeof trip.currentCoordinates?.lng === "number";

  if (!hasLiveGps && !["completed", "cancelled"].includes(trip.status)) {
    missingFields.push("live_gps_coordinates");
  }

  let transitMinutesRemaining = 0;
  if (trip.status === "assigned" || trip.status === "en_route_pickup") {
    transitMinutesRemaining = (trip.estimatedMinutes || baseEta.estimatedMinutes) + 10;
  } else if (trip.status === "loaded") {
    transitMinutesRemaining = Math.max(12, Math.round((trip.estimatedMinutes || baseEta.estimatedMinutes) * 0.95));
  } else if (trip.status === "in_transit") {
    if (hasLiveGps && resolvedMandi?.coordinates?.lat) {
      const remainingKm = haversineKm(trip.currentCoordinates, resolvedMandi.coordinates);
      if (remainingKm !== null) {
        const dynamicEta = calculateEtaEstimate({ distanceKm: remainingKm, vehicleType });
        transitMinutesRemaining = Math.max(5, dynamicEta.estimatedMinutes - 10);
      }
    }
    if (transitMinutesRemaining === 0) {
      const elapsedMin = trip.startedAt
        ? Math.max(0, Math.round((Date.now() - new Date(trip.startedAt).getTime()) / 60000))
        : 0;
      const baseline = trip.estimatedMinutes || baseEta.estimatedMinutes;
      transitMinutesRemaining = Math.max(10, baseline - elapsedMin);
    }
  }

  const isOverdue =
    trip.etaTimestamp &&
    !["completed", "cancelled", "arrived_mandi"].includes(trip.status) &&
    Date.now() > new Date(trip.etaTimestamp).getTime();

  if (isOverdue) {
    const overdueMinutes = Math.round((Date.now() - new Date(trip.etaTimestamp).getTime()) / 60000);
    delayReasons.push(`Trip is ${overdueMinutes} min past its initial scheduled ETA timestamp.`);
  }

  const delayCheckpoints = (trip.checkpoints || []).filter((cp) =>
    String(cp.label || "").includes("DELAY") || String(cp.note || "").toLowerCase().includes("delay"),
  );
  if (delayCheckpoints.length > 0) {
    const latestDelay = delayCheckpoints[delayCheckpoints.length - 1];
    delayReasons.push(`Driver reported delay: ${latestDelay.note || latestDelay.label}.`);
  }

  const queueWait =
    trip.status === "completed" || trip.status === "cancelled"
      ? 0
      : (activeToken?.estimatedWaitMinutes ?? queueMetrics?.estimatedWaitMinutes ?? 0);

  if (queueMetrics?.congestionLevel === "high" && trip.status !== "completed") {
    delayReasons.push(
      `Destination mandi (${resolvedMandi?.name || "mandi"}) currently has ${queueMetrics.waitingCount} waiting vehicles across ${queueMetrics.gateCount} gates (~${queueWait} min queue wait).`,
    );
  }

  if (!hasLiveGps && !["completed", "cancelled"].includes(trip.status)) {
    nextSteps.push("ETA uses route distance and checkpoint progression because live GPS telemetry has not been reported.");
  }

  if (trip.status === "arrived_mandi") {
    nextSteps.push(
      activeToken
        ? `Proceed to Gate ${activeToken.gateNumber} when token ${activeToken.tokenNumber} is called.`
        : "Issue a digital mandi queue token at arrival to get an unloading bay assignment.",
    );
  } else if (!["completed", "cancelled"].includes(trip.status)) {
    nextSteps.push(
      delayReasons.length > 0
        ? "Keep farmer and transporter updated via trip checkpoints or delay notice."
        : "Maintain route schedule and update arrival status upon reaching the mandi gate.",
    );
  }

  const totalEstimatedMinutes =
    trip.status === "completed" || trip.status === "cancelled"
      ? 0
      : transitMinutesRemaining + queueWait;

  return {
    hasActiveRecord: true,
    referenceCode: trip.tripCode,
    referenceType: "trip",
    status: trip.status,
    isEstimate: true,
    isApproximate: !hasLiveGps || !rawDistance,
    dataConfidence: hasLiveGps && rawDistance ? "high" : rawDistance ? "moderate" : "approximate",
    distanceKm: rawDistance || baseEta.distanceKm,
    transitMinutesRemaining,
    queueWaitMinutes: queueWait,
    totalEstimatedMinutes,
    etaTimestamp:
      trip.status === "completed"
        ? trip.completedAt || null
        : trip.status === "cancelled"
          ? null
          : new Date(Date.now() + totalEstimatedMinutes * 60 * 1000).toISOString(),
    statusSummary: `Trip ${trip.tripCode} is '${trip.status.replace(/_/g, " ")}' from ${trip.originAddress} to ${trip.destinationAddress}.`,
    delayReasons,
    missingFields,
    nextSteps,
  };
}

async function buildRoleOperationalContext({ user, tripId = null, bookingId = null, mandiId = null }) {
  const today = new Date().toISOString().slice(0, 10);
  const role = user.role;

  let focusBooking = null;
  let focusTrip = null;
  let focusMandi = null;
  let activeToken = null;
  let roleSummary = {};

  if (mandiId) {
    focusMandi = await Mandi.findById(mandiId).select(
      "name code district gateCount avgUnloadingMinutes coordinates operatingHours isActive",
    );
    if (!focusMandi) {
      throw new ApiError(404, "Mandi not found");
    }
  }

  if (bookingId) {
    focusBooking = await Booking.findById(bookingId)
      .populate("mandi", "name code district gateCount avgUnloadingMinutes coordinates")
      .populate("vehicle", "registrationNumber vehicleType capacityKg status transporter")
      .populate("slot", "date startTime endTime label status");
    if (!focusBooking) {
      throw new ApiError(404, "Booking not found");
    }
    const isFarmerOwner = focusBooking.farmer.toString() === user._id.toString();
    const isTransporterOwner =
      focusBooking.vehicle?.transporter?.toString() === user._id.toString();
    if (role !== "admin" && !isFarmerOwner && !isTransporterOwner) {
      throw new ApiError(403, "Not authorized to access this booking context");
    }
  }

  if (tripId) {
    focusTrip = await Trip.findById(tripId)
      .populate("booking", "bookingCode cropType quantityKg farmer pickupDistrict status")
      .populate("vehicle", "registrationNumber vehicleType capacityKg status")
      .populate("mandi", "name code district gateCount avgUnloadingMinutes coordinates");
    if (!focusTrip) {
      throw new ApiError(404, "Trip not found");
    }
    const isDriver = focusTrip.driver.toString() === user._id.toString();
    const isTransporter = focusTrip.transporter.toString() === user._id.toString();
    const isFarmer = focusTrip.booking?.farmer?.toString() === user._id.toString();
    if (role !== "admin" && !isDriver && !isTransporter && !isFarmer) {
      throw new ApiError(403, "Not authorized to access this trip context");
    }
  }

  if (role === "farmer") {
    const [bookings, tokens, bulkGroups] = await Promise.all([
      Booking.find({ farmer: user._id })
        .populate("mandi", "name code district gateCount avgUnloadingMinutes coordinates")
        .populate("vehicle", "registrationNumber vehicleType capacityKg status")
        .populate("slot", "date startTime endTime label status")
        .sort({ createdAt: -1 })
        .limit(10),
      QueueToken.find({ farmer: user._id })
        .populate("mandi", "name code district gateCount avgUnloadingMinutes")
        .sort({ createdAt: -1 })
        .limit(5),
      BulkGroup.find({
        $or: [{ creator: user._id }, { "members.farmer": user._id }],
        status: { $in: ["forming", "matched"] },
      })
        .populate("mandi", "name district")
        .limit(5),
    ]);

    const bookingIds = bookings.map((b) => b._id);
    const farmerTrips = bookingIds.length
      ? await Trip.find({ booking: { $in: bookingIds } })
          .populate("booking", "bookingCode cropType quantityKg farmer status")
          .populate("vehicle", "registrationNumber vehicleType capacityKg status")
          .populate("mandi", "name code district gateCount avgUnloadingMinutes coordinates")
          .sort({ createdAt: -1 })
          .limit(5)
      : [];

    if (!focusBooking) {
      focusBooking =
        bookings.find((b) => !["completed", "cancelled"].includes(b.status)) ||
        bookings[0] ||
        null;
    }
    if (!focusTrip && focusBooking) {
      focusTrip =
        farmerTrips.find((t) => t.booking?._id?.toString() === focusBooking._id.toString()) ||
        farmerTrips.find((t) => !["completed", "cancelled"].includes(t.status)) ||
        farmerTrips[0] ||
        null;
    }
    activeToken =
      tokens.find((t) => ["waiting", "called", "at_gate", "unloading"].includes(t.status)) ||
      tokens[0] ||
      null;

    if (!focusMandi) {
      focusMandi = focusTrip?.mandi || focusBooking?.mandi || activeToken?.mandi || null;
    }

    roleSummary = {
      role: "farmer",
      district: user.district || "Bihar",
      totalBookings: bookings.length,
      activeBookings: bookings
        .filter((b) => !["completed", "cancelled"].includes(b.status))
        .map((b) => ({
          code: b.bookingCode,
          cropType: b.cropType,
          quantityKg: b.quantityKg,
          status: b.status,
          scheduledDate: b.scheduledDate,
          distanceKm: b.distanceKm,
          mandi: b.mandi?.name,
          hasSlot: Boolean(b.slot),
          hasVehicle: Boolean(b.vehicle),
        })),
      activeQueueToken: activeToken
        ? {
            tokenNumber: activeToken.tokenNumber,
            status: activeToken.status,
            position: activeToken.position,
            estimatedWaitMinutes: activeToken.estimatedWaitMinutes,
            gateNumber: activeToken.gateNumber,
            mandi: activeToken.mandi?.name,
          }
        : null,
      activeBulkGroups: bulkGroups.map((g) => ({
        cropType: g.cropType,
        mandi: g.mandi?.name,
        fillPercent: Math.round(((g.currentWeightKg || 0) / (g.targetCapacityKg || 1)) * 100),
      })),
    };
  } else if (role === "transporter") {
    const [vehicles, trips, assignedBookings] = await Promise.all([
      Vehicle.find({ transporter: user._id }).limit(50),
      Trip.find({ transporter: user._id })
        .populate("booking", "bookingCode cropType quantityKg status scheduledDate")
        .populate("vehicle", "registrationNumber vehicleType capacityKg status")
        .populate("mandi", "name code district gateCount avgUnloadingMinutes coordinates")
        .sort({ createdAt: -1 })
        .limit(20),
      Booking.find({ status: { $in: ["pending", "confirmed", "assigned", "in_transit"] } })
        .populate("mandi", "name district")
        .limit(20),
    ]);

    const myVehicleIds = new Set(vehicles.map((v) => v._id.toString()));
    const fleetBookings = assignedBookings.filter(
      (b) => b.vehicle && myVehicleIds.has(b.vehicle.toString()),
    );

    if (!focusTrip) {
      focusTrip =
        trips.find((t) => !["completed", "cancelled"].includes(t.status)) || trips[0] || null;
    }
    if (!focusMandi && focusTrip?.mandi) {
      focusMandi = focusTrip.mandi;
    }

    const delayedTrips = trips.filter(
      (t) =>
        !["completed", "cancelled", "arrived_mandi"].includes(t.status) &&
        ((t.etaTimestamp && Date.now() > new Date(t.etaTimestamp).getTime()) ||
          (t.checkpoints || []).some((cp) => String(cp.label || "").includes("DELAY"))),
    );

    const statusCounts = vehicles.reduce((acc, v) => {
      acc[v.status] = (acc[v.status] || 0) + 1;
      return acc;
    }, {});

    roleSummary = {
      role: "transporter",
      district: user.district || "Bihar",
      fleetTotal: vehicles.length,
      fleetByStatus: statusCounts,
      activeTripsCount: trips.filter((t) => !["completed", "cancelled"].includes(t.status)).length,
      delayedTrips: delayedTrips.map((t) => ({
        tripCode: t.tripCode,
        status: t.status,
        vehicle: t.vehicle?.registrationNumber,
        mandi: t.mandi?.name,
        etaTimestamp: t.etaTimestamp,
      })),
      assignedBookingsCount: fleetBookings.length,
      openPendingBookingsCount: assignedBookings.filter((b) => b.status === "pending").length,
    };
  } else if (role === "driver") {
    const trips = await Trip.find({ driver: user._id })
      .populate("booking", "bookingCode cropType quantityKg status scheduledDate")
      .populate("vehicle", "registrationNumber vehicleType capacityKg status")
      .populate("mandi", "name code district gateCount avgUnloadingMinutes coordinates")
      .sort({ createdAt: -1 })
      .limit(15);

    if (!focusTrip) {
      focusTrip =
        trips.find((t) => !["completed", "cancelled"].includes(t.status)) || trips[0] || null;
    }
    if (!focusMandi && focusTrip?.mandi) {
      focusMandi = focusTrip.mandi;
    }

    roleSummary = {
      role: "driver",
      district: user.district || "Bihar",
      activeTrips: trips
        .filter((t) => !["completed", "cancelled"].includes(t.status))
        .map((t) => ({
          tripId: t._id.toString(),
          tripCode: t.tripCode,
          status: t.status,
          originAddress: t.originAddress,
          destinationAddress: t.destinationAddress,
          distanceKm: t.distanceKm,
          estimatedMinutes: t.estimatedMinutes,
          vehicle: t.vehicle?.registrationNumber,
          cropType: t.booking?.cropType,
          quantityKg: t.booking?.quantityKg,
        })),
      completedTripsCount: trips.filter((t) => t.status === "completed").length,
    };
  } else {
    // Admin
    const [mandis, activeTrips, waitingTokens, vehicleCounts, openSlotsCount, recentBookings] =
      await Promise.all([
        Mandi.find({ isActive: true }).select("name code district gateCount avgUnloadingMinutes coordinates"),
        Trip.find({
          status: { $in: ["assigned", "en_route_pickup", "loaded", "in_transit", "arrived_mandi"] },
        })
          .populate("vehicle", "registrationNumber vehicleType")
          .populate("mandi", "name code district gateCount avgUnloadingMinutes coordinates")
          .sort({ createdAt: -1 })
          .limit(30),
        QueueToken.find({
          queueDate: today,
          status: { $in: ["waiting", "called", "at_gate", "unloading"] },
        }).select("mandi status estimatedWaitMinutes"),
        Vehicle.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        DeliverySlot.countDocuments({ date: { $gte: today }, status: "open" }),
        Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      ]);

    const congestionByMandi = mandis.map((m) => {
      const mTokens = waitingTokens.filter(
        (t) => t.mandi?.toString() === m._id.toString() && t.status === "waiting",
      );
      const metrics = estimateQueueGateWait({
        waitingCount: mTokens.length,
        avgUnloadingMinutes: m.avgUnloadingMinutes,
        gateCount: m.gateCount,
      });
      return {
        mandiName: m.name,
        code: m.code,
        district: m.district,
        waitingCount: metrics.waitingCount,
        estimatedWaitMinutes: metrics.estimatedWaitMinutes,
        congestionLevel: metrics.congestionLevel,
      };
    });

    if (!focusTrip) {
      focusTrip = activeTrips[0] || null;
    }
    if (!focusMandi) {
      const busiest = [...congestionByMandi].sort((a, b) => b.waitingCount - a.waitingCount)[0];
      focusMandi = mandis.find((m) => m.code === busiest?.code) || mandis[0] || null;
    }

    const delayedTrips = activeTrips.filter(
      (t) => t.etaTimestamp && Date.now() > new Date(t.etaTimestamp).getTime(),
    );

    roleSummary = {
      role: "admin",
      activeMandisCount: mandis.length,
      openDeliverySlotsCount: openSlotsCount,
      vehiclesByStatus: vehicleCounts.reduce((acc, v) => {
        acc[v._id] = v.count;
        return acc;
      }, {}),
      bookingsByStatus: recentBookings.reduce((acc, b) => {
        acc[b._id] = b.count;
        return acc;
      }, {}),
      activeTripsCount: activeTrips.length,
      delayedTripsCount: delayedTrips.length,
      mandiCongestion: congestionByMandi,
    };
  }

  let queueMetrics = null;
  if (focusMandi?._id) {
    const waitingCount = await QueueToken.countDocuments({
      mandi: focusMandi._id,
      queueDate: today,
      status: "waiting",
    });
    queueMetrics = estimateQueueGateWait({
      waitingCount,
      avgUnloadingMinutes: focusMandi.avgUnloadingMinutes,
      gateCount: focusMandi.gateCount,
      tokenPosition: activeToken?.position || null,
    });
  }

  const smartEta = computeTripEtaBreakdown({
    trip: focusTrip,
    booking: focusBooking,
    mandi: focusMandi,
    queueMetrics,
    activeToken,
  });

  return {
    role,
    focusTripId: focusTrip?._id?.toString() || null,
    focusBookingId: focusBooking?._id?.toString() || null,
    focusMandiName: focusMandi?.name || null,
    queueMetrics,
    smartEta,
    roleSummary,
    suggestedQuestions: ROLE_SUGGESTED_QUESTIONS[role] || ROLE_SUGGESTED_QUESTIONS.farmer,
  };
}

module.exports = {
  DISTRICT_CENTERS,
  ROLE_SUGGESTED_QUESTIONS,
  estimateDistanceKm,
  calculateEtaEstimate,
  estimateQueueGateWait,
  computeTripEtaBreakdown,
  buildRoleOperationalContext,
  resolveDistrictCoordinates,
};
