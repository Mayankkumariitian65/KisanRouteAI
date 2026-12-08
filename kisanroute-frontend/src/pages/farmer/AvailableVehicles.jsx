import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import VehicleCard from "../../components/cards/VehicleCard";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchVehicles } from "../../services/vehicleService";
import { BIHAR_DISTRICTS, VEHICLE_TYPES } from "../../utils/constants";

export function AvailableVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [district, setDistrict] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchVehicles({
      status: "available",
      district: district || undefined,
      vehicleType: vehicleType || undefined,
      limit: 40,
    })
      .then((res) => {
        if (active) {
          setVehicles(res.data || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load available vehicles.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [district, vehicleType]);

  return (
    <PageTransition>
      <Helmet>
        <title>Available Vehicles — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Available Vehicles</h1>
          <p style={{ margin: 0 }}>Browse verified tractors, pickups, and trucks ready for dispatch.</p>
        </div>
      </div>

      <div className="kr-card" style={{ marginBottom: "1.25rem" }}>
        <div className="kr-form-grid">
          <div className="kr-field" style={{ marginBottom: 0 }}>
            <label className="kr-label" htmlFor="av-district">Filter by District</label>
            <select
              id="av-district"
              className="kr-select"
              value={district}
              onChange={(e) => {
                setLoading(true);
                setDistrict(e.target.value);
              }}
            >
              <option value="">All Districts</option>
              {BIHAR_DISTRICTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div className="kr-field" style={{ marginBottom: 0 }}>
            <label className="kr-label" htmlFor="av-type">Vehicle Type</label>
            <select
              id="av-type"
              className="kr-select"
              value={vehicleType}
              onChange={(e) => {
                setLoading(true);
                setVehicleType(e.target.value);
              }}
            >
              <option value="">All Types</option>
              {VEHICLE_TYPES.map((vt) => (
                <option key={vt.value} value={vt.value}>{vt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="cards" rows={3} />
      ) : vehicles.length === 0 ? (
        <div className="kr-empty-state">
          <p>No available vehicles match these filters right now.</p>
        </div>
      ) : (
        <div className="kr-grid-3">
          {vehicles.map((v) => (
            <VehicleCard
              key={v._id}
              vehicle={v}
              actions={
                <Link to="/farmer/book-transport" className="kr-btn kr-btn--primary kr-btn--sm">
                  Book This Vehicle
                </Link>
              }
            />
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export default AvailableVehicles;
