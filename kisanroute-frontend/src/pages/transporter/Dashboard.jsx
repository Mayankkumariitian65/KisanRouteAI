import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchBookings } from "../../services/bookingService";
import { fetchMyVehicles, fetchTrips } from "../../services/vehicleService";

export function TransporterDashboard() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchMyVehicles({ limit: 20 }),
      fetchBookings({ limit: 20 }),
      fetchTrips({ limit: 20 }),
    ])
      .then(([vRes, bRes, tRes]) => {
        setVehicles(vRes.data || []);
        setBookings(bRes.data || []);
        setTrips(tRes.data || []);
      })
      .catch((err) => setError(err.message || "Failed to load fleet dashboard."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageTransition>
      <Helmet>
        <title>Transporter Dashboard — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>
            Fleet Overview — {user?.name}
          </h1>
          <p style={{ margin: 0 }}>Manage vehicles, driver assignments, and incoming transport bookings.</p>
        </div>
        <div style={{ display: "flex", gap: "0.65rem" }}>
          <Link to="/transporter/vehicles" className="kr-btn kr-btn--primary kr-btn--sm">
            Manage Vehicles
          </Link>
          <Link to="/transporter/requests" className="kr-btn kr-btn--secondary kr-btn--sm">
            View Requests
          </Link>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : (
        <div className="kr-stats-grid">
          <div className="kr-stat-card">
            <span className="kr-stat-label">Registered Vehicles</span>
            <span className="kr-stat-value">{vehicles.length}</span>
          </div>
          <div className="kr-stat-card">
            <span className="kr-stat-label">Available Now</span>
            <span className="kr-stat-value">
              {vehicles.filter((v) => v.status === "available").length}
            </span>
          </div>
          <div className="kr-stat-card">
            <span className="kr-stat-label">Fleet Bookings</span>
            <span className="kr-stat-value">{bookings.length}</span>
          </div>
          <div className="kr-stat-card">
            <span className="kr-stat-label">Active / Past Trips</span>
            <span className="kr-stat-value">{trips.length}</span>
          </div>
        </div>
      )}
    </PageTransition>
  );
}

export default TransporterDashboard;
