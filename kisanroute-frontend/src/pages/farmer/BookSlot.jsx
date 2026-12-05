import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchMandis, fetchSlots } from "../../services/bookingService";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { getTodayIsoDate } from "../../utils/formatDate";

export function BookSlot() {
  const [mandis, setMandis] = useState([]);
  const [mandiId, setMandiId] = useState("");
  const [date, setDate] = useState(getTodayIsoDate());
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchMandis({ limit: 50 })
      .then((res) => {
        if (!active) return;
        const list = res.data || [];
        setMandis(list);
        if (list[0]) {
          setMandiId(list[0]._id);
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || "Failed to load mandis.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!mandiId) return undefined;
    let active = true;
    fetchSlots({ mandiId, date })
      .then((list) => {
        if (active) {
          setSlots(list || []);
          setError("");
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
  }, [mandiId, date]);

  return (
    <PageTransition>
      <Helmet>
        <title>Mandi Delivery Slots — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Delivery Slots</h1>
          <p style={{ margin: 0 }}>
            Inspect open mandi unloading windows and attach one directly when booking transport.
          </p>
        </div>
        <Link to="/farmer/book-transport" className="kr-btn kr-btn--primary kr-btn--sm">
          Book Transport with Slot
        </Link>
      </div>

      <div className="kr-card" style={{ marginBottom: "1.25rem" }}>
        <div className="kr-form-grid">
          <div className="kr-field" style={{ marginBottom: 0 }}>
            <label className="kr-label" htmlFor="slot-mandi">Mandi</label>
            <select
              id="slot-mandi"
              className="kr-select"
              value={mandiId}
              onChange={(e) => {
                setLoading(true);
                setMandiId(e.target.value);
              }}
            >
              {mandis.map((m) => (
                <option key={m._id} value={m._id}>{m.name} ({m.district})</option>
              ))}
            </select>
          </div>
          <div className="kr-field" style={{ marginBottom: 0 }}>
            <label className="kr-label" htmlFor="slot-date">Date</label>
            <input
              id="slot-date"
              type="date"
              className="kr-input"
              value={date}
              onChange={(e) => {
                setLoading(true);
                setDate(e.target.value);
              }}
            />
          </div>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={3} />
      ) : slots.length === 0 ? (
        <div className="kr-empty-state">
          <p>No delivery slots configured for this mandi and date.</p>
        </div>
      ) : (
        <div className="kr-grid-3">
          {slots.map((slot) => {
            const remaining = Math.max(0, slot.maxCapacityBookings - slot.bookedCount);
            return (
              <article key={slot._id} className="kr-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <strong>{slot.label || `${slot.startTime} - ${slot.endTime}`}</strong>
                  <span className={`kr-badge kr-badge--${STATUS_BADGE_MAP[slot.status] || "neutral"}`}>
                    {slot.status}
                  </span>
                </div>
                <p style={{ fontSize: "0.88rem", marginBottom: "0.75rem" }}>
                  Date: {slot.date} • Remaining spots: <strong>{remaining}</strong> / {slot.maxCapacityBookings}
                </p>
                {slot.status === "open" ? (
                  <Link to="/farmer/book-transport" className="kr-btn kr-btn--secondary kr-btn--sm">
                    Reserve via Booking
                  </Link>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </PageTransition>
  );
}

export default BookSlot;
