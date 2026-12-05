import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchAdminAnalytics } from "../../services/bookingService";
import { formatCurrency } from "../../utils/formatDate";

export function AdminDashboard() {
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
          <p style={{ margin: 0 }}>Real-time platform totals from MongoDB Atlas.</p>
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
      )}
    </PageTransition>
  );
}

export default AdminDashboard;
