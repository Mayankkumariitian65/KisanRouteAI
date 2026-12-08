const { GoogleGenerativeAI } = require("@google/generative-ai");
const { env } = require("../config/env");
const { getDbStatus } = require("../config/db");
const ApiError = require("../utils/ApiError");
const {
  ROLE_SUGGESTED_QUESTIONS,
  buildRoleOperationalContext,
} = require("./etaService");

const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.0-flash"];
const PLACEHOLDER_KEYS = new Set(["your_gemini_api_key", "replace_with_gemini_api_key", ""]);

function isGeminiConfigured() {
  const key = (env.geminiApiKey || "").trim();
  return Boolean(key) && !PLACEHOLDER_KEYS.has(key) && !key.startsWith("your_");
}

function getAiStatusSnapshot(user) {
  const dbStatus = getDbStatus();
  const configured = isGeminiConfigured();
  const role = user?.role || "farmer";

  return {
    geminiConfigured: configured,
    primaryModel: GEMINI_MODELS[0],
    databaseStatus: dbStatus,
    role,
    suggestedQuestions: ROLE_SUGGESTED_QUESTIONS[role] || ROLE_SUGGESTED_QUESTIONS.farmer,
    capabilities: [
      "smart_eta_analysis",
      "queue_congestion_insights",
      "role_based_logistics_assistant",
    ],
    message: configured
      ? "Gemini AI service is configured and ready for authenticated requests."
      : "GEMINI_API_KEY is not configured in backend .env; grounded ETA engine remains active.",
  };
}

async function generateWithGemini(prompt) {
  if (!isGeminiConfigured()) {
    return {
      ok: false,
      code: "AI_NOT_CONFIGURED",
      reason: "GEMINI_API_KEY is not set to a valid Google Gemini API key in backend .env.",
      model: null,
      text: "",
    };
  }

  const genAI = new GoogleGenerativeAI(env.geminiApiKey);
  let lastError = null;

  for (const modelName of GEMINI_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await Promise.race([
        model.generateContent(prompt),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Gemini request timed out after 14s.")), 14000),
        ),
      ]);
      const text = result?.response?.text() || "";
      if (text.trim()) {
        return { ok: true, model: modelName, text: text.trim() };
      }
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.response?.status;
      if (status === 401 || status === 403 || String(err?.message || "").includes("API_KEY_INVALID")) {
        return {
          ok: false,
          code: "AI_AUTH_ERROR",
          reason: "Gemini API key was rejected by Google AI Studio (401/403).",
          model: modelName,
          text: "",
        };
      }
      if (status === 429 || String(err?.message || "").toLowerCase().includes("quota")) {
        return {
          ok: false,
          code: "AI_RATE_LIMITED",
          reason: "Gemini API rate limit or quota exceeded (429). Please retry shortly.",
          model: modelName,
          text: "",
        };
      }
    }
  }

  return {
    ok: false,
    code: "AI_UPSTREAM_ERROR",
    reason: lastError?.message || "Gemini service could not return a valid response.",
    model: GEMINI_MODELS[0],
    text: "",
  };
}

function buildDeterministicAdvice({ cropType, quantityKg, mandiName, district, waitingCount = 0 }) {
  const perishableCrops = ["tomato", "potato", "onion", "vegetables", "cauliflower", "brinjal", "mango", "banana"];
  const isPerishable = perishableCrops.some((c) =>
    (cropType || "").toLowerCase().includes(c),
  );

  const recommendedSlot = isPerishable ? "05:30 - 07:30 (Early Morning)" : "08:00 - 11:00 (Morning)";
  const vehicleRecommendation =
    quantityKg <= 1000
      ? "Pickup Van or Tempo (up to 1,200 kg)"
      : quantityKg <= 3000
        ? "Mini Truck (1.5 - 3.5 Tons)"
        : "Full Truck or Bulk Group Pool";

  const bulkSuggestion =
    quantityKg < 1500
      ? "Joining a Bulk Transport Group in your district can reduce per-kg freight cost by ~20%."
      : "Your load size is well suited for dedicated transport.";

  return {
    provider: "heuristic",
    isAiGenerated: false,
    recommendedSlot,
    vehicleRecommendation,
    queueTip:
      waitingCount > 10
        ? `${waitingCount} vehicles are currently waiting at ${mandiName || "the mandi"}. Book a verified Delivery Slot to reduce gate wait time.`
        : `Gate load at ${mandiName || "the mandi"} is manageable (${waitingCount} waiting).`,
    packingTip: isPerishable
      ? `For ${cropType} from ${district || "your area"}, prefer ventilated crates and early-morning dispatch to preserve freshness.`
      : `Keep ${cropType} in dry, moisture-sealed sacks and confirm weighbridge token at arrival.`,
    bulkSuggestion,
  };
}

async function getTransportAdvice({ cropType, quantityKg, mandiName, district, waitingCount = 0 }) {
  const fallback = buildDeterministicAdvice({
    cropType,
    quantityKg,
    mandiName,
    district,
    waitingCount,
  });

  if (!isGeminiConfigured()) {
    return fallback;
  }

  const prompt = [
    "You are KisanRoute AI logistics advisor for Bihar agricultural mandis.",
    `Crop: ${cropType}`,
    `Quantity: ${quantityKg} kg`,
    `District: ${district}`,
    `Destination Mandi: ${mandiName}`,
    `Current waiting queue count: ${waitingCount}`,
    "Return concise JSON with keys: recommendedSlot, vehicleRecommendation, queueTip, packingTip, bulkSuggestion.",
    "Do not invent guaranteed mandi prices or exact arrival times.",
  ].join("\n");

  const aiResult = await generateWithGemini(prompt);
  if (!aiResult.ok) {
    return { ...fallback, aiNotice: aiResult.reason };
  }

  const jsonMatch = aiResult.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      provider: "gemini",
      model: aiResult.model,
      isAiGenerated: true,
      recommendedSlot: parsed.recommendedSlot || fallback.recommendedSlot,
      vehicleRecommendation: parsed.vehicleRecommendation || fallback.vehicleRecommendation,
      queueTip: parsed.queueTip || fallback.queueTip,
      packingTip: parsed.packingTip || fallback.packingTip,
      bulkSuggestion: parsed.bulkSuggestion || fallback.bulkSuggestion,
    };
  } catch {
    return fallback;
  }
}

function buildGroundedFallbackAnswer(context) {
  const { smartEta, queueMetrics, roleSummary } = context;

  const etaLine = smartEta.hasActiveRecord
    ? `${smartEta.statusSummary} Grounded Smart ETA: ~${smartEta.totalEstimatedMinutes} min total (${smartEta.transitMinutesRemaining ?? 0} min transit + ${smartEta.queueWaitMinutes ?? 0} min queue wait).`
    : smartEta.statusSummary;

  const delayExplanation =
    smartEta.delayReasons?.length > 0
      ? smartEta.delayReasons.join(" ")
      : "No recorded dispatch delays or overdue checkpoints found in active records.";

  const queueInsights = queueMetrics
    ? `${context.focusMandiName || "Mandi"} queue load is ${queueMetrics.congestionLevel} (${queueMetrics.waitingCount} waiting across ${queueMetrics.gateCount} gates; est. wait ~${queueMetrics.estimatedWaitMinutes} min).`
    : "No active mandi queue board selected for queue insight lookup.";

  return {
    reply: `${etaLine}\n\n${delayExplanation}`,
    etaSummary: smartEta,
    delayExplanation,
    queueInsights,
    suggestions: smartEta.nextSteps || [],
    roleSummary,
  };
}

async function askRoleAssistant({ user, message, tripId = null, bookingId = null, mandiId = null }) {
  if (getDbStatus() !== "connected") {
    throw new ApiError(
      503,
      "Database is not connected (standby mode). Connect MongoDB Atlas to run AI queries against live records.",
    );
  }

  const context = await buildRoleOperationalContext({ user, tripId, bookingId, mandiId });
  const deterministic = buildGroundedFallbackAnswer(context);

  const sanitizedContextForAi = {
    role: context.role,
    focusMandiName: context.focusMandiName,
    queueMetrics: context.queueMetrics,
    smartEta: {
      hasActiveRecord: context.smartEta.hasActiveRecord,
      referenceCode: context.smartEta.referenceCode,
      referenceType: context.smartEta.referenceType,
      status: context.smartEta.status,
      distanceKm: context.smartEta.distanceKm,
      transitMinutesRemaining: context.smartEta.transitMinutesRemaining,
      queueWaitMinutes: context.smartEta.queueWaitMinutes,
      totalEstimatedMinutes: context.smartEta.totalEstimatedMinutes,
      isApproximate: context.smartEta.isApproximate,
      dataConfidence: context.smartEta.dataConfidence,
      statusSummary: context.smartEta.statusSummary,
      delayReasons: context.smartEta.delayReasons,
      missingFields: context.smartEta.missingFields,
      nextSteps: context.smartEta.nextSteps,
    },
    roleSummary: context.roleSummary,
  };

  const prompt = [
    "You are KisanRoute AI Smart Logistics & ETA Assistant.",
    "STRICT GROUNDING RULES:",
    "1. Rely ONLY on the verified JSON operational context provided below.",
    "2. NEVER invent GPS coordinates, road traffic incidents, exact arrival promises, or unrecorded bookings/trips/prices.",
    "3. If missingFields includes telemetry or trip assignment, state clearly that ETA is approximate or based on distance heuristic.",
    "4. Tailor advice directly to the user's role.",
    "",
    `USER QUESTION (${context.role}): ${message}`,
    "",
    "VERIFIED APPLICATION CONTEXT (No PII):",
    JSON.stringify(sanitizedContextForAi, null, 2),
    "",
    'Respond ONLY with valid JSON containing keys: "reply" (concise helpful answer, 2-4 sentences), "delayExplanation" (string), "queueInsights" (string), "suggestions" (array of 2-3 short actionable strings).',
  ].join("\n");

  const aiResult = await generateWithGemini(prompt);

  if (!aiResult.ok) {
    return {
      ...deterministic,
      provider: "grounded_fallback",
      model: null,
      isAiGenerated: false,
      aiCode: aiResult.code,
      aiNotice: aiResult.reason,
      suggestedQuestions: context.suggestedQuestions,
      focusTripId: context.focusTripId,
      focusBookingId: context.focusBookingId,
    };
  }

  try {
    const jsonMatch = aiResult.text.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { reply: aiResult.text };
    return {
      reply: parsed.reply || deterministic.reply,
      etaSummary: context.smartEta,
      delayExplanation: parsed.delayExplanation || deterministic.delayExplanation,
      queueInsights: parsed.queueInsights || deterministic.queueInsights,
      suggestions:
        Array.isArray(parsed.suggestions) && parsed.suggestions.length > 0
          ? parsed.suggestions
          : deterministic.suggestions,
      roleSummary: context.roleSummary,
      provider: "gemini",
      model: aiResult.model,
      isAiGenerated: true,
      aiCode: "OK",
      aiNotice: null,
      suggestedQuestions: context.suggestedQuestions,
      focusTripId: context.focusTripId,
      focusBookingId: context.focusBookingId,
    };
  } catch {
    return {
      ...deterministic,
      reply: aiResult.text || deterministic.reply,
      provider: "gemini",
      model: aiResult.model,
      isAiGenerated: true,
      aiCode: "OK",
      aiNotice: null,
      suggestedQuestions: context.suggestedQuestions,
      focusTripId: context.focusTripId,
      focusBookingId: context.focusBookingId,
    };
  }
}

module.exports = {
  isGeminiConfigured,
  getAiStatusSnapshot,
  getTransportAdvice,
  askRoleAssistant,
};
