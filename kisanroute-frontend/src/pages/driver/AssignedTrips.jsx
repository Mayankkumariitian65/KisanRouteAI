import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchTrips } from "../../services/vehicleService";
import { STATUS_BADGE_MAP } from "../../utils/constants";

export function AssignedTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchTrips({ limit: 40 })
      .then((res) => setTrips(res.data || []))
      .catch((err) => setError(err.message || "Failed to load assigned trips."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageTransition>
      <Helmet>
        <title>Assigned Trips — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Assigned Trips</h1>
          <p style={{ margin: 0 }}>Select any trip to update status checkpoints and coordinates.</p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : trips.length === 0 ? (
        <div className="kr-empty-state">
          <p>No trips assigned yet.</p>
        </div>
      ) : (
        <div className="kr-grid-2">
          {trips.map((t) => (
            <article key={t._id} className="kr-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                <strong>{t.tripCode} • {t.vehicle?.registrationNumber}</strong>
                <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[t.status] || "neutral"}`}>
                  {t.status.replace(/_/g, " ")}
                </span>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                <strong>Crop:</strong> {t.booking?.cropType} ({t.booking?.quantityKg} kg)
                <br />
                <strong>Route:</strong> {t.originAddress} &rarr; {t.destinationAddress}
              </p>
              <Link to={`/driver/trips/${t._id}`} className="kr-btn kr-btn--primary kr-btn--sm">
                Manage Trip
              </Link>
            </article>
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export default AssignedTrips;
