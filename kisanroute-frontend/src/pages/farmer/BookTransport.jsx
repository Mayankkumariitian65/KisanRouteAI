import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Sparkles } from "lucide-react";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import {
  createBooking,
  fetchBookingAiAdvice,
  fetchMandis,
  fetchSlots,
} from "../../services/bookingService";
import { fetchVehicles } from "../../services/vehicleService";
import { BIHAR_DISTRICTS, CROP_TYPES } from "../../utils/constants";
import { formatCurrency, getTodayIsoDate } from "../../utils/formatDate";

export function BookTransport() {
  const { user } = useAuth();
  const { reload: reloadNotifications } = useNotifications();
  const [mandis, setMandis] = useState([]);
  const [slots, setSlots] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loadingInit, setLoadingInit] = useState(true);

  const [form, setForm] = useState({
    mandiId: "",
    slotId: "",
    vehicleId: "",
    cropType: "Potato",
    quantityKg: 500,
    pickupAddress: user?.address || user?.village || "",
    pickupDistrict: user?.district || "Patna",
    scheduledDate: getTodayIsoDate(),
    notes: "",
  });

  const [advice, setAdvice] = useState(null);
  const [adviceLoading, setAdviceLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successInfo, setSuccessInfo] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchMandis({ limit: 50 }),
      fetchVehicles({ status: "available", limit: 50 }),
    ])
      .then(([mandiRes, vehicleRes]) => {
        if (!active) return;
        const mandiList = mandiRes.data || [];
        setMandis(mandiList);
        setVehicles(vehicleRes.data || []);
        if (mandiList[0]) {
          setForm((prev) => ({ ...prev, mandiId: mandiList[0]._id }));
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load mandis and vehicles.");
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!form.mandiId || !form.scheduledDate) return undefined;
    let active = true;
    fetchSlots({ mandiId: form.mandiId, date: form.scheduledDate, status: "open" })
      .then((list) => {
        if (active) setSlots(list || []);
      })
      .catch(() => {
        if (active) setSlots([]);
      });
    return () => {
      active = false;
    };
  }, [form.mandiId, form.scheduledDate]);

  const compatibleVehicles = vehicles.filter(
    (v) => v.capacityKg >= Number(form.quantityKg || 0),
  );
  const selectedVehicle = vehicles.find((v) => v._id === form.vehicleId) || null;
  const selectedMandi = mandis.find((m) => m._id === form.mandiId) || null;

  const handleGetAdvice = async () => {
    setAdviceLoading(true);
    setError("");
    try {
      const data = await fetchBookingAiAdvice({
        mandiId: form.mandiId,
        cropType: form.cropType,
        quantityKg: Number(form.quantityKg),
        district: form.pickupDistrict,
      });
      setAdvice(data);
    } catch (err) {
      setError(err.message || "Unable to fetch transport advice.");
    } finally {
      setAdviceLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessInfo(null);
    setSubmitting(true);

    try {
      const res = await createBooking({
        ...form,
        quantityKg: Number(form.quantityKg),
        slotId: form.slotId || undefined,
        vehicleId: form.vehicleId || undefined,
      });
      setSuccessInfo(res);
      await reloadNotifications();
    } catch (err) {
      setError(err.message || "Booking creation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Book Transport — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Book Transport</h1>
          <p style={{ margin: 0 }}>
            Schedule a pickup from your farm to a verified Bihar mandi with optional delivery slot reservation.
          </p>
        </div>
        <Button variant="lime" size="sm" onClick={handleGetAdvice} loading={adviceLoading}>
          <Sparkles size={16} /> Get AI Route &amp; Load Tip
        </Button>
      </div>

      {error ? (
        <div className="kr-alert kr-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      {successInfo ? (
        <div className="kr-alert kr-alert--success" role="status">
          <div>
            <strong>Booking Confirmed ({successInfo.data?.bookingCode})</strong>
            <div style={{ fontSize: "0.9rem", marginTop: "0.25rem" }}>
              Estimated Distance: {successInfo.data?.distanceKm} km • Estimated Fare:{" "}
              {formatCurrency(successInfo.data?.estimatedFare)} • Est. Transit Time:{" "}
              ~{successInfo.etaEstimate?.estimatedMinutes} mins (estimate)
            </div>
          </div>
        </div>
      ) : null}

      {advice ? (
        <div className="kr-alert kr-alert--info" style={{ display: "grid", gap: "0.35rem" }}>
          <strong>
            Transport Recommendation (
            {advice.isAiGenerated
              ? "Gemini AI"
              : "Rule-Based Logistics Heuristic — Demo / Offline Mode"}
            )
          </strong>
          <span>Recommended Slot: {advice.recommendedSlot}</span>
          <span>Vehicle Match: {advice.vehicleRecommendation}</span>
          <span>Queue Tip: {advice.queueTip}</span>
          <span>Packing Tip: {advice.packingTip}</span>
          <span>{advice.bulkSuggestion}</span>
        </div>
      ) : null}

      {loadingInit ? (
        <Loader rows={4} />
      ) : (
        <form className="kr-card" onSubmit={handleSubmit}>
          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="bk-mandi">Destination Mandi</label>
              <select
                id="bk-mandi"
                className="kr-select"
                value={form.mandiId}
                onChange={(e) => setForm({ ...form, mandiId: e.target.value, slotId: "" })}
                required
              >
                <option value="">Select mandi</option>
                {mandis.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.district})
                  </option>
                ))}
              </select>
            </div>

            <div className="kr-field">
              <label className="kr-label" htmlFor="bk-date">Scheduled Date</label>
              <input
                id="bk-date"
                type="date"
                className="kr-input"
                min={getTodayIsoDate()}
                value={form.scheduledDate}
                onChange={(e) => setForm({ ...form, scheduledDate: e.target.value, slotId: "" })}
                required
              />
            </div>

            <div className="kr-field">
              <label className="kr-label" htmlFor="bk-crop">Crop Type</label>
              <select
                id="bk-crop"
                className="kr-select"
                value={form.cropType}
                onChange={(e) => setForm({ ...form, cropType: e.target.value })}
              >
                {CROP_TYPES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="kr-field">
              <label className="kr-label" htmlFor="bk-qty">Quantity (kg)</label>
              <input
                id="bk-qty"
                type="number"
                className="kr-input"
                min={10}
                max={50000}
                value={form.quantityKg}
                onChange={(e) => setForm({ ...form, quantityKg: e.target.value, vehicleId: "" })}
                required
              />
            </div>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="bk-district">Pickup District</label>
              <select
                id="bk-district"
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
              <label className="kr-label" htmlFor="bk-address">Pickup Address / Village</label>
              <input
                id="bk-address"
                type="text"
                className="kr-input"
                value={form.pickupAddress}
                onChange={(e) => setForm({ ...form, pickupAddress: e.target.value })}
                required
                placeholder="Ward / Village / Landmark"
              />
            </div>
          </div>

          <div className="kr-form-grid">
            <div className="kr-field">
              <label className="kr-label" htmlFor="bk-slot">Delivery Slot (Optional)</label>
              <select
                id="bk-slot"
                className="kr-select"
                value={form.slotId}
                onChange={(e) => setForm({ ...form, slotId: e.target.value })}
              >
                <option value="">No slot selected ({slots.length} open)</option>
                {slots.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.label} ({s.maxCapacityBookings - s.bookedCount} left)
                  </option>
                ))}
              </select>
            </div>

            <div className="kr-field">
              <label className="kr-label" htmlFor="bk-vehicle">Preferred Available Vehicle (Optional)</label>
              <select
                id="bk-vehicle"
                className="kr-select"
                value={form.vehicleId}
                onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
              >
                <option value="">
                  Auto / Assign Later ({compatibleVehicles.length} matching capacity)
                </option>
                {compatibleVehicles.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.registrationNumber} — {v.capacityKg} kg ({v.baseDistrict}, {formatCurrency(v.ratePerKm)}/km)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="kr-field">
            <label className="kr-label" htmlFor="bk-notes">Loading Notes (Optional)</label>
            <textarea
              id="bk-notes"
              className="kr-textarea"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Any gate instructions, crate packing info, or landmark"
            />
          </div>

          <div
            className="kr-alert kr-alert--info"
            style={{ justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}
          >
            <div>
              <strong>Booking Summary:</strong> {form.quantityKg} kg {form.cropType} from{" "}
              {form.pickupDistrict} to {selectedMandi?.name || "selected mandi"} on{" "}
              {form.scheduledDate}
              {selectedVehicle
                ? ` • Vehicle: ${selectedVehicle.registrationNumber} (${formatCurrency(selectedVehicle.ratePerKm)}/km)`
                : ""}
            </div>
            <span style={{ fontSize: "0.82rem" }}>
              Final distance &amp; fare estimate calculated by backend upon submission.
            </span>
          </div>

          <Button type="submit" loading={submitting}>
            Submit Transport Booking
          </Button>
        </form>
      )}
    </PageTransition>
  );
}

export default BookTransport;
