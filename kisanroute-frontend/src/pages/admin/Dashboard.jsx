import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { Building2, ClipboardList, IndianRupee, ListOrdered, Package, Truck, Users } from "lucide-react";
import SmartEtaCard from "../../components/ai/SmartEtaCard";
import AnalyticsChart from "../../components/common/AnalyticsChart";
import Loader from "../../components/common/Loader";
import LogisticsMap from "../../components/common/LogisticsMap";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchSmartEta } from "../../services/aiService";
import {
  fetchAdminAnalytics,
  fetchBookings,
  fetchMandis,
} from "../../services/bookingService";
import { fetchVehicles } from "../../services/vehicleService";
import { formatCurrency, formatDateTime } from "../../utils/formatDate";

const ADMIN_MODULES = [
  { to: "/admin/queue", title: "Queue Management", desc: "Call waiting tokens to unloading gates." },
  { to: "/admin/bookings", title: "Monitor Bookings", desc: "Review and update transport requests." },
  { to: "/admin/mandis", title: "Manage Mandis", desc: "Configure mandi yards and gate counts." },
  { to: "/admin/slots", title: "Delivery Slots", desc: "Set capacity-guarded entry windows." },
  { to: "/admin/vehicles", title: "Manage Vehicles", desc: "Verify fleet vehicles and availability." },
  { to: "/admin/analytics", title: "Full Analytics Suite", desc: "Inspect trends, mandi, and queue charts." },
];

export function AdminDashboard() {
  const { isDemoMode } = useAuth();
  const [range, setRange] = useState("30d");
  const [analytics, setAnalytics] = useState(null);
  const [mandis, setMandis] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [etaContext, setEtaContext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminAnalytics({ range }),
      fetchMandis({ limit: 40 }),
      fetchBookings({ limit: 40 }),
      fetchVehicles({ limit: 40 }),
      fetchSmartEta({ role: "admin" }).catch(() => null),
    ])
      .then(([analyticsData, mRes, bRes, vRes, smartEtaData]) => {
        if (!active) return;
        setAnalytics(analyticsData);
        setMandis(mRes.data || []);
        setBookings(bRes.data || []);
        setVehicles(vRes.data || []);
        setEtaContext(smartEtaData);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load admin summary.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const totalBookings = useMemo(
    () => Object.values(analytics?.bookings || {}).reduce((sum, c) => sum + c, 0),
    [analytics],
  );

  const trendChartData = useMemo(() => {
    const rows = analytics?.bookingTrends || [];
    if (rows.length === 0) return null;
    return {
      labels: rows.map((r) => r.period),
      datasets: [
        {
          label: "Bookings",
          data: rows.map((r) => r.bookings),
          borderColor: "#176B3A",
          backgroundColor: "rgba(198, 243, 106, 0.35)",
          tension: 0.3,
          fill: true,
        },
      ],
    };
  }, [analytics]);

  const statusChartData = useMemo(() => {
    const entries = Object.entries(analytics?.bookings || {});
    if (entries.length === 0) return null;
    return {
      labels: entries.map(([k]) => k.replace(/_/g, " ")),
      datasets: [
        {
          data: entries.map(([, v]) => v),
          backgroundColor: ["#176B3A", "#C6F36A", "#0B1F16", "#153B28", "#66736B", "#991B1B"],
          borderColor: "#FFFFFF",
          borderWidth: 1,
        },
      ],
    };
  }, [analytics]);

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
              ? "Operational overview from local platform records."
              : "Live platform totals from the KisanRoute database."}
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", alignItems: "center" }}>
          <select
            aria-label="Select analytics range"
            className="kr-select"
            style={{ width: "auto", minHeight: "38px" }}
            value={range}
            onChange={(e) => {
              setLoading(true);
              setRange(e.target.value);
            }}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="1y">Last 1 Year</option>
          </select>
          <Link to="/admin/queue" className="kr-btn kr-btn--primary kr-btn--sm">
            Manage Live Queue
          </Link>
          <Link to="/admin/analytics" className="kr-btn kr-btn--secondary kr-btn--sm">
            Detailed Analytics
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
                <span className="kr-stat-label">Registered Farmers</span>
                <span className="kr-stat-icon" aria-hidden="true"><Users size={17} /></span>
              </div>
              <span className="kr-stat-value">{analytics?.users?.farmer ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Transporters / Drivers</span>
                <span className="kr-stat-icon" aria-hidden="true"><Truck size={17} /></span>
              </div>
              <span className="kr-stat-value">
                {(analytics?.users?.transporter ?? 0) + (analytics?.users?.driver ?? 0)}
              </span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Connected Mandis</span>
                <span className="kr-stat-icon" aria-hidden="true"><Building2 size={17} /></span>
              </div>
              <span className="kr-stat-value">{analytics?.mandis?.active ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Fleet Vehicles (Avail / Total)</span>
                <span className="kr-stat-icon" aria-hidden="true"><Truck size={17} /></span>
              </div>
              <span className="kr-stat-value">
                {analytics?.vehicles?.available ?? 0} / {analytics?.vehicles?.total ?? 0}
              </span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Total Bookings</span>
                <span className="kr-stat-icon" aria-hidden="true"><ClipboardList size={17} /></span>
              </div>
              <span className="kr-stat-value">{totalBookings}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Active Queue Tokens</span>
                <span className="kr-stat-icon" aria-hidden="true"><ListOrdered size={17} /></span>
              </div>
              <span className="kr-stat-value">{analytics?.queue?.todayTokens ?? 0}</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Total Produce Volume</span>
                <span className="kr-stat-icon" aria-hidden="true"><Package size={17} /></span>
              </div>
              <span className="kr-stat-value">{analytics?.totals?.quantityKg ?? 0} kg</span>
            </div>
            <div className="kr-stat-card">
              <div className="kr-stat-card-top">
                <span className="kr-stat-label">Est. Freight Volume</span>
                <span className="kr-stat-icon" aria-hidden="true"><IndianRupee size={17} /></span>
              </div>
              <span className="kr-stat-value">
                {formatCurrency(analytics?.totals?.estimatedFare ?? 0)}
              </span>
            </div>
          </div>

          <SmartEtaCard etaContext={etaContext} assistantPath="/admin/assistant" compact />

          <div className="kr-grid-2">
            <AnalyticsChart
              type="line"
              title="Booking Trends"
              subtitle={`Scheduled bookings (${range})`}
              data={trendChartData}
              empty={!trendChartData}
            />
            <AnalyticsChart
              type="doughnut"
              title="Booking Status Distribution"
              subtitle="All recorded bookings by status"
              data={statusChartData}
              empty={!statusChartData}
            />
          </div>

          <LogisticsMap
            mandis={mandis}
            bookings={bookings}
            vehicles={vehicles}
            title="Platform Network Map (Mandis, Pickups & Reported Vehicles)"
            height={360}
          />

          <div className="kr-grid-2">
            <section className="kr-card">
              <h2 style={{ fontSize: "1.2rem", marginBottom: "0.85rem" }}>Recent Platform Activity</h2>
              {!analytics?.recentActivities?.length ? (
                <p style={{ marginBottom: 0 }}>No recent queue activities recorded.</p>
              ) : (
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.75rem" }}>
                  {analytics.recentActivities.slice(0, 6).map((act) => (
                    <li
                      key={act._id}
                      style={{
                        paddingBottom: "0.65rem",
                        borderBottom: "1px solid var(--color-border)",
                        fontSize: "0.88rem",
                      }}
                    >
                      <strong style={{ color: "var(--color-forest)" }}>{act.message}</strong>
                      <div style={{ fontSize: "0.78rem", color: "var(--color-muted)" }}>
                        {act.mandi?.name ? `${act.mandi.name} • ` : ""}
                        {formatDateTime(act.createdAt)}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 style={{ fontSize: "1.2rem", marginBottom: "0.85rem" }}>Operations Workspace</h2>
              <div className="kr-grid-2">
                {ADMIN_MODULES.map((mod) => (
                  <Link key={mod.to} to={mod.to} style={{ textDecoration: "none" }}>
                    <article className="kr-card kr-card--interactive" style={{ height: "100%", padding: "1.1rem" }}>
                      <h3 style={{ marginBottom: "0.3rem", fontSize: "1rem" }}>{mod.title}</h3>
                      <p style={{ marginBottom: 0, fontSize: "0.84rem" }}>{mod.desc}</p>
                    </article>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </PageTransition>
  );
}

export default AdminDashboard;
