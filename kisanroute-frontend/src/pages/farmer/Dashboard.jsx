import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { CalendarClock, ClipboardList, ListOrdered, Truck } from "lucide-react";
import BookingCard from "../../components/cards/BookingCard";
import QueueCard from "../../components/cards/QueueCard";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { fetchBookings } from "../../services/bookingService";
import { fetchMyQueueTokens } from "../../services/queueService";

export function FarmerDashboard() {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();
  const [bookings, setBookings] = useState([]);
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [bookingRes, tokenList] = await Promise.all([
          fetchBookings({ limit: 4 }),
          fetchMyQueueTokens(),
        ]);
        if (!active) return;
        setBookings(bookingRes.data || []);
        setTokens(tokenList || []);
      } catch (err) {
        if (active) setError(err.message || "Failed to load dashboard data.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const activeBookings = bookings.filter((b) =>
    ["pending", "confirmed", "assigned", "in_transit", "arrived"].includes(b.status),
  ).length;
  const activeTokens = tokens.filter((t) =>
    ["waiting", "called", "at_gate", "unloading"].includes(t.status),
  );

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
            District: {user?.district || "Bihar"} • Manage transport bookings, slots, and mandi queue tokens.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
          <Link to="/farmer/book-transport" className="kr-btn kr-btn--primary kr-btn--sm">
            <Truck size={16} /> Book Transport
          </Link>
          <Link to="/farmer/live-queue" className="kr-btn kr-btn--secondary kr-btn--sm">
            <ListOrdered size={16} /> Live Queue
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
          <span className="kr-stat-label">Active Bookings</span>
          <span className="kr-stat-value">{activeBookings}</span>
        </div>
        <div className="kr-stat-card">
          <span className="kr-stat-label">Total Recent Bookings</span>
          <span className="kr-stat-value">{bookings.length}</span>
        </div>
        <div className="kr-stat-card">
          <span className="kr-stat-label">Active Queue Tokens</span>
          <span className="kr-stat-value">{activeTokens.length}</span>
        </div>
        <div className="kr-stat-card">
          <span className="kr-stat-label">Unread Notifications</span>
          <span className="kr-stat-value">{unreadCount}</span>
        </div>
      </div>

      {loading ? (
        <Loader rows={4} />
      ) : (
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
                {bookings.map((b) => (
                  <BookingCard key={b._id} booking={b} />
                ))}
              </div>
            )}
          </section>

          <section>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.85rem" }}>
              <h2 style={{ fontSize: "1.2rem", margin: 0 }}>My Queue Tokens</h2>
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
      )}
    </PageTransition>
  );
}

export default FarmerDashboard;
