import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchAdminAnalytics } from "../../services/bookingService";
import { formatCurrency } from "../../utils/formatDate";

const ADMIN_MODULES = [
  { to: "/admin/queue", title: "Queue Management", desc: "Call waiting tokens to unloading gates." },
  { to: "/admin/bookings", title: "Monitor Bookings", desc: "Review and update transport requests." },
  { to: "/admin/mandis", title: "Manage Mandis", desc: "Configure mandi yards and gate counts." },
  { to: "/admin/slots", title: "Delivery Slots", desc: "Set capacity-guarded entry windows." },
  { to: "/admin/vehicles", title: "Manage Vehicles", desc: "Verify fleet vehicles and availability." },
  { to: "/admin/analytics", title: "Platform Analytics", desc: "Inspect role and status breakdowns." },
];

export function AdminDashboard() {
  const { isDemoMode } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminAnalytics()
      .then((data) => setAnalytics(data))
      .catch((err) => setError(err.message || "Failed to load admin summary."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageTransition>
      <Helmet>
        <title>Admin Dashboard — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>
            Mandi Operations Admin
          </h1>
          <p style={{ margin: 0 }}>
            {isDemoMode
              ? "Sample operational totals from local demo persistence."
              : "Live platform totals from the KisanRoute database."}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
          <Link to="/admin/queue" className="kr-btn kr-btn--primary kr-btn--sm">
            Manage Live Queue
          </Link>
          <Link to="/admin/mandis" className="kr-btn kr-btn--secondary kr-btn--sm">
            Manage Mandis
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
              <span className="kr-stat-label">Farmers</span>
              <span className="kr-stat-value">{analytics?.users?.farmer ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Transporters / Drivers</span>
              <span className="kr-stat-value">
                {(analytics?.users?.transporter ?? 0) + (analytics?.users?.driver ?? 0)}
              </span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Active Mandis</span>
              <span className="kr-stat-value">{analytics?.mandis?.active ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Vehicles (Available / Total)</span>
              <span className="kr-stat-value">
                {analytics?.vehicles?.available ?? 0} / {analytics?.vehicles?.total ?? 0}
              </span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Today&apos;s Queue Tokens</span>
              <span className="kr-stat-value">{analytics?.queue?.todayTokens ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Active Trips</span>
              <span className="kr-stat-value">{analytics?.trips?.active ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Total Booked Produce</span>
              <span className="kr-stat-value">{analytics?.totals?.quantityKg ?? 0} kg</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Estimated Freight Volume</span>
              <span className="kr-stat-value">
                {formatCurrency(analytics?.totals?.estimatedFare ?? 0)}
              </span>
            </div>
          </div>

          <section>
            <h2 style={{ fontSize: "1.2rem", marginBottom: "0.85rem" }}>Operations Workspace</h2>
            <div className="kr-grid-3">
              {ADMIN_MODULES.map((mod) => (
                <Link key={mod.to} to={mod.to} style={{ textDecoration: "none" }}>
                  <article className="kr-card kr-card--interactive" style={{ height: "100%" }}>
                    <h3 style={{ marginBottom: "0.35rem" }}>{mod.title}</h3>
                    <p style={{ marginBottom: 0, fontSize: "0.9rem" }}>{mod.desc}</p>
                  </article>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </PageTransition>
  );
}

export default AdminDashboard;
