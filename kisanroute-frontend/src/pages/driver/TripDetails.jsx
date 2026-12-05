import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams } from "react-router-dom";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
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
  const [trip, setTrip] = useState(null);
  const [etaEstimate, setEtaEstimate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [coords, setCoords] = useState({ lat: "25.5941", lng: "85.1376" });

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchTripById(id);
      setTrip(res.data);
      setEtaEstimate(res.etaEstimate || null);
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
    fetchTripById(id)
      .then((res) => {
        if (!active) return;
        setTrip(res.data);
        setEtaEstimate(res.etaEstimate || null);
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
                      {cp.label} — {formatDateTime(cp.timestamp)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </PageTransition>
  );
}

export default TripDetails;
