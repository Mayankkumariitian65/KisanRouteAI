import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import BookingCard from "../../components/cards/BookingCard";
import VehicleCard from "../../components/cards/VehicleCard";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchBookings } from "../../services/bookingService";
import { fetchMyVehicles, fetchTrips } from "../../services/vehicleService";
import { formatCurrency } from "../../utils/formatDate";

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

  const estimatedTotalFreight = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + Number(b.estimatedFare || 0), 0);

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
        <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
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
        <>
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
              <span className="kr-stat-label">Est. Fleet Freight</span>
              <span className="kr-stat-value">{formatCurrency(estimatedTotalFreight)}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Active / Past Trips</span>
              <span className="kr-stat-value">{trips.length}</span>
            </div>
          </div>

          <div className="kr-grid-2">
            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
                <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Recent Fleet Requests</h2>
                <Link to="/transporter/requests" style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                  Manage All &rarr;
                </Link>
              </div>
              {bookings.length === 0 ? (
                <div className="kr-empty-state"><p>No booking requests yet.</p></div>
              ) : (
                <div style={{ display: "grid", gap: "1rem" }}>
                  {bookings.slice(0, 2).map((b) => (
                    <BookingCard key={b._id} booking={b} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
                <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Fleet Snapshot</h2>
                <Link to="/transporter/vehicles" style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                  All Vehicles &rarr;
                </Link>
              </div>
              {vehicles.length === 0 ? (
                <div className="kr-empty-state"><p>No vehicles registered yet.</p></div>
              ) : (
                <div style={{ display: "grid", gap: "1rem" }}>
                  {vehicles.slice(0, 2).map((v) => (
                    <VehicleCard key={v._id} vehicle={v} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </PageTransition>
  );
}

export default TransporterDashboard;
