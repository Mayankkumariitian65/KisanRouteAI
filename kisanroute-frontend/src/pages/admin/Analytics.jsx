import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchAdminAnalytics } from "../../services/bookingService";
import { formatCurrency } from "../../utils/formatDate";

export function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminAnalytics()
      .then(setData)
      .catch((err) => setError(err.message || "Failed to load analytics."))
      .finally(() => setLoading(false));
  }, []);

  const bookingStatuses = Object.entries(data?.bookings || {});
  const totalBookings = bookingStatuses.reduce((sum, [, c]) => sum + c, 0);
  const completedBookings = data?.bookings?.completed || 0;
  const completionRate =
    totalBookings > 0 ? Math.round((completedBookings / totalBookings) * 100) : 0;
  const totalVehicles = data?.vehicles?.total || 0;
  const availableVehicles = data?.vehicles?.available || 0;
  const fleetAvailability =
    totalVehicles > 0 ? Math.round((availableVehicles / totalVehicles) * 100) : 0;

  return (
    <PageTransition>
      <Helmet>
        <title>Analytics — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Platform Analytics</h1>
          <p style={{ margin: 0 }}>Live MongoDB aggregation breakdown by user role, fleet readiness, and booking throughput.</p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : (
        <>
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
            <div className="kr-card">
              <h3>Users by Role</h3>
              <div className="kr-table-wrap">
                <table className="kr-table">
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Count</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(data?.users || {}).map(([role, count]) => (
                      <tr key={role}>
                        <td style={{ textTransform: "capitalize" }}>{role}</td>
                        <td><strong>{count}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="kr-card">
              <h3>Bookings by Status</h3>
              {bookingStatuses.length === 0 ? (
                <p style={{ marginBottom: 0 }}>No bookings recorded yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "0.85rem" }}>
                  {bookingStatuses.map(([status, count]) => {
                    const pct = totalBookings > 0 ? Math.round((count / totalBookings) * 100) : 0;
                    return (
                      <div key={status}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "0.25rem" }}>
                          <span style={{ textTransform: "capitalize" }}>{status.replace(/_/g, " ")}</span>
                          <strong>{count} ({pct}%)</strong>
                        </div>
                        <div style={{ height: "8px", borderRadius: "999px", background: "var(--color-tint)", overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", background: "var(--color-primary)" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </PageTransition>
  );
}

export default Analytics;
