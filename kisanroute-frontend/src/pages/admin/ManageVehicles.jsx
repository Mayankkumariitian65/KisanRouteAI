import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import VehicleCard from "../../components/cards/VehicleCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchVehicles, updateVehicle } from "../../services/vehicleService";

export function ManageVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchVehicles({ limit: 60 });
      setVehicles(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load vehicles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchVehicles({ limit: 60 })
      .then((res) => {
        if (active) setVehicles(res.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load vehicles.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleVerifyToggle = async (v) => {
    try {
      await updateVehicle(v._id, { isVerified: !v.isVerified });
      await load();
    } catch (err) {
      setError(err.message || "Failed to update verification.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Manage Vehicles — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Manage Fleet Vehicles</h1>
          <p style={{ margin: 0 }}>Verify and monitor registered transport vehicles.</p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : vehicles.length === 0 ? (
        <div className="kr-empty-state"><p>No vehicles registered.</p></div>
      ) : (
        <div className="kr-grid-3">
          {vehicles.map((v) => (
            <VehicleCard
              key={v._id}
              vehicle={v}
              actions={
                <Button
                  size="sm"
                  variant={v.isVerified ? "secondary" : "lime"}
                  onClick={() => handleVerifyToggle(v)}
                >
                  {v.isVerified ? "Verified (Revoke)" : "Verify Vehicle"}
                </Button>
              }
            />
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export default ManageVehicles;
