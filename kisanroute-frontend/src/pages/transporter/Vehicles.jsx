import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Plus, UserCheck } from "lucide-react";
import VehicleCard from "../../components/cards/VehicleCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import PageTransition from "../../components/common/PageTransition";
import { fetchDrivers } from "../../services/authService";
import {
  createVehicle,
  fetchMyVehicles,
  updateVehicle,
} from "../../services/vehicleService";
import { BIHAR_DISTRICTS, VEHICLE_TYPES } from "../../utils/constants";

export function TransporterVehicles() {
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openAdd, setOpenAdd] = useState(false);
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedDriverId, setSelectedDriverId] = useState("");

  const [form, setForm] = useState({
    registrationNumber: "",
    vehicleType: "mini_truck",
    modelName: "",
    capacityKg: 1500,
    ratePerKm: 24,
    baseDistrict: "Patna",
    driverId: "",
  });

  const load = useCallback(async () => {
    setError("");
    try {
      const [vRes, driverList] = await Promise.all([
        fetchMyVehicles({ limit: 50 }),
        fetchDrivers(),
      ]);
      setVehicles(vRes.data || []);
      setDrivers(driverList || []);
    } catch (err) {
      setError(err.message || "Failed to load vehicles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMyVehicles({ limit: 50 }), fetchDrivers()])
      .then(([vRes, driverList]) => {
        if (!active) return;
        setVehicles(vRes.data || []);
        setDrivers(driverList || []);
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

  const handleCreate = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await createVehicle({
        ...form,
        capacityKg: Number(form.capacityKg),
        ratePerKm: Number(form.ratePerKm),
        driverId: form.driverId || undefined,
      });
      setOpenAdd(false);
      setForm({
        registrationNumber: "",
        vehicleType: "mini_truck",
        modelName: "",
        capacityKg: 1500,
        ratePerKm: 24,
        baseDistrict: "Patna",
        driverId: "",
      });
      await load();
    } catch (err) {
      setError(err.message || "Failed to add vehicle.");
    }
  };

  const handleToggleMaintenance = async (vehicle) => {
    const nextStatus = vehicle.status === "available" ? "maintenance" : "available";
    try {
      await updateVehicle(vehicle._id, { status: nextStatus });
      await load();
    } catch (err) {
      setError(err.message || "Unable to update vehicle status.");
    }
  };

  const handleAssignDriver = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    setError("");
    try {
      await updateVehicle(assignTarget._id, { driverId: selectedDriverId || null });
      setAssignTarget(null);
      await load();
    } catch (err) {
      setError(err.message || "Unable to assign driver.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>My Vehicles — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>My Fleet Vehicles</h1>
          <p style={{ margin: 0 }}>Register vehicles, assign drivers, and manage availability.</p>
        </div>
        <Button onClick={() => setOpenAdd(true)}>
          <Plus size={16} /> Register Vehicle
        </Button>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : vehicles.length === 0 ? (
        <div className="kr-empty-state">
          <p>No vehicles registered yet.</p>
          <Button onClick={() => setOpenAdd(true)}>Add First Vehicle</Button>
        </div>
      ) : (
        <div className="kr-grid-3">
          {vehicles.map((v) => (
            <VehicleCard
              key={v._id}
              vehicle={v}
              actions={
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setAssignTarget(v);
                      setSelectedDriverId(v.driver?._id || "");
                    }}
                  >
                    <UserCheck size={14} /> Assign Driver
                  </Button>
                  {["available", "maintenance"].includes(v.status) ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleMaintenance(v)}
                    >
                      {v.status === "available" ? "Set Maintenance" : "Mark Available"}
                    </Button>
                  ) : null}
                </>
              }
            />
          ))}
        </div>
      )}

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Register Fleet Vehicle">
        <form onSubmit={handleCreate}>
          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="vh-reg">Registration Number</label>
              <input
                id="vh-reg"
                type="text"
                className="kr-input"
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value.toUpperCase() })}
                required
                placeholder="BR01GA4521"
              />
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="vh-type">Vehicle Type</label>
              <select
                id="vh-type"
                className="kr-select"
                value={form.vehicleType}
                onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt.value} value={vt.value}>{vt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="vh-cap">Capacity (kg)</label>
              <input
                id="vh-cap"
                type="number"
                className="kr-input"
                min={100}
                value={form.capacityKg}
                onChange={(e) => setForm({ ...form, capacityKg: e.target.value })}
                required
              />
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="vh-rate">Rate per km (INR)</label>
              <input
                id="vh-rate"
                type="number"
                className="kr-input"
                min={1}
                value={form.ratePerKm}
                onChange={(e) => setForm({ ...form, ratePerKm: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="vh-dist">Base District</label>
              <select
                id="vh-dist"
                className="kr-select"
                value={form.baseDistrict}
                onChange={(e) => setForm({ ...form, baseDistrict: e.target.value })}
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="vh-drv">Assign Driver (Optional)</label>
              <select
                id="vh-drv"
                className="kr-select"
                value={form.driverId}
                onChange={(e) => setForm({ ...form, driverId: e.target.value })}
              >
                <option value="">Unassigned</option>
                {drivers.map((d) => (
                  <option key={d._id} value={d._id}>{d.name} ({d.phone})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="kr-field">
            <label className="kr-label" htmlFor="vh-model">Model Name (Optional)</label>
            <input
              id="vh-model"
              type="text"
              className="kr-input"
              value={form.modelName}
              onChange={(e) => setForm({ ...form, modelName: e.target.value })}
              placeholder="e.g. Tata Ace Gold"
            />
          </div>

          <Button type="submit" style={{ width: "100%" }}>Save Vehicle</Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Driver — ${assignTarget?.registrationNumber || ""}`}
      >
        <form onSubmit={handleAssignDriver}>
          <div className="kr-field">
            <label className="kr-label" htmlFor="assign-drv">Select Driver</label>
            <select
              id="assign-drv"
              className="kr-select"
              value={selectedDriverId}
              onChange={(e) => setSelectedDriverId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {drivers.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.phone})
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" style={{ width: "100%" }}>Save Assignment</Button>
        </form>
      </Modal>
    </PageTransition>
  );
}

export default TransporterVehicles;
