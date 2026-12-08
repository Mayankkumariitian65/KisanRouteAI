import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { CheckCircle2, Navigation, Truck } from "lucide-react";
import SmartEtaCard from "../../components/ai/SmartEtaCard";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchSmartEta } from "../../services/aiService";
import { fetchTrips } from "../../services/vehicleService";
import { STATUS_BADGE_MAP } from "../../utils/constants";

export function DriverDashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [etaContext, setEtaContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchTrips({ limit: 15 }),
      fetchSmartEta({ role: "driver" }).catch(() => null),
    ])
      .then(([res, smartEtaData]) => {
        setTrips(res.data || []);
        setEtaContext(smartEtaData);
      })
      .catch((err) => setError(err.message || "Failed to load driver trips."))
      .finally(() => setLoading(false));
  }, []);

  const activeTrips = trips.filter((t) => !["completed", "cancelled"].includes(t.status));

  return (
    <PageTransition>
      <Helmet>
        <title>Driver Dashboard — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>
            Driver Console — {user?.name}
          </h1>
          <p style={{ margin: 0 }}>
            License: {user?.licenseNumber || "Registered"} • Manage active pickups and mandi deliveries.
          </p>
        </div>
        <Link to="/driver/trips" className="kr-btn kr-btn--primary kr-btn--sm">
          View Assigned Trips
        </Link>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="dashboard" />
      ) : (
        <>
          <div className="kr-stats-grid">
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Active Assigned Trips</span>
                <span className="kr-stat-icon" aria-hidden="true"><Navigation size={17} /></span>
              </div>
              <span className="kr-stat-value">{activeTrips.length}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Completed Trips</span>
                <span className="kr-stat-icon" aria-hidden="true"><CheckCircle2 size={17} /></span>
              </div>
              <span className="kr-stat-value">
                {trips.filter((t) => t.status === "completed").length}
              </span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Total Recorded Trips</span>
                <span className="kr-stat-icon" aria-hidden="true"><Truck size={17} /></span>
              </div>
              <span className="kr-stat-value">{trips.length}</span>
            </div>
          </div>

          {etaContext ? (
            <div style={{ marginBottom: "1.5rem" }}>
              <SmartEtaCard etaContext={etaContext} assistantPath="/driver/assistant" compact />
            </div>
          ) : null}

          {activeTrips.length === 0 ? (
            <div className="kr-empty-state">
              <p>No active trips assigned right now.</p>
            </div>
          ) : (
            <div className="kr-grid-2">
              {activeTrips.map((t) => (
                <article key={t._id} className="kr-card kr-card--interactive">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.65rem" }}>
                    <strong>{t.tripCode}</strong>
                    <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[t.status] || "neutral"}`}>
                      {t.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p style={{ fontSize: "0.92rem" }}>
                    {t.originAddress} &rarr; {t.destinationAddress}
                  </p>
                  <Link to={`/driver/trips/${t._id}`} className="kr-btn kr-btn--secondary kr-btn--sm">
                    Open Trip Controls
                  </Link>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </PageTransition>
  );
}

export default DriverDashboard;
