// Distance and ETA estimation utility.
// Always returns estimated values clearly flagged with isEstimate: true.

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
    return 18; // Reasonable intra-district rural-to-mandi estimate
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
  const travelMinutes = Math.round((safeDistance / avgSpeedKmph) * 60) + 10; // +10 min loading buffer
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

module.exports = {
  estimateDistanceKm,
  calculateEtaEstimate,
  resolveDistrictCoordinates,
};
