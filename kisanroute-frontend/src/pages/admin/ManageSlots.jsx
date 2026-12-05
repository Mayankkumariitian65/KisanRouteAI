import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Plus } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import PageTransition from "../../components/common/PageTransition";
import { createSlot, deleteSlot, fetchMandis, fetchSlots } from "../../services/bookingService";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { getTodayIsoDate } from "../../utils/formatDate";

export function ManageSlots() {
  const [mandis, setMandis] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openAdd, setOpenAdd] = useState(false);

  const [form, setForm] = useState({
    mandiId: "",
    date: getTodayIsoDate(),
    startTime: "06:00",
    endTime: "08:00",
    maxCapacityBookings: 15,
  });

  const load = useCallback(async () => {
    setError("");
    try {
      const [mRes, sList] = await Promise.all([
        fetchMandis({ limit: 50 }),
        fetchSlots({}),
      ]);
      const mList = mRes.data || [];
      setMandis(mList);
      setSlots(sList || []);
      if (mList[0]) {
        setForm((prev) => (prev.mandiId ? prev : { ...prev, mandiId: mList[0]._id }));
      }
    } catch (err) {
      setError(err.message || "Failed to load delivery slots.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMandis({ limit: 50 }), fetchSlots({})])
      .then(([mRes, sList]) => {
        if (!active) return;
        const mList = mRes.data || [];
        setMandis(mList);
        setSlots(sList || []);
        if (mList[0]) {
          setForm((prev) => (prev.mandiId ? prev : { ...prev, mandiId: mList[0]._id }));
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load delivery slots.");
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
      await createSlot({
        ...form,
        maxCapacityBookings: Number(form.maxCapacityBookings),
      });
      setOpenAdd(false);
      await load();
    } catch (err) {
      setError(err.message || "Failed to create slot.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteSlot(id);
      await load();
    } catch (err) {
      setError(err.message || "Failed to delete slot.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Manage Slots — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Manage Delivery Slots</h1>
          <p style={{ margin: 0 }}>Configure unloading slot windows and capacity limits per mandi.</p>
        </div>
        <Button onClick={() => setOpenAdd(true)}>
          <Plus size={16} /> Create Slot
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
                <th>Mandi</th>
                <th>Date</th>
                <th>Window</th>
                <th>Booked / Cap</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {slots.map((s) => (
                <tr key={s._id}>
                  <td>{s.mandi?.name || "Mandi"}</td>
                  <td>{s.date}</td>
                  <td>{s.label}</td>
                  <td>{s.bookedCount} / {s.maxCapacityBookings}</td>
                  <td>
                    <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[s.status] || "neutral"}`}>
                      {s.status}
                    </span>
                  </td>
                  <td>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(s._id)}>
                      Close / Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Create Delivery Slot">
        <form onSubmit={handleCreate}>
          <div className="kr-field">
            <label className="kr-label" htmlFor="sl-mandi">Mandi</label>
            <select
              id="sl-mandi"
              className="kr-select"
              value={form.mandiId}
              onChange={(e) => setForm({ ...form, mandiId: e.target.value })}
              required
            >
              {mandis.map((m) => (
                <option key={m._id} value={m._id}>{m.name} ({m.district})</option>
              ))}
            </select>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="sl-date">Date</label>
              <input
                id="sl-date"
                type="date"
                className="kr-input"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="sl-cap">Max Bookings</label>
              <input
                id="sl-cap"
                type="number"
                className="kr-input"
                min={1}
                value={form.maxCapacityBookings}
                onChange={(e) => setForm({ ...form, maxCapacityBookings: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="sl-start">Start Time</label>
              <input
                id="sl-start"
                type="time"
                className="kr-input"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                required
              />
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="sl-end">End Time</label>
              <input
                id="sl-end"
                type="time"
                className="kr-input"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                required
              />
            </div>
          </div>

          <Button type="submit" style={{ width: "100%" }}>Create Slot</Button>
        </form>
      </Modal>
    </PageTransition>
  );
}

export default ManageSlots;
