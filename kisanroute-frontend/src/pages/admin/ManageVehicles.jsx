import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Search, Truck } from "lucide-react";
import VehicleCard from "../../components/cards/VehicleCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchVehicles, updateVehicle } from "../../services/vehicleService";

export function ManageVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState("");
  const [verifyFilter, setVerifyFilter] = useState("");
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

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (verifyFilter === "verified" && !v.isVerified) return false;
      if (verifyFilter === "unverified" && v.isVerified) return false;
      if (!q) return true;
      return (
        v.registrationNumber?.toLowerCase().includes(q) ||
        v.modelName?.toLowerCase().includes(q) ||
        v.baseDistrict?.toLowerCase().includes(q) ||
        v.vehicleType?.toLowerCase().includes(q)
      );
    });
  }, [vehicles, search, verifyFilter]);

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
        <span className="kr-badge kr-badge--neutral">
          {filteredVehicles.length} of {vehicles.length} Vehicles
        </span>
      </div>

      <div className="kr-toolbar">
        <div className="kr-search-field">
          <Search size={16} className="kr-search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search vehicles by registration number, model, or district"
            className="kr-input kr-search-input"
            placeholder="Search by registration, model, type, or district..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter by verification status"
          className="kr-select"
          style={{ width: "auto" }}
          value={verifyFilter}
          onChange={(e) => setVerifyFilter(e.target.value)}
        >
          <option value="">All Verification States</option>
          <option value="verified">Verified Only</option>
          <option value="unverified">Pending Verification</option>
        </select>
        {search || verifyFilter ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch("");
              setVerifyFilter("");
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="cards" rows={3} />
      ) : filteredVehicles.length === 0 ? (
        <div className="kr-empty-state">
          <Truck size={28} color="var(--color-muted)" aria-hidden="true" />
          <p style={{ margin: 0 }}>
            {vehicles.length === 0
              ? "No vehicles registered yet."
              : "No vehicles match your search or verification filter."}
          </p>
        </div>
      ) : (
        <div className="kr-grid-3">
          {filteredVehicles.map((v) => (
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
