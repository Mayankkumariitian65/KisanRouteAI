import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import BookingCard from "../../components/cards/BookingCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchBookings, updateBookingStatus } from "../../services/bookingService";

export function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetchBookings({ limit: 50 });
      setBookings(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchBookings({ limit: 50 })
      .then((res) => {
        if (active) setBookings(res.data || []);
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
  }, []);

  const handleStatus = async (id, status) => {
    try {
      await updateBookingStatus(id, status);
      await load();
    } catch (err) {
      setError(err.message || "Failed to update booking.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Manage Bookings — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>All Transport Bookings</h1>
          <p style={{ margin: 0 }}>Monitor and manage booking lifecycles across mandis.</p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : bookings.length === 0 ? (
        <div className="kr-empty-state"><p>No bookings found.</p></div>
      ) : (
        <div className="kr-grid-2">
          {bookings.map((b) => (
            <BookingCard
              key={b._id}
              booking={b}
              actions={
                b.status === "pending" ? (
                  <>
                    <Button size="sm" onClick={() => handleStatus(b._id, "confirmed")}>
                      Confirm
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleStatus(b._id, "cancelled")}>
                      Cancel
                    </Button>
                  </>
                ) : null
              }
            />
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export default ManageBookings;
