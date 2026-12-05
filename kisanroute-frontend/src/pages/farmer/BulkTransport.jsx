import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Plus, Users } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { fetchMandis } from "../../services/bookingService";
import { createBulkGroup, fetchBulkGroups, joinBulkGroup } from "../../services/bulkService";
import { BIHAR_DISTRICTS, CROP_TYPES, STATUS_BADGE_MAP } from "../../utils/constants";
import { getTodayIsoDate } from "../../utils/formatDate";

export function BulkTransport() {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [mandis, setMandis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [joinTarget, setJoinTarget] = useState(null);
  const [joinQty, setJoinQty] = useState(300);

  const [form, setForm] = useState({
    mandiId: "",
    pickupDistrict: user?.district || "Patna",
    pickupCluster: user?.village || "",
    cropType: "Onion",
    targetDate: getTodayIsoDate(),
    targetCapacityKg: 3000,
    quantityKg: 500,
  });

  const loadData = useCallback(async () => {
    setError("");
    try {
      const [bulkRes, mandiRes] = await Promise.all([
        fetchBulkGroups({ limit: 30 }),
        fetchMandis({ limit: 50 }),
      ]);
      setGroups(bulkRes.data || []);
      const mandiList = mandiRes.data || [];
      setMandis(mandiList);
      if (mandiList[0]) {
        setForm((prev) => (prev.mandiId ? prev : { ...prev, mandiId: mandiList[0]._id }));
      }
    } catch (err) {
      setError(err.message || "Failed to load bulk transport groups.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchBulkGroups({ limit: 30 }), fetchMandis({ limit: 50 })])
      .then(([bulkRes, mandiRes]) => {
        if (!active) return;
        setGroups(bulkRes.data || []);
        const mandiList = mandiRes.data || [];
        setMandis(mandiList);
        if (mandiList[0]) {
          setForm((prev) => (prev.mandiId ? prev : { ...prev, mandiId: mandiList[0]._id }));
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load bulk transport groups.");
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
    setMessage("");
    try {
      await createBulkGroup({
        ...form,
        targetCapacityKg: Number(form.targetCapacityKg),
        quantityKg: Number(form.quantityKg),
      });
      setCreateOpen(false);
      setMessage("Bulk transport group created.");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to create bulk group.");
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!joinTarget) return;
    setError("");
    setMessage("");
    try {
      await joinBulkGroup(joinTarget._id, {
        quantityKg: Number(joinQty),
        pickupVillage: user?.village || user?.district,
      });
      setJoinTarget(null);
      setMessage("Successfully joined bulk transport group.");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to join bulk group.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Bulk Transport — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Bulk Transport Groups</h1>
          <p style={{ margin: 0 }}>
            Pool loads with nearby farmers heading to the same mandi to share vehicle capacity.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} /> Start Bulk Group
        </Button>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}
      {message ? <div className="kr-alert kr-alert--success" role="status">{message}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : groups.length === 0 ? (
        <div className="kr-empty-state">
          <p>No active bulk transport groups right now.</p>
          <Button onClick={() => setCreateOpen(true)}>Create First Bulk Group</Button>
        </div>
      ) : (
        <div className="kr-grid-2">
          {groups.map((g) => {
            const pct = Math.min(
              100,
              Math.round(((g.currentWeightKg || 0) / (g.targetCapacityKg || 1)) * 100),
            );
            return (
              <article key={g._id} className="kr-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", marginBottom: "0.75rem" }}>
                  <div>
                    <span style={{ fontSize: "0.82rem", color: "var(--color-primary)", fontWeight: 700 }}>
                      {g.pickupDistrict} {g.pickupCluster ? `• ${g.pickupCluster}` : ""}
                    </span>
                    <h3 style={{ margin: "0.15rem 0 0" }}>
                      {g.cropType} &rarr; {g.mandi?.name || "Mandi"}
                    </h3>
                  </div>
                  <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[g.status] || "neutral"}`}>
                    {g.status}
                  </span>
                </div>

                <p style={{ fontSize: "0.9rem", marginBottom: "0.65rem" }}>
                  Date: <strong>{g.targetDate}</strong> • Members: {g.members?.length || 0} •{" "}
                  Est. Savings: ~{g.discountPercent || 20}%
                </p>

                <div style={{ marginBottom: "0.85rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", marginBottom: "0.3rem" }}>
                    <span>Pooled Weight</span>
                    <strong>{g.currentWeightKg} / {g.targetCapacityKg} kg ({pct}%)</strong>
                  </div>
                  <div style={{ height: "8px", borderRadius: "999px", background: "var(--color-tint)", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", background: "var(--color-primary)" }} />
                  </div>
                </div>

                {["forming", "matched"].includes(g.status) ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setJoinTarget(g);
                      setJoinQty(300);
                    }}
                  >
                    <Users size={15} /> Join This Group
                  </Button>
                ) : null}
              </article>
            );
          })}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Bulk Transport Group">
        <form onSubmit={handleCreate}>
          <div className="kr-field">
            <label className="kr-label" htmlFor="bg-mandi">Destination Mandi</label>
            <select
              id="bg-mandi"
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
              <label className="kr-label" htmlFor="bg-district">Pickup District</label>
              <select
                id="bg-district"
                className="kr-select"
                value={form.pickupDistrict}
                onChange={(e) => setForm({ ...form, pickupDistrict: e.target.value })}
              >
                {BIHAR_DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="bg-crop">Crop Type</label>
              <select
                id="bg-crop"
                className="kr-select"
                value={form.cropType}
                onChange={(e) => setForm({ ...form, cropType: e.target.value })}
              >
                {CROP_TYPES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="bg-date">Target Date</label>
              <input
                id="bg-date"
                type="date"
                className="kr-input"
                min={getTodayIsoDate()}
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                required
              />
            </div>
            <div className="kr-field">
              <label className="kr-label" htmlFor="bg-target">Target Capacity (kg)</label>
              <input
                id="bg-target"
                type="number"
                className="kr-input"
                min={500}
                value={form.targetCapacityKg}
                onChange={(e) => setForm({ ...form, targetCapacityKg: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="kr-field">
            <label className="kr-label" htmlFor="bg-qty">Your Contribution (kg)</label>
            <input
              id="bg-qty"
              type="number"
              className="kr-input"
              min={10}
              value={form.quantityKg}
              onChange={(e) => setForm({ ...form, quantityKg: e.target.value })}
              required
            />
          </div>

          <Button type="submit" style={{ width: "100%" }}>Create Bulk Group</Button>
        </form>
      </Modal>

      <Modal
        open={Boolean(joinTarget)}
        onClose={() => setJoinTarget(null)}
        title={`Join ${joinTarget?.cropType || ""} Group`}
      >
        <form onSubmit={handleJoin}>
          <div className="kr-field">
            <label className="kr-label" htmlFor="join-qty">Your Load Quantity (kg)</label>
            <input
              id="join-qty"
              type="number"
              className="kr-input"
              min={10}
              value={joinQty}
              onChange={(e) => setJoinQty(e.target.value)}
              required
              autoFocus
            />
          </div>
          <Button type="submit" style={{ width: "100%" }}>Confirm &amp; Join Group</Button>
        </form>
      </Modal>
    </PageTransition>
  );
}

export default BulkTransport;
