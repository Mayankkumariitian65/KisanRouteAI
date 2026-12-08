import { useCallback, useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Package, Search } from "lucide-react";
import BookingCard from "../../components/cards/BookingCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { fetchBookings, updateBookingStatus } from "../../services/bookingService";

export function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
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

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.bookingCode?.toLowerCase().includes(q) ||
        b.cropType?.toLowerCase().includes(q) ||
        b.pickupAddress?.toLowerCase().includes(q) ||
        b.pickupDistrict?.toLowerCase().includes(q) ||
        b.farmer?.name?.toLowerCase().includes(q) ||
        b.mandi?.name?.toLowerCase().includes(q)
      );
    });
  }, [bookings, search, statusFilter]);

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
        <span className="kr-badge kr-badge--neutral">
          {filteredBookings.length} of {bookings.length} Bookings
        </span>
      </div>

      <div className="kr-toolbar">
        <div className="kr-search-field">
          <Search size={16} className="kr-search-icon" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search bookings by code, crop, farmer, or mandi"
            className="kr-input kr-search-input"
            placeholder="Search by code, crop, farmer, district, or mandi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter bookings by status"
          className="kr-select"
          style={{ width: "auto" }}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="assigned">Assigned</option>
          <option value="in_transit">In Transit</option>
          <option value="arrived">Arrived</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        {search || statusFilter ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSearch("");
              setStatusFilter("");
            }}
          >
            Clear
          </Button>
        ) : null}
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}

      {loading ? (
        <Loader variant="cards" rows={4} />
      ) : filteredBookings.length === 0 ? (
        <div className="kr-empty-state">
          <Package size={28} color="var(--color-muted)" aria-hidden="true" />
          <p style={{ margin: 0 }}>
            {bookings.length === 0
              ? "No bookings found yet."
              : "No bookings match your current search or filter."}
          </p>
        </div>
      ) : (
        <div className="kr-grid-2">
          {filteredBookings.map((b) => (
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
