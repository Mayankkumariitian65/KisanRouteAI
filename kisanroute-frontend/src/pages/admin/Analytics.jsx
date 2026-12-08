import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import AnalyticsChart from "../../components/common/AnalyticsChart";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchAdminAnalytics } from "../../services/bookingService";
import { formatCurrency } from "../../utils/formatDate";

export function Analytics() {
  const [range, setRange] = useState("30d");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchAdminAnalytics({ range })
      .then((res) => {
        if (active) {
          setData(res);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const bookingStatuses = Object.entries(data?.bookings || {});
  const totalBookings = bookingStatuses.reduce((sum, [, c]) => sum + c, 0);
  const completedBookings = data?.bookings?.completed || 0;
  const completionRate =
    totalBookings > 0 ? Math.round((completedBookings / totalBookings) * 100) : 0;
  const totalVehicles = data?.vehicles?.total || 0;
  const availableVehicles = data?.vehicles?.available || 0;
  const fleetAvailability =
    totalVehicles > 0 ? Math.round((availableVehicles / totalVehicles) * 100) : 0;

  const trendChartData = useMemo(() => {
    const rows = data?.bookingTrends || [];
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
  }, [data]);

  const statusChartData = useMemo(() => {
    if (bookingStatuses.length === 0) return null;
    return {
      labels: bookingStatuses.map(([k]) => k.replace(/_/g, " ")),
      datasets: [
        {
          data: bookingStatuses.map(([, v]) => v),
          backgroundColor: ["#176B3A", "#C6F36A", "#0B1F16", "#153B28", "#66736B", "#991B1B"],
          borderColor: "#FFFFFF",
          borderWidth: 1,
        },
      ],
    };
  }, [bookingStatuses]);

  const mandiChartData = useMemo(() => {
    const rows = data?.mandiPerformance || [];
    if (rows.length === 0) return null;
    return {
      labels: rows.map((m) => m.mandiName),
      datasets: [
        {
          label: "Total Bookings",
          data: rows.map((m) => m.bookings),
          backgroundColor: "#176B3A",
          borderRadius: 6,
        },
        {
          label: "Completed",
          data: rows.map((m) => m.completed),
          backgroundColor: "#C6F36A",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  const queueChartData = useMemo(() => {
    const rows = data?.queue?.byStatus || [];
    if (rows.length === 0) return null;
    return {
      labels: rows.map((q) => String(q._id || "").replace(/_/g, " ")),
      datasets: [
        {
          label: "Avg Wait (min)",
          data: rows.map((q) => Math.round(q.avgWaitMinutes || 0)),
          backgroundColor: "#153B28",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  const fleetChartData = useMemo(() => {
    const entries = Object.entries(data?.vehicles?.byStatus || {});
    if (entries.length === 0) return null;
    return {
      labels: entries.map(([k]) => k.replace(/_/g, " ")),
      datasets: [
        {
          data: entries.map(([, v]) => v),
          backgroundColor: ["#176B3A", "#C6F36A", "#0B1F16", "#66736B"],
          borderColor: "#FFFFFF",
          borderWidth: 1,
        },
      ],
    };
  }, [data]);

  const transporterChartData = useMemo(() => {
    const rows = data?.transporterPerformance || [];
    if (rows.length === 0) return null;
    return {
      labels: rows.map((t) => t.name),
      datasets: [
        {
          label: "Total Trips",
          data: rows.map((t) => t.totalTrips),
          backgroundColor: "#0B1F16",
          borderRadius: 6,
        },
        {
          label: "Completed Trips",
          data: rows.map((t) => t.completedTrips),
          backgroundColor: "#C6F36A",
          borderRadius: 6,
        },
      ],
    };
  }, [data]);

  return (
    <PageTransition>
      <Helmet>
        <title>Analytics — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Platform Analytics</h1>
          <p style={{ margin: 0 }}>
            Real aggregations across bookings, mandis, queue wait times, fleet utilization, and transporters.
          </p>
        </div>
        <select
          aria-label="Filter analytics date range"
          className="kr-select"
          style={{ width: "auto" }}
          value={range}
          onChange={(e) => {
            setLoading(true);
            setRange(e.target.value);
          }}
        >
          <option value="7d">Weekly (7 Days)</option>
          <option value="30d">Monthly (30 Days)</option>
          <option value="1y">Yearly (12 Months)</option>
        </select>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : (
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <div className="kr-stats-grid">
            <div className="kr-stat-card">
              <span className="kr-stat-label">Total Bookings</span>
              <span className="kr-stat-value">{totalBookings}</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Completion Rate</span>
              <span className="kr-stat-value">{completionRate}%</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Fleet Availability</span>
              <span className="kr-stat-value">{fleetAvailability}%</span>
            </div>
            <div className="kr-stat-card">
              <span className="kr-stat-label">Est. Freight Volume</span>
              <span className="kr-stat-value">
                {formatCurrency(data?.totals?.estimatedFare ?? 0)}
              </span>
            </div>
          </div>

          <div className="kr-grid-2">
            <AnalyticsChart
              type="line"
              title="Booking Trends"
              subtitle={`Grouped by ${range === "1y" ? "month" : "day"} (${range})`}
              data={trendChartData}
              empty={!trendChartData}
            />
            <AnalyticsChart
              type="doughnut"
              title="Booking Status Distribution"
              subtitle="Share of bookings by current status"
              data={statusChartData}
              empty={!statusChartData}
            />
            <AnalyticsChart
              type="bar"
              title="Mandi-Wise Booking Comparison"
              subtitle={`Bookings & completions per mandi (${range})`}
              data={mandiChartData}
              empty={!mandiChartData}
            />
            <AnalyticsChart
              type="bar"
              title="Queue Waiting-Time Analysis"
              subtitle="Average estimated wait minutes by token status"
              data={queueChartData}
              empty={!queueChartData}
            />
            <AnalyticsChart
              type="doughnut"
              title="Fleet Utilization"
              subtitle="Vehicles grouped by current availability status"
              data={fleetChartData}
              empty={!fleetChartData}
            />
            <AnalyticsChart
              type="bar"
              title="Transporter Delivery Performance"
              subtitle="Assigned vs completed trips per fleet operator"
              data={transporterChartData}
              empty={!transporterChartData}
            />
          </div>
        </div>
      )}
    </PageTransition>
  );
}

export default Analytics;
