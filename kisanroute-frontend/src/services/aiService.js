import api from "./api";
import {
  demoGetMandiQueue,
  demoGetTripById,
  demoListBookings,
  demoListMandis,
  demoListTrips,
  demoListVehicles,
  isDemoModeActive,
} from "./demoStore";

export const ROLE_SUGGESTED_QUESTIONS = {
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

function buildLocalDemoSmartEta({ role = "farmer", tripId = null }) {
  const bookings = demoListBookings({ limit: 20 }).data || [];
  const trips = demoListTrips().data || [];
  const mandis = demoListMandis().data || [];
  const vehicles = demoListVehicles().data || [];

  const targetTrip =
    (tripId ? demoGetTripById(tripId)?.data : null) ||
    trips.find((t) => !["completed", "cancelled"].includes(t.status)) ||
    trips[0] ||
    null;

  const targetBooking = bookings.find((b) => !["completed", "cancelled"].includes(b.status)) || bookings[0] || null;
  const targetMandi = targetTrip?.mandi || targetBooking?.mandi || mandis[0] || null;
  const qBoard = targetMandi ? demoGetMandiQueue(targetMandi._id) : null;

  const queueWait = qBoard?.summary?.estimatedNextWaitMinutes ?? 20;
  const waitingCount = qBoard?.summary?.waitingCount ?? 0;
  const transitRemaining = targetTrip?.estimatedMinutes ?? 38;
  const hasGps = Boolean(targetTrip?.currentCoordinates?.lat);

  const smartEta = {
    hasActiveRecord: Boolean(targetTrip || targetBooking),
    referenceCode: targetTrip?.tripCode || targetBooking?.bookingCode || "LOCAL-REF",
    referenceType: targetTrip ? "trip" : "booking",
    status: targetTrip?.status || targetBooking?.status || "pending",
    isEstimate: true,
    isApproximate: !hasGps,
    dataConfidence: hasGps ? "moderate" : "approximate",
    distanceKm: targetTrip?.distanceKm || targetBooking?.distanceKm || 22,
    transitMinutesRemaining: targetTrip?.status === "completed" ? 0 : transitRemaining,
    queueWaitMinutes: targetTrip?.status === "completed" ? 0 : queueWait,
    totalEstimatedMinutes: targetTrip?.status === "completed" ? 0 : transitRemaining + queueWait,
    etaTimestamp:
      targetTrip?.status === "completed"
        ? null
        : new Date(Date.now() + (transitRemaining + queueWait) * 60 * 1000).toISOString(),
    statusSummary: targetTrip
      ? `Trip ${targetTrip.tripCode} (${targetTrip.status.replace(/_/g, " ")}) from ${targetTrip.originAddress} to ${targetTrip.destinationAddress}.`
      : targetBooking
        ? `Booking ${targetBooking.bookingCode} (${targetBooking.cropType}, ${targetBooking.quantityKg} kg) is ${targetBooking.status.replace(/_/g, " ")}.`
        : "No active dispatch found in local session.",
    delayReasons:
      waitingCount >= 5
        ? [`${targetMandi?.name || "Mandi"} currently shows ${waitingCount} vehicles waiting (~${queueWait} min queue wait).`]
        : [],
    missingFields: hasGps ? [] : ["live_gps_coordinates"],
    nextSteps: [
      role === "driver"
        ? "Report milestone checkpoints and any route delays directly from Trip Details."
        : "Connect the Node.js + MongoDB backend with a valid GEMINI_API_KEY in .env for live Gemini AI insights.",
    ],
  };

  return {
    role,
    focusTripId: targetTrip?._id || null,
    focusBookingId: targetBooking?._id || null,
    focusMandiName: targetMandi?.name || "Mandi Queue",
    queueMetrics: {
      waitingCount,
      gateCount: targetMandi?.gateCount || 2,
      avgUnloadingMinutes: targetMandi?.avgUnloadingMinutes || 20,
      estimatedWaitMinutes: queueWait,
      congestionLevel: waitingCount >= 8 ? "high" : waitingCount >= 3 ? "moderate" : "low",
    },
    smartEta,
    roleSummary: {
      role,
      activeBookingsCount: bookings.length,
      fleetAvailable: vehicles.filter((v) => v.status === "available").length,
      fleetTotal: vehicles.length,
    },
    suggestedQuestions: ROLE_SUGGESTED_QUESTIONS[role] || ROLE_SUGGESTED_QUESTIONS.farmer,
  };
}

export async function fetchAiStatus(role = "farmer") {
  if (isDemoModeActive()) {
    return {
      geminiConfigured: false,
      primaryModel: "gemini-2.5-flash",
      databaseStatus: "local_demo",
      role,
      suggestedQuestions: ROLE_SUGGESTED_QUESTIONS[role] || ROLE_SUGGESTED_QUESTIONS.farmer,
      message: "Local Demo Mode active. Connect backend API + GEMINI_API_KEY for live Gemini AI responses.",
    };
  }
  const { data } = await api.get("/ai/status");
  return data.data;
}

export async function fetchSmartEta({ tripId, bookingId, mandiId, role = "farmer" } = {}) {
  if (isDemoModeActive()) {
    return buildLocalDemoSmartEta({ role, tripId });
  }
  const { data } = await api.get("/ai/smart-eta", {
    params: {
      tripId: tripId || undefined,
      bookingId: bookingId || undefined,
      mandiId: mandiId || undefined,
    },
  });
  return data.data;
}

export async function sendAiChat({ message, tripId, bookingId, mandiId, role = "farmer" }) {
  if (isDemoModeActive()) {
    const localContext = buildLocalDemoSmartEta({ role, tripId });
    const eta = localContext.smartEta;
    return {
      reply: `${eta.statusSummary} Local grounded estimate: ~${eta.totalEstimatedMinutes ?? 0} mins total (${eta.transitMinutesRemaining ?? 0} mins transit + ${eta.queueWaitMinutes ?? 0} mins queue wait).`,
      etaSummary: eta,
      delayExplanation:
        eta.delayReasons?.[0] || "No active delays found in local session records.",
      queueInsights: `${localContext.focusMandiName} queue load: ${localContext.queueMetrics.waitingCount} waiting (~${localContext.queueMetrics.estimatedWaitMinutes} mins wait).`,
      suggestions: eta.nextSteps,
      provider: "local_demo_estimate",
      model: null,
      isAiGenerated: false,
      aiCode: "DEMO_MODE",
      aiNotice:
        "Local demo session active: showing grounded local ETA calculation. Log in against the live Node/Mongo backend with GEMINI_API_KEY configured for Google Gemini AI.",
      suggestedQuestions: localContext.suggestedQuestions,
      focusTripId: localContext.focusTripId,
      focusBookingId: localContext.focusBookingId,
    };
  }

  const { data } = await api.post("/ai/chat", {
    message,
    tripId: tripId || undefined,
    bookingId: bookingId || undefined,
    mandiId: mandiId || undefined,
  });
  return data.data;
}

export async function reportTripDelay(tripId, { reason, delayMinutes = 20 }) {
  const { data } = await api.post(`/ai/trips/${tripId}/report-delay`, {
    reason,
    delayMinutes: Number(delayMinutes) || 20,
  });
  return data.data;
}
