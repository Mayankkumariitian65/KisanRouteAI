import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { CheckCircle2, ClipboardList, Clock, IndianRupee, Truck } from "lucide-react";
import SmartEtaCard from "../../components/ai/SmartEtaCard";
import BookingCard from "../../components/cards/BookingCard";
import VehicleCard from "../../components/cards/VehicleCard";
import AnalyticsChart from "../../components/common/AnalyticsChart";
import Loader from "../../components/common/Loader";
import LogisticsMap from "../../components/common/LogisticsMap";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchSmartEta } from "../../services/aiService";
import { fetchBookings, fetchMandis } from "../../services/bookingService";
import { fetchMyVehicles, fetchTrips } from "../../services/vehicleService";
import { formatCurrency } from "../../utils/formatDate";

export function TransporterDashboard() {
  const { user } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [trips, setTrips] = useState([]);
  const [mandis, setMandis] = useState([]);
  const [etaContext, setEtaContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      fetchMyVehicles({ limit: 40 }),
      fetchBookings({ limit: 40 }),
      fetchTrips({ limit: 40 }),
      fetchMandis({ limit: 30 }),
      fetchSmartEta({ role: "transporter" }).catch(() => null),
    ])
      .then(([vRes, bRes, tRes, mRes, smartEtaData]) => {
        setVehicles(vRes.data || []);
        setBookings(bRes.data || []);
        setTrips(tRes.data || []);
        setMandis(mRes.data || []);
        setEtaContext(smartEtaData);
      })
      .catch((err) => setError(err.message || "Failed to load fleet dashboard."))
      .finally(() => setLoading(false));
  }, []);

  const availableRequests = bookings.filter((b) =>
    ["pending", "confirmed"].includes(b.status),
  ).length;
  const completedDeliveries = trips.filter((t) => t.status === "completed").length;
  const pendingDeliveries = trips.filter((t) =>
    !["completed", "cancelled"].includes(t.status),
  ).length;
  const estimatedTotalFreight = bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + Number(b.estimatedFare || 0), 0);

  const vehicleStatusData = useMemo(() => {
    if (vehicles.length === 0) return null;
    const counts = vehicles.reduce((acc, v) => {
      acc[v.status] = (acc[v.status] || 0) + 1;
      return acc;
    }, {});
    return {
      labels: Object.keys(counts).map((s) => s.replace(/_/g, " ")),
      datasets: [
        {
          data: Object.values(counts),
          backgroundColor: ["#176B3A", "#C6F36A", "#0B1F16", "#66736B"],
          borderColor: "#FFFFFF",
          borderWidth: 1,
        },
      ],
    };
  }, [vehicles]);

  const tripPerformanceData = useMemo(() => {
    if (bookings.length === 0) return null;
    const topBookings = bookings.slice(0, 6);
    return {
      labels: topBookings.map((b) => b.bookingCode || b.cropType),
      datasets: [
        {
          label: "Estimated Fare (INR)",
          data: topBookings.map((b) => Number(b.estimatedFare || 0)),
          backgroundColor: "#153B28",
          borderRadius: 6,
        },
      ],
    };
  }, [bookings]);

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
          <p style={{ margin: 0 }}>
            Assigned bookings, vehicle utilization, delivery history, and fleet corridor map.
          </p>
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
        <Loader variant="dashboard" />
      ) : (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <div className="kr-stats-grid">
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Fleet Vehicles (Available / Total)</span>
                <span className="kr-stat-icon" aria-hidden="true"><Truck size={17} /></span>
              </div>
              <span className="kr-stat-value">
                {vehicles.filter((v) => v.status === "available").length} / {vehicles.length}
              </span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Available Requests</span>
                <span className="kr-stat-icon" aria-hidden="true"><ClipboardList size={17} /></span>
              </div>
              <span className="kr-stat-value">{availableRequests}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Pending Deliveries</span>
                <span className="kr-stat-icon" aria-hidden="true"><Clock size={17} /></span>
              </div>
              <span className="kr-stat-value">{pendingDeliveries}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Completed Deliveries</span>
                <span className="kr-stat-icon" aria-hidden="true"><CheckCircle2 size={17} /></span>
              </div>
              <span className="kr-stat-value">{completedDeliveries}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Est. Fleet Freight</span>
                <span className="kr-stat-icon" aria-hidden="true"><IndianRupee size={17} /></span>
              </div>
              <span className="kr-stat-value">{formatCurrency(estimatedTotalFreight)}</span>
            </div>
          </div>

          <SmartEtaCard etaContext={etaContext} assistantPath="/transporter/assistant" compact />

          <div className="kr-grid-2">
            <AnalyticsChart
              type="doughnut"
              title="Fleet Utilization & Status"
              subtitle="Distribution of your registered vehicles"
              data={vehicleStatusData}
              empty={vehicles.length === 0}
              emptyMessage="Register vehicles to view fleet utilization."
            />
            <AnalyticsChart
              type="bar"
              title="Assigned Booking Fare Estimates"
              subtitle="Estimated freight across recent fleet bookings"
              data={tripPerformanceData}
              empty={bookings.length === 0}
              emptyMessage="No fleet bookings assigned yet."
            />
          </div>

          <LogisticsMap
            mandis={mandis}
            bookings={bookings}
            vehicles={vehicles}
            title="Fleet Vehicles, Mandis & Pickup Corridors"
            height={340}
          />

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
        </div>
      )}
    </PageTransition>
  );
}

export default TransporterDashboard;
