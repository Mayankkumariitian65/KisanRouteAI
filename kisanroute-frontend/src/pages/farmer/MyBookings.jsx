import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import BookingCard from "../../components/cards/BookingCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchBookings, updateBookingStatus } from "../../services/bookingService";

export function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchBookings({
        status: statusFilter || undefined,
        limit: 40,
      });
      setBookings(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    let active = true;
    fetchBookings({ status: statusFilter || undefined, limit: 40 })
      .then((res) => {
        if (active) {
          setBookings(res.data || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load bookings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter]);

  const handleCancel = async (id) => {
    setError("");
    try {
      await updateBookingStatus(id, "cancelled");
      await load();
    } catch (err) {
      setError(err.message || "Unable to cancel booking.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>My Bookings — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>My Bookings</h1>
          <p style={{ margin: 0 }}>Track all transport bookings, slots, and fare estimates.</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", alignItems: "center" }}>
          <select
            aria-label="Filter bookings by status"
            className="kr-select"
            style={{ width: "auto" }}
            value={statusFilter}
            onChange={(e) => {
              setLoading(true);
              setStatusFilter(e.target.value);
            }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="assigned">Assigned</option>
            <option value="in_transit">In Transit</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Link to="/farmer/book-transport" className="kr-btn kr-btn--primary kr-btn--sm">
            New Booking
          </Link>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="cards" rows={4} />
      ) : bookings.length === 0 ? (
        <div className="kr-empty-state">
          <p>No bookings found for the selected filter.</p>
          <Link to="/farmer/book-transport" className="kr-btn kr-btn--primary kr-btn--sm">
            Book Transport
          </Link>
        </div>
      ) : (
        <div className="kr-grid-2">
          {bookings.map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              actions={
                ["pending", "confirmed", "assigned"].includes(booking.status) ? (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleCancel(booking._id)}
                  >
                    Cancel Booking
                  </Button>
                ) : null
              }
            />
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export default MyBookings;
