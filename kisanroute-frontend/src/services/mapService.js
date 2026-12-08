// Modular map provider configuration (defaults to OpenStreetMap + OSRM).
// Paid providers (Google Maps / Mapbox) can be wired via VITE_MAP_PROVIDER & VITE_MAP_API_KEY.

export const MAP_PROVIDER = import.meta.env.VITE_MAP_PROVIDER || "osm";

export const TILE_LAYERS = {
  osm: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19,
  },
};

export const BIHAR_CENTER = { lat: 25.5941, lng: 85.1376 };

// Reference district coordinates used strictly when exact pickup GPS is omitted (labeled explicitly as district center).
export const DISTRICT_CENTER_COORDS = {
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

export function resolveDistrictCoords(district) {
  if (!district) return null;
  return DISTRICT_CENTER_COORDS[String(district).trim().toLowerCase()] || null;
}

export async function fetchOsrmRoute(from, to, signal) {
  if (
    !from ||
    !to ||
    typeof from.lat !== "number" ||
    typeof from.lng !== "number" ||
    typeof to.lat !== "number" ||
    typeof to.lng !== "number"
  ) {
    return null;
  }

  const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  if (signal) {
    signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = await res.json();
    const route = json?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) return null;

    return {
      coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: Math.round((route.distance / 1000) * 10) / 10,
      durationMinutes: Math.round(route.duration / 60),
      source: "osrm",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function requestUserLocation() {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation is not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
      },
      (err) => {
        reject(new Error(err.message || "Location permission was denied."));
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  });
}
