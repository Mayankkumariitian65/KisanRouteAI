const { GoogleGenerativeAI } = require("@google/generative-ai");
const { env } = require("../config/env");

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

  if (
    !env.geminiApiKey ||
    env.geminiApiKey === "your_gemini_api_key"
  ) {
    return fallback;
  }

  try {
    const genAI = new GoogleGenerativeAI(env.geminiApiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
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

    const result = await model.generateContent(prompt);
    const text = result?.response?.text() || "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        provider: "gemini",
        isAiGenerated: true,
        recommendedSlot: parsed.recommendedSlot || fallback.recommendedSlot,
        vehicleRecommendation: parsed.vehicleRecommendation || fallback.vehicleRecommendation,
        queueTip: parsed.queueTip || fallback.queueTip,
        packingTip: parsed.packingTip || fallback.packingTip,
        bulkSuggestion: parsed.bulkSuggestion || fallback.bulkSuggestion,
      };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

module.exports = {
  getTransportAdvice,
};
