import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, Route, Search } from "lucide-react";
import {
  BIHAR_CENTER,
  fetchOsrmRoute,
  requestUserLocation,
  resolveDistrictCoords,
  TILE_LAYERS,
} from "../../services/mapService";
import Button from "./Button";

function createCircleIcon(color, label) {
  return L.divIcon({
    className: "kr-map-pin",
    html: `<span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:${color};color:#fff;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);font-weight:800;font-size:11px;font-family:Inter,sans-serif;">${label}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function LogisticsMap({
  mandis = [],
  bookings = [],
  vehicles = [],
  title = "Regional Logistics & Mandi Map",
  height = 380,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const routeLayerRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({
    mandis: true,
    pickups: true,
    vehicles: true,
  });
  const [userPos, setUserPos] = useState(null);
  const [geoStatus, setGeoStatus] = useState("");
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [routeSummary, setRouteSummary] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleMandis = useMemo(() => {
    if (!filters.mandis) return [];
    return mandis.filter((m) => {
      if (
        typeof m?.coordinates?.lat !== "number" ||
        typeof m?.coordinates?.lng !== "number"
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        m.name?.toLowerCase().includes(normalizedQuery) ||
        m.district?.toLowerCase().includes(normalizedQuery) ||
        m.code?.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [mandis, filters.mandis, normalizedQuery]);

  const visibleBookings = useMemo(() => {
    if (!filters.pickups) return [];
    return bookings
      .map((b) => {
        const exact =
          typeof b?.pickupCoordinates?.lat === "number" &&
          typeof b?.pickupCoordinates?.lng === "number";
        const coords = exact
          ? b.pickupCoordinates
          : resolveDistrictCoords(b.pickupDistrict);
        if (!coords) return null;
        return { ...b, resolvedCoords: coords, isExactPickup: exact };
      })
      .filter(Boolean)
      .filter((b) => {
        if (!normalizedQuery) return true;
        return (
          b.bookingCode?.toLowerCase().includes(normalizedQuery) ||
          b.pickupDistrict?.toLowerCase().includes(normalizedQuery) ||
          b.cropType?.toLowerCase().includes(normalizedQuery) ||
          b.mandi?.name?.toLowerCase().includes(normalizedQuery)
        );
      });
  }, [bookings, filters.pickups, normalizedQuery]);

  const visibleVehicles = useMemo(() => {
    if (!filters.vehicles) return [];
    return vehicles
      .filter(
        (v) =>
          typeof v?.currentLocation?.lat === "number" &&
          typeof v?.currentLocation?.lng === "number",
      )
      .filter((v) => {
        if (!normalizedQuery) return true;
        return (
          v.registrationNumber?.toLowerCase().includes(normalizedQuery) ||
          v.baseDistrict?.toLowerCase().includes(normalizedQuery)
        );
      });
  }, [vehicles, filters.vehicles, normalizedQuery]);

  // Initialize Leaflet map instance once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const map = L.map(containerRef.current, {
      center: [BIHAR_CENTER.lat, BIHAR_CENTER.lng],
      zoom: 8,
      scrollWheelZoom: false,
    });

    const tile = TILE_LAYERS.osm;
    L.tileLayer(tile.url, {
      attribution: tile.attribution,
      maxZoom: tile.maxZoom,
    }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Render markers cleanly whenever filtered data changes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = [];

    visibleMandis.forEach((m) => {
      const { lat, lng } = m.coordinates;
      bounds.push([lat, lng]);
      const crops = (m.supportedCrops || []).slice(0, 4).join(", ");
      const marker = L.marker([lat, lng], {
        icon: createCircleIcon("#0B1F16", "M"),
      });
      marker.bindPopup(
        `<strong>${escapeHtml(m.name)}</strong><br/>District: ${escapeHtml(m.district)}<br/>Gates: ${m.gateCount || 2}<br/>${crops ? `Crops: ${escapeHtml(crops)}` : ""}`,
      );
      marker.addTo(group);
    });

    visibleBookings.forEach((b) => {
      const { lat, lng } = b.resolvedCoords;
      bounds.push([lat, lng]);
      const marker = L.marker([lat, lng], {
        icon: createCircleIcon("#176B3A", "P"),
      });
      marker.bindPopup(
        `<strong>Booking ${escapeHtml(b.bookingCode || "")}</strong><br/>Crop: ${escapeHtml(b.cropType)} (${b.quantityKg} kg)<br/>Status: ${escapeHtml(b.status)}<br/><em>${b.isExactPickup ? "Pinned pickup coordinates" : `${escapeHtml(b.pickupDistrict)} district center (exact GPS not pinned)`}</em>`,
      );
      marker.addTo(group);
    });

    visibleVehicles.forEach((v) => {
      const { lat, lng, address } = v.currentLocation;
      bounds.push([lat, lng]);
      const marker = L.marker([lat, lng], {
        icon: createCircleIcon("#153B28", "V"),
      });
      marker.bindPopup(
        `<strong>Vehicle ${escapeHtml(v.registrationNumber)}</strong><br/>Status: ${escapeHtml(v.status)}<br/>${address ? `Area: ${escapeHtml(address)}<br/>` : ""}Reported coords: ${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      );
      marker.addTo(group);
    });

    if (userPos) {
      bounds.push([userPos.lat, userPos.lng]);
      const marker = L.marker([userPos.lat, userPos.lng], {
        icon: createCircleIcon("#2563EB", "U"),
      });
      marker.bindPopup("<strong>Your Current Location</strong>");
      marker.addTo(group);
    }

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 11 });
    }
  }, [visibleMandis, visibleBookings, visibleVehicles, userPos]);

  // Draw OSRM route when a booking with valid origin + destination mandi coordinates is selected
  useEffect(() => {
    const routeLayer = routeLayerRef.current;
    if (!routeLayer) return undefined;

    routeLayer.clearLayers();
    if (!selectedBookingId) {
      return undefined;
    }

    const booking = visibleBookings.find((b) => b._id === selectedBookingId);
    const mandiCoords = booking?.mandi?.coordinates;
    if (
      !booking ||
      typeof mandiCoords?.lat !== "number" ||
      typeof mandiCoords?.lng !== "number"
    ) {
      return undefined;
    }

    const controller = new AbortController();

    fetchOsrmRoute(booking.resolvedCoords, mandiCoords, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res?.coordinates?.length) {
          L.polyline(res.coordinates, {
            color: "#176B3A",
            weight: 4,
            opacity: 0.88,
          }).addTo(routeLayer);
          setRouteSummary({
            distanceKm: res.distanceKm,
            durationMinutes: res.durationMinutes,
            bookingCode: booking.bookingCode,
            mandiName: booking.mandi.name,
            mode: "osrm",
          });
        } else {
          // Straight corridor line fallback clearly labeled as direct reference
          L.polyline(
            [
              [booking.resolvedCoords.lat, booking.resolvedCoords.lng],
              [mandiCoords.lat, mandiCoords.lng],
            ],
            { color: "#176B3A", weight: 3, dashArray: "6 6" },
          ).addTo(routeLayer);
          setRouteSummary({
            distanceKm: booking.distanceKm || null,
            durationMinutes: null,
            bookingCode: booking.bookingCode,
            mandiName: booking.mandi.name,
            mode: "corridor",
          });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setRouteLoading(false);
      });

    return () => controller.abort();
  }, [selectedBookingId, visibleBookings]);

  const handleUseLocation = async () => {
    setGeoStatus("Requesting browser location...");
    try {
      const coords = await requestUserLocation();
      setUserPos(coords);
      setGeoStatus("Location pinned on map.");
    } catch (err) {
      setGeoStatus(err.message || "Location unavailable.");
    }
  };

  const vehiclesWithoutCoords = vehicles.filter(
    (v) =>
      typeof v?.currentLocation?.lat !== "number" ||
      typeof v?.currentLocation?.lng !== "number",
  ).length;

  return (
    <article className="kr-card">
      <div className="kr-page-header" style={{ marginBottom: "1rem" }}>
        <div>
          <h3 style={{ marginBottom: "0.2rem" }}>{title}</h3>
          <p style={{ marginBottom: 0, fontSize: "0.84rem" }}>
            OpenStreetMap view of mandis, pickup corridors, and authorized reported vehicle coordinates.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={handleUseLocation}>
          <LocateFixed size={15} /> Use My Location
        </Button>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem",
          alignItems: "center",
          marginBottom: "0.9rem",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Search
            size={15}
            aria-hidden="true"
            style={{
              position: "absolute",
              left: "0.75rem",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--color-muted)",
            }}
          />
          <input
            type="search"
            aria-label="Search mandis, districts, or vehicles"
            className="kr-input"
            style={{ paddingLeft: "2.2rem", minHeight: "38px" }}
            placeholder="Search mandi, district, booking..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", fontSize: "0.84rem" }}>
          {[
            { key: "mandis", label: `Mandis (${visibleMandis.length})`, color: "#0B1F16" },
            { key: "pickups", label: `Pickups (${visibleBookings.length})`, color: "#176B3A" },
            { key: "vehicles", label: `Vehicles (${visibleVehicles.length})`, color: "#153B28" },
          ].map((f) => (
            <label
              key={f.key}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.35rem",
                cursor: "pointer",
                padding: "0.3rem 0.65rem",
                borderRadius: "999px",
                background: "var(--color-tint)",
                border: "1px solid var(--color-border)",
              }}
            >
              <input
                type="checkbox"
                checked={filters[f.key]}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, [f.key]: e.target.checked }))
                }
              />
              <span>{f.label}</span>
            </label>
          ))}
        </div>

        {visibleBookings.length > 0 ? (
          <select
            aria-label="Draw route for booking"
            className="kr-select"
            style={{ width: "auto", minHeight: "38px" }}
            value={selectedBookingId}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedBookingId(val);
              if (val) {
                setRouteLoading(true);
              } else {
                setRouteSummary(null);
              }
            }}
          >
            <option value="">Select booking route...</option>
            {visibleBookings.map((b) => (
              <option key={b._id} value={b._id}>
                {b.bookingCode || "Booking"} ({b.pickupDistrict} &rarr; {b.mandi?.name || "Mandi"})
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {geoStatus ? (
        <p style={{ fontSize: "0.82rem", marginBottom: "0.65rem", color: "var(--color-primary)" }}>
          {geoStatus}
        </p>
      ) : null}

      {routeLoading ? (
        <p style={{ fontSize: "0.82rem", marginBottom: "0.65rem" }}>Loading route...</p>
      ) : routeSummary ? (
        <div className="kr-alert kr-alert--info" style={{ padding: "0.6rem 0.9rem", marginBottom: "0.75rem" }}>
          <Route size={16} aria-hidden="true" />
          <span>
            Route for <strong>{routeSummary.bookingCode}</strong> &rarr; {routeSummary.mandiName}:{" "}
            {routeSummary.distanceKm ? `${routeSummary.distanceKm} km` : "Distance unavailable"}
            {routeSummary.durationMinutes ? ` (~${routeSummary.durationMinutes} min via OSRM)` : " (direct reference line)"}
          </span>
        </div>
      ) : null}

      <div
        ref={containerRef}
        style={{
          height: `${height}px`,
          width: "100%",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--color-border)",
          overflow: "hidden",
          zIndex: 1,
        }}
      />

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "0.5rem",
          marginTop: "0.65rem",
          fontSize: "0.8rem",
          color: "var(--color-muted)",
        }}
      >
        <span>Markers: M = Mandi, P = Pickup area, V = Vehicle with reported GPS</span>
        {vehiclesWithoutCoords > 0 ? (
          <span>
            {vehiclesWithoutCoords} vehicle(s) omitted from map (no GPS coordinates reported)
          </span>
        ) : null}
      </div>
    </article>
  );
}

export default LogisticsMap;
