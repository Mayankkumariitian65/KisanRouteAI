import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Clock, MapPin, Navigation, Truck } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { demoSimulateTripProgress } from "../../services/demoStore";
import { connectSocket } from "../../services/socket";
import { fetchTrips } from "../../services/vehicleService";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatDate";

export function TrackVehicle() {
  const { isDemoMode } = useAuth();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const socket = isDemoMode ? null : connectSocket();

    fetchTrips({ limit: 20 })
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setTrips(list);
        if (socket) {
          list.forEach((t) => {
            if (!["completed", "cancelled"].includes(t.status)) {
              socket.emit("trip:join", t._id);
            }
          });
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load trip tracking data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const handleTripUpdated = (payload) => {
      setTrips((prev) =>
        prev.map((t) =>
          t._id === payload.tripId
            ? {
                ...t,
                status: payload.status || t.status,
                checkpoints: payload.checkpoints || t.checkpoints,
                currentCoordinates: payload.currentCoordinates || t.currentCoordinates,
              }
            : t,
        ),
      );
    };

    if (socket) {
      socket.on("trip:updated", handleTripUpdated);
    }

    return () => {
      active = false;
      if (socket) {
        socket.off("trip:updated", handleTripUpdated);
      }
    };
  }, [isDemoMode]);

  const handleSimulateRoute = (tripId) => {
    const updated = demoSimulateTripProgress(tripId);
    if (updated) {
      setTrips((prev) => prev.map((t) => (t._id === tripId ? updated : t)));
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Track Vehicle — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Track Assigned Trips</h1>
          <p style={{ margin: 0 }}>
            {isDemoMode
              ? "Simulated route checkpoints and distance-based ETA estimates for Round 1 demo."
              : "Checkpoints reported by drivers and distance-based ETA estimates (estimates only)."}
          </p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : trips.length === 0 ? (
        <div className="kr-empty-state">
          <p>No active or past trips assigned to your bookings yet.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          {trips.map((trip) => (
            <article key={trip._id} className="kr-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
                <div>
                  <span style={{ fontSize: "0.82rem", color: "var(--color-primary)", fontWeight: 700 }}>
                    {trip.tripCode} • {trip.booking?.bookingCode || ""}
                  </span>
                  <h3 style={{ margin: "0.15rem 0 0" }}>
                    {trip.originAddress} &rarr; {trip.destinationAddress}
                  </h3>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[trip.status] || "neutral"}`}>
                    {trip.status.replace(/_/g, " ")}
                  </span>
                  {isDemoMode && !["completed", "cancelled"].includes(trip.status) ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleSimulateRoute(trip._id)}
                    >
                      <Navigation size={14} /> Simulate Route Step
                    </Button>
                  ) : null}
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem", fontSize: "0.9rem", color: "var(--color-muted)", marginBottom: "1rem" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <Truck size={16} /> {trip.vehicle?.registrationNumber} • Driver: {trip.driver?.name} ({trip.driver?.phone})
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                  <Clock size={16} /> Est. Transit: ~{trip.estimatedMinutes || 0} min
                  {trip.etaTimestamp ? ` (Est. Arrival ${formatDateTime(trip.etaTimestamp)})` : ""}
                </span>
                {trip.currentCoordinates?.lat ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
                    <MapPin size={16} /> {isDemoMode ? "Simulated GPS" : "Last GPS"}: {trip.currentCoordinates.lat.toFixed(4)}, {trip.currentCoordinates.lng.toFixed(4)}
                  </span>
                ) : null}
              </div>

              {trip.checkpoints?.length ? (
                <div style={{ borderTop: "1px solid var(--color-border)", paddingTop: "0.85rem" }}>
                  <strong style={{ fontSize: "0.85rem", color: "var(--color-forest)" }}>
                    Driver Checkpoints
                  </strong>
                  <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.2rem", fontSize: "0.88rem", color: "var(--color-muted)" }}>
                    {trip.checkpoints.map((cp, idx) => (
                      <li key={idx}>
                        <strong>{cp.label}</strong> — {formatDateTime(cp.timestamp)}
                        {cp.note ? ` (${cp.note})` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export default TrackVehicle;
