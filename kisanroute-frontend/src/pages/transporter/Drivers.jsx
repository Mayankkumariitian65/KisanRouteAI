import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Search, UserCheck } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchDrivers } from "../../services/authService";

export function TransporterDrivers() {
  const [drivers, setDrivers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDrivers()
      .then((list) => setDrivers(list || []))
      .catch((err) => setError(err.message || "Failed to load drivers."))
      .finally(() => setLoading(false));
  }, []);

  const filteredDrivers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return drivers;
    return drivers.filter(
      (d) =>
        d.name?.toLowerCase().includes(q) ||
        d.phone?.toLowerCase().includes(q) ||
        d.district?.toLowerCase().includes(q) ||
        d.licenseNumber?.toLowerCase().includes(q),
    );
  }, [drivers, search]);

  return (
    <PageTransition>
      <Helmet>
        <title>Drivers — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Verified Drivers</h1>
          <p style={{ margin: 0 }}>Registered drivers available for trip dispatch.</p>
        </div>
        <span className="kr-badge kr-badge--neutral">
          {filteredDrivers.length} of {drivers.length} Drivers
        </span>
      </div>

      <div className="kr-toolbar">
        <div className="kr-search-field">
          <Search size={16} className="kr-search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search drivers by name, phone, district, or license"
            className="kr-input kr-search-input"
            placeholder="Search by driver name, phone, district, or license..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {search ? (
          <Button size="sm" variant="ghost" onClick={() => setSearch("")}>
            Clear
          </Button>
        ) : null}
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="table" rows={4} />
      ) : filteredDrivers.length === 0 ? (
        <div className="kr-empty-state">
          <UserCheck size={28} color="var(--color-muted)" aria-hidden="true" />
          <p style={{ margin: 0 }}>
            {drivers.length === 0
              ? "No active drivers found."
              : "No drivers match your search."}
          </p>
        </div>
      ) : (
        <div className="kr-table-wrap">
          <table className="kr-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Phone</th>
                <th>District</th>
                <th>License Number</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrivers.map((d) => (
                <tr key={d._id}>
                  <td><strong>{d.name}</strong></td>
                  <td>{d.phone}</td>
                  <td>{d.district}</td>
                  <td>{d.licenseNumber || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageTransition>
  );
}

export default TransporterDrivers;
