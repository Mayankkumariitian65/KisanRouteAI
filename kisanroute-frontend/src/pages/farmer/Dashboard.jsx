import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { CalendarClock, CheckCircle2, ClipboardList, ListOrdered, Package, Truck } from "lucide-react";
import SmartEtaCard from "../../components/ai/SmartEtaCard";
import BookingCard from "../../components/cards/BookingCard";
import QueueCard from "../../components/cards/QueueCard";
import AnalyticsChart from "../../components/common/AnalyticsChart";
import Loader from "../../components/common/Loader";
import LogisticsMap from "../../components/common/LogisticsMap";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { fetchSmartEta } from "../../services/aiService";
import { fetchBookings, fetchMandis } from "../../services/bookingService";
import { fetchMyQueueTokens } from "../../services/queueService";

export function FarmerDashboard() {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const [bookings, setBookings] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [mandis, setMandis] = useState([]);
  const [etaContext, setEtaContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchBookings({ limit: 40 }),
      fetchMyQueueTokens(),
      fetchMandis({ limit: 30 }),
      fetchSmartEta({ role: "farmer" }).catch(() => null),
    ])
      .then(([bookingRes, tokenList, mandiRes, smartEtaData]) => {
        if (!active) return;
        setBookings(bookingRes.data || []);
        setTokens(tokenList || []);
        setMandis(mandiRes.data || []);
        setEtaContext(smartEtaData);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load dashboard data.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const pendingBookings = bookings.filter((b) =>
    ["pending", "confirmed", "assigned", "in_transit", "arrived"].includes(b.status),
  ).length;
  const completedDeliveries = bookings.filter((b) => b.status === "completed").length;
  const activeTokens = tokens.filter((t) =>
    ["waiting", "called", "at_gate", "unloading"].includes(t.status),
  );
  const currentToken = activeTokens[0] || tokens[0] || null;

  const statusChartData = useMemo(() => {
    if (bookings.length === 0) return null;
    const counts = bookings.reduce((acc, b) => {
      acc[b.status] = (acc[b.status] || 0) + 1;
      return acc;
    }, {});
    const labels = Object.keys(counts).map((s) => s.replace(/_/g, " "));
    return {
      labels,
      datasets: [
        {
          data: Object.values(counts),
          backgroundColor: ["#176B3A", "#C6F36A", "#0B1F16", "#153B28", "#66736B"],
          borderWidth: 1,
          borderColor: "#FFFFFF",
        },
      ],
    };
  }, [bookings]);

  const cropWeightChartData = useMemo(() => {
    if (bookings.length === 0) return null;
    const byCrop = bookings.reduce((acc, b) => {
      acc[b.cropType] = (acc[b.cropType] || 0) + Number(b.quantityKg || 0);
      return acc;
    }, {});
    return {
      labels: Object.keys(byCrop),
      datasets: [
        {
          label: "Booked Weight (kg)",
          data: Object.values(byCrop),
          backgroundColor: "#176B3A",
          borderRadius: 6,
        },
      ],
    };
  }, [bookings]);

  return (
    <PageTransition>
      <Helmet>
        <title>Farmer Dashboard — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>
            Welcome, {user?.name}
          </h1>
          <p style={{ margin: 0 }}>
            District: {user?.district || "Bihar"} • Transport bookings, mandi slots, queue token, and route map.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
          <Link to="/farmer/book-transport" className="kr-btn kr-btn--primary kr-btn--sm">
            <Truck size={16} /> Book Transport
          </Link>
          <Link to="/farmer/live-queue" className="kr-btn kr-btn--secondary kr-btn--sm">
            <ListOrdered size={16} /> Live Queue
          </Link>
          <Link to="/farmer/profile" className="kr-btn kr-btn--ghost kr-btn--sm">
            Profile
          </Link>
        </div>
      </div>

      {error ? (
        <div className="kr-alert kr-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <div className="kr-stats-grid">
        <div className="kr-stat-card">
          <div className="kr-stat-card-top">
            <span className="kr-stat-label">Total Bookings</span>
            <span className="kr-stat-icon" aria-hidden="true"><Package size={17} /></span>
          </div>
          <span className="kr-stat-value">{bookings.length}</span>
        </div>
        <div className="kr-stat-card">
          <div className="kr-stat-card-top">
            <span className="kr-stat-label">Pending / Active</span>
            <span className="kr-stat-icon" aria-hidden="true"><Truck size={17} /></span>
          </div>
          <span className="kr-stat-value">{pendingBookings}</span>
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
            <span className="kr-stat-label">Current Queue Token</span>
            <span className="kr-stat-icon" aria-hidden="true"><ListOrdered size={17} /></span>
          </div>
          <span className="kr-stat-value" style={{ fontSize: "1.25rem" }}>
            {currentToken ? currentToken.tokenNumber : "None"}
          </span>
          <span style={{ fontSize: "0.8rem", color: "var(--color-muted)" }}>
            {currentToken
              ? `Est. Wait: ~${currentToken.estimatedWaitMinutes || 0} min • Unread Alerts: ${unreadCount}`
              : `Unread Alerts: ${unreadCount}`}
          </span>
        </div>
      </div>

      {loading ? (
        <Loader variant="dashboard" />
      ) : (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <SmartEtaCard etaContext={etaContext} assistantPath="/farmer/assistant" compact />

          {/* Analytics Charts */}
          <div className="kr-grid-2">
            <AnalyticsChart
              type="doughnut"
              title="Booking Status Distribution"
              subtitle="Breakdown of your transport requests"
              data={statusChartData}
              empty={bookings.length === 0}
              emptyMessage="Create a transport booking to view status analytics."
            />
            <AnalyticsChart
              type="bar"
              title="Produce Volume by Crop"
              subtitle="Total booked load (kg) across crops"
              data={cropWeightChartData}
              empty={bookings.length === 0}
              emptyMessage="No crop volume recorded yet."
            />
          </div>

          {/* Interactive Map */}
          <LogisticsMap
            mandis={mandis}
            bookings={bookings}
            title="Mandi Locations & Your Booking Routes"
            height={340}
          />

          {/* Recent Bookings & Queue */}
          <div className="kr-grid-2">
            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
                <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Recent Bookings</h2>
                <Link to="/farmer/bookings" style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                  View All <ClipboardList size={14} style={{ display: "inline" }} />
                </Link>
              </div>
              {bookings.length === 0 ? (
                <div className="kr-empty-state">
                  <p>No transport bookings yet.</p>
                  <Link to="/farmer/book-transport" className="kr-btn kr-btn--primary kr-btn--sm">
                    Book First Transport
                  </Link>
                </div>
              ) : (
                <div style={{ display: "grid", gap: "1rem" }}>
                  {bookings.slice(0, 3).map((b) => (
                    <BookingCard key={b._id} booking={b} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
                <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Queue Tokens &amp; Mandi Access</h2>
                <Link to="/farmer/book-slot" style={{ fontSize: "0.9rem", fontWeight: 600 }}>
                  Book Slot <CalendarClock size={14} style={{ display: "inline" }} />
                </Link>
              </div>
              {tokens.length === 0 ? (
                <div className="kr-empty-state">
                  <p>No queue tokens issued yet.</p>
                  <Link to="/farmer/live-queue" className="kr-btn kr-btn--secondary kr-btn--sm">
                    Open Live Queue
                  </Link>
                </div>
              ) : (
                <div style={{ display: "grid", gap: "1rem" }}>
                  {tokens.slice(0, 3).map((t) => (
                    <QueueCard key={t._id} token={t} />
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

export default FarmerDashboard;
