import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Plus } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import PageTransition from "../../components/common/PageTransition";
import { createMandi, deleteMandi, fetchMandis } from "../../services/bookingService";
import { BIHAR_DISTRICTS } from "../../utils/constants";

export function ManageMandis() {
  const [mandis, setMandis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    name: "",
    code: "",
    district: "Patna",
    address: "",
    gateCount: 2,
    dailyCapacityTons: 250,
  });

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchMandis({ includeInactive: "true", limit: 100 });
      setMandis(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load mandis.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchMandis({ includeInactive: "true", limit: 100 })
      .then((res) => {
        if (active) setMandis(res.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load mandis.");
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
      await createMandi({
        ...form,
        gateCount: Number(form.gateCount),
        dailyCapacityTons: Number(form.dailyCapacityTons),
      });
      setOpenAdd(false);
      setForm({ name: "", code: "", district: "Patna", address: "", gateCount: 2, dailyCapacityTons: 250 });
      await load();
    } catch (err) {
      setError(err.message || "Failed to create mandi.");
    }
  };

  const handleDeactivate = async (id) => {
    try {
      await deleteMandi(id);
      await load();
    } catch (err) {
      setError(err.message || "Unable to deactivate mandi.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Manage Mandis — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Manage Mandis</h1>
          <p style={{ margin: 0 }}>Create and manage agricultural market yards across districts.</p>
        </div>
        <Button onClick={() => setOpenAdd(true)}>
          <Plus size={16} /> Add Mandi
        </Button>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : (
        <div className="kr-table-wrap">
          <table className="kr-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>District</th>
                <th>Gates</th>
                <th>Daily Capacity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {mandis.map((m) => (
                <tr key={m._id}>
                  <td><strong>{m.code}</strong></td>
                  <td>{m.name}</td>
                  <td>{m.district}</td>
                  <td>{m.gateCount}</td>
                  <td>{m.dailyCapacityTons} tons</td>
                  <td>
                    <span className={`kr-badge ${m.isActive ? "kr-badge--success" : "kr-badge--neutral"}`}>
                      {m.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    {m.isActive ? (
                      <Button variant="danger" size="sm" onClick={() => handleDeactivate(m._id)}>
                        Deactivate
                      </Button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add New Mandi">
        <form onSubmit={handleCreate}>
          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="mn-name">Mandi Name</label>
              <input
                id="mn-name"
                type="text"
                className="kr-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="mn-code">Mandi Code</label>
              <input
                id="mn-code"
                type="text"
                className="kr-input"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                required
                placeholder="PAT-MSH"
              />
            </div>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="mn-dist">District</label>
              <select
                id="mn-dist"
                className="kr-select"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="mn-gates">Gate Count</label>
              <input
                id="mn-gates"
                type="number"
                className="kr-input"
                min={1}
                value={form.gateCount}
                onChange={(e) => setForm({ ...form, gateCount: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="kr-field">
            <label className="kr-label" htmlFor="mn-addr">Address</label>
            <input
              id="mn-addr"
              type="text"
              className="kr-input"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>

          <Button type="submit" style={{ width: "100%" }}>Create Mandi</Button>
        </form>
      </Modal>
    </PageTransition>
  );
}

export default ManageMandis;
