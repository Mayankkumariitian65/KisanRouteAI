import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import SmartEtaCard from "../../components/ai/SmartEtaCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchSmartEta, reportTripDelay } from "../../services/aiService";
import {
  fetchTripById,
  updateTripLocation,
  updateTripStatus,
} from "../../services/vehicleService";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatDate";

const DRIVER_NEXT_STATUSES = [
  "en_route_pickup",
  "loaded",
  "in_transit",
  "arrived_mandi",
  "completed",
];

export function TripDetails() {
  const { id } = useParams();
  const { isDemoMode } = useAuth();
  const [trip, setTrip] = useState(null);
  const [etaEstimate, setEtaEstimate] = useState(null);
  const [etaContext, setEtaContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [delayReason, setDelayReason] = useState("");
  const [delayMinutes, setDelayMinutes] = useState(20);
  const [reportingDelay, setReportingDelay] = useState(false);
  const [coords, setCoords] = useState({ lat: "25.5941", lng: "85.1376" });

  const load = useCallback(async () => {
    setError("");
    try {
      const [res, smartData] = await Promise.all([
        fetchTripById(id),
        fetchSmartEta({ tripId: id, role: "driver" }).catch(() => null),
      ]);
      setTrip(res.data);
      setEtaEstimate(res.etaEstimate || null);
      setEtaContext(smartData);
      if (res.data?.currentCoordinates?.lat) {
        setCoords({
          lat: String(res.data.currentCoordinates.lat),
          lng: String(res.data.currentCoordinates.lng),
        });
      }
    } catch (err) {
      setError(err.message || "Failed to load trip details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchTripById(id),
      fetchSmartEta({ tripId: id, role: "driver" }).catch(() => null),
    ])
      .then(([res, smartData]) => {
        if (!active) return;
        setTrip(res.data);
        setEtaEstimate(res.etaEstimate || null);
        setEtaContext(smartData);
        if (res.data?.currentCoordinates?.lat) {
          setCoords({
            lat: String(res.data.currentCoordinates.lat),
            lng: String(res.data.currentCoordinates.lng),
          });
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load trip details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleStatusUpdate = async (status) => {
    setError("");
    setMessage("");
    try {
      const updated = await updateTripStatus(id, { status, note });
      setTrip(updated);
      setNote("");
      setMessage(`Trip status updated to ${status.replace(/_/g, " ")}.`);
    } catch (err) {
      setError(err.message || "Unable to update trip status.");
    }
  };

  const handleLocationSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      await updateTripLocation(id, {
        lat: Number(coords.lat),
        lng: Number(coords.lng),
      });
      setMessage("Location updated.");
      await load();
    } catch (err) {
      setError(err.message || "Unable to update coordinates.");
    }
  };

  const handleDelaySubmit = async (e) => {
    e.preventDefault();
    if (!delayReason.trim()) return;
    setError("");
    setMessage("");
    setReportingDelay(true);
    try {
      if (isDemoMode) {
        await updateTripStatus(id, {
          status: trip?.status || "in_transit",
          note: `DELAY (+${delayMinutes}m): ${delayReason.trim()}`,
        });
      } else {
        await reportTripDelay(id, {
          reason: delayReason.trim(),
          delayMinutes: Number(delayMinutes) || 20,
        });
      }
      setDelayReason("");
      setMessage(`Delay notice (+${delayMinutes} mins) logged and sent.`);
      await load();
    } catch (err) {
      setError(err.message || "Unable to report delay.");
    } finally {
      setReportingDelay(false);
    }
  };

  if (loading) return <Loader rows={4} />;

  return (
    <PageTransition>
      <Helmet>
        <title>Trip Details — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>
            Trip {trip?.tripCode}
          </h1>
          <p style={{ margin: 0 }}>
            {trip?.originAddress} &rarr; {trip?.destinationAddress}
          </p>
        </div>
        {trip ? (
          <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[trip.status] || "neutral"}`}>
            {trip.status.replace(/_/g, " ")}
          </span>
        ) : null}
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}
      {message ? <div className="kr-alert kr-alert--success" role="status">{message}</div> : null}

      {trip ? (
        <div style={{ display: "grid", gap: "1.25rem" }}>
          <SmartEtaCard etaContext={etaContext} assistantPath="/driver/assistant" />

          <div className="kr-grid-2">
          <div className="kr-card">
            <h3>Update Trip Milestone</h3>
            {etaEstimate ? (
              <p style={{ fontSize: "0.88rem" }}>
                Est. Distance: {etaEstimate.distanceKm} km • Est. Duration: ~{etaEstimate.estimatedMinutes} min (estimate)
              </p>
            ) : null}
            <div className="kr-field">
              <label className="kr-label" htmlFor="tr-note">Checkpoint Note (Optional)</label>
              <input
                id="tr-note"
                type="text"
                className="kr-input"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Loaded sacks at village gate"
              />
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
              {DRIVER_NEXT_STATUSES.map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={trip.status === st ? "lime" : "secondary"}
                  onClick={() => handleStatusUpdate(st)}
                >
                  {st.replace(/_/g, " ")}
                </Button>
              ))}
            </div>
          </div>

          <div className="kr-card">
            <h3>Update GPS Coordinates</h3>
            <form onSubmit={handleLocationSubmit}>
              <div className="kr-form-grid">
                <div className="kr-field">
                  <label className="kr-label" htmlFor="tr-lat">Latitude</label>
                  <input
                    id="tr-lat"
                    type="number"
                    step="0.0001"
                    className="kr-input"
                    value={coords.lat}
                    onChange={(e) => setCoords({ ...coords, lat: e.target.value })}
                    required
                  />
                </div>
                <div className="kr-field">
                  <label className="kr-label" htmlFor="tr-lng">Longitude</label>
                  <input
                    id="tr-lng"
                    type="number"
                    step="0.0001"
                    className="kr-input"
                    value={coords.lng}
                    onChange={(e) => setCoords({ ...coords, lng: e.target.value })}
                    required
                  />
                </div>
              </div>
              <Button type="submit" size="sm">Broadcast Location</Button>
            </form>

            {trip.checkpoints?.length ? (
              <div style={{ marginTop: "1.25rem", borderTop: "1px solid var(--color-border)", paddingTop: "0.85rem" }}>
                <strong>Checkpoint Log</strong>
                <ul style={{ margin: "0.5rem 0 0", paddingLeft: "1.1rem", fontSize: "0.86rem", color: "var(--color-muted)" }}>
                  {trip.checkpoints.map((cp, idx) => (
                    <li key={idx}>
                      {cp.label} {cp.note ? `— ${cp.note}` : ""} — {formatDateTime(cp.timestamp)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {!["completed", "cancelled"].includes(trip.status) ? (
              <form
                onSubmit={handleDelaySubmit}
                style={{
                  marginTop: "1.25rem",
                  borderTop: "1px solid var(--color-border)",
                  paddingTop: "1rem",
                }}
              >
                <strong style={{ display: "flex", alignItems: "center", gap: "0.4rem", marginBottom: "0.65rem", fontSize: "0.94rem", color: "var(--color-forest)" }}>
                  <AlertTriangle size={16} color="var(--color-primary)" aria-hidden="true" />
                  Report Delay &amp; Update ETA
                </strong>
                <div className="kr-form-grid">
                  <div className="kr-field">
                    <label className="kr-label" htmlFor="tr-delay-reason">Delay Reason</label>
                    <input
                      id="tr-delay-reason"
                      type="text"
                      className="kr-input"
                      value={delayReason}
                      onChange={(e) => setDelayReason(e.target.value)}
                      placeholder="e.g. Highway diversion near gate"
                      minLength={3}
                      maxLength={300}
                      required
                    />
                  </div>
                  <div className="kr-field">
                    <label className="kr-label" htmlFor="tr-delay-mins">Est. Delay (mins)</label>
                    <input
                      id="tr-delay-mins"
                      type="number"
                      className="kr-input"
                      min={5}
                      max={360}
                      value={delayMinutes}
                      onChange={(e) => setDelayMinutes(Number(e.target.value))}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" size="sm" variant="secondary" loading={reportingDelay}>
                  Report Delay
                </Button>
              </form>
            ) : null}
          </div>
          </div>
        </div>
      ) : null}
    </PageTransition>
  );
}

export default TripDetails;
