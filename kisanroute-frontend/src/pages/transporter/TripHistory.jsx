import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Navigation, Search } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchTrips } from "../../services/vehicleService";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { formatDateTime } from "../../utils/formatDate";

export function TripHistory() {
  const [trips, setTrips] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchTrips({ limit: 50 })
      .then((res) => setTrips(res.data || []))
      .catch((err) => setError(err.message || "Failed to load trip history."))
      .finally(() => setLoading(false));
  }, []);

  const filteredTrips = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trips.filter((t) => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.tripCode?.toLowerCase().includes(q) ||
        t.originAddress?.toLowerCase().includes(q) ||
        t.destinationAddress?.toLowerCase().includes(q) ||
        t.vehicle?.registrationNumber?.toLowerCase().includes(q) ||
        t.driver?.name?.toLowerCase().includes(q)
      );
    });
  }, [trips, search, statusFilter]);

  return (
    <PageTransition>
      <Helmet>
        <title>Trip History — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Fleet Trip History</h1>
          <p style={{ margin: 0 }}>Track active dispatches and completed mandi deliveries.</p>
        </div>
        <span className="kr-badge kr-badge--neutral">
          {filteredTrips.length} of {trips.length} Trips
        </span>
      </div>

      <div className="kr-toolbar">
        <div className="kr-search-field">
          <Search size={16} className="kr-search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search trips by code, route, vehicle, or driver"
            className="kr-input kr-search-input"
            placeholder="Search by trip code, route, vehicle, or driver..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter trips by status"
          className="kr-select"
          style={{ width: "auto" }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="assigned">Assigned</option>
          <option value="en_route_pickup">En Route Pickup</option>
          <option value="loaded">Loaded</option>
          <option value="in_transit">In Transit</option>
          <option value="arrived_mandi">Arrived Mandi</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        {search || statusFilter ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="table" rows={5} />
      ) : filteredTrips.length === 0 ? (
        <div className="kr-empty-state">
          <Navigation size={28} color="var(--color-muted)" aria-hidden="true" />
          <p style={{ margin: 0 }}>
            {trips.length === 0
              ? "No trips recorded yet."
              : "No trips match your current search or filter."}
          </p>
        </div>
      ) : (
        <div className="kr-table-wrap">
          <table className="kr-table">
            <thead>
              <tr>
                <th>Trip Code</th>
                <th>Route</th>
                <th>Vehicle</th>
                <th>Driver</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrips.map((t) => (
                <tr key={t._id}>
                  <td><strong>{t.tripCode}</strong></td>
                  <td>{t.originAddress} &rarr; {t.destinationAddress}</td>
                  <td>{t.vehicle?.registrationNumber}</td>
                  <td>{t.driver?.name}</td>
                  <td>
                    <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[t.status] || "neutral"}`}>
                      {t.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td>{formatDateTime(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageTransition>
  );
}

export default TripHistory;
