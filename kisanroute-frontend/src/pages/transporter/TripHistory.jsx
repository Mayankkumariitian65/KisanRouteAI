import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchTrips } from "../../services/vehicleService";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatDate";

export function TripHistory() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchTrips({ limit: 50 })
      .then((res) => setTrips(res.data || []))
      .catch((err) => setError(err.message || "Failed to load trip history."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageTransition>
      <Helmet>
        <title>Trip History — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Fleet Trip History</h1>
          <p style={{ margin: 0 }}>Track active dispatches and completed mandi deliveries.</p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : trips.length === 0 ? (
        <div className="kr-empty-state">
          <p>No trips recorded yet.</p>
        </div>
      ) : (
        <div className="kr-table-wrap">
          <table className="kr-table">
            <thead>
              <tr>
                <th>Trip Code</th>
                <th>Route</th>
                <th>Vehicle</th>
                <th>Driver</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {trips.map((t) => (
                <tr key={t._id}>
                  <td><strong>{t.tripCode}</strong></td>
                  <td>{t.originAddress} &rarr; {t.destinationAddress}</td>
                  <td>{t.vehicle?.registrationNumber}</td>
                  <td>{t.driver?.name}</td>
                  <td>
                    <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[t.status] || "neutral"}`}>
                      {t.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>{formatDateTime(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageTransition>
  );
}

export default TripHistory;
