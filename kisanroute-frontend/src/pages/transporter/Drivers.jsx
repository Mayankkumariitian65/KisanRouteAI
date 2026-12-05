import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchDrivers } from "../../services/authService";

export function TransporterDrivers() {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchDrivers()
      .then((list) => setDrivers(list || []))
      .catch((err) => setError(err.message || "Failed to load drivers."))
      .finally(() => setLoading(false));
  }, []);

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
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : drivers.length === 0 ? (
        <div className="kr-empty-state">
          <p>No active drivers found.</p>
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
              {drivers.map((d) => (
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
