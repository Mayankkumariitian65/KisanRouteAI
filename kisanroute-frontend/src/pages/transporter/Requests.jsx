import { useCallback, useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import BookingCard from "../../components/cards/BookingCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import Modal from "../../components/common/Modal";
import PageTransition from "../../components/common/PageTransition";
import { fetchDrivers } from "../../services/authService";
import { fetchBookings } from "../../services/bookingService";
import { createTrip, fetchMyVehicles } from "../../services/vehicleService";

export function TransporterRequests() {
  const [bookings, setBookings] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [dispatchBooking, setDispatchBooking] = useState(null);
  const [driverId, setDriverId] = useState("");
  const [vehicleId, setVehicleId] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [bRes, dList, vRes] = await Promise.all([
        fetchBookings({ limit: 40 }),
        fetchDrivers(),
        fetchMyVehicles({ limit: 40 }),
      ]);
      setBookings(bRes.data || []);
      setDrivers(dList || []);
      setVehicles(vRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load booking requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchBookings({ limit: 40 }), fetchDrivers(), fetchMyVehicles({ limit: 40 })])
      .then(([bRes, dList, vRes]) => {
        if (!active) return;
        setBookings(bRes.data || []);
        setDrivers(dList || []);
        setVehicles(vRes.data || []);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load booking requests.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!dispatchBooking) return;
    setError("");
    setMessage("");
    try {
      await createTrip({
        bookingId: dispatchBooking._id,
        vehicleId: vehicleId || dispatchBooking.vehicle?._id,
        driverId,
      });
      setDispatchBooking(null);
      setMessage("Trip created and driver dispatched.");
      await load();
    } catch (err) {
      setError(err.message || "Unable to dispatch trip.");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Booking Requests — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Fleet Booking Requests</h1>
          <p style={{ margin: 0 }}>Assign drivers and start trips for confirmed farmer bookings.</p>
        </div>
      </div>

      {error ? <div className="kr-alert kr-alert--error" role="alert">{error}</div> : null}
      {message ? <div className="kr-alert kr-alert--success" role="status">{message}</div> : null}

      {loading ? (
        <Loader rows={4} />
      ) : bookings.length === 0 ? (
        <div className="kr-empty-state">
          <p>No bookings assigned to your fleet vehicles yet.</p>
        </div>
      ) : (
        <div className="kr-grid-2">
          {bookings.map((b) => (
            <BookingCard
              key={b._id}
              booking={b}
              actions={
                ["pending", "confirmed"].includes(b.status) ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setDispatchBooking(b);
                      setVehicleId(b.vehicle?._id || vehicles[0]?._id || "");
                      setDriverId(drivers[0]?._id || "");
                    }}
                  >
                    Assign Driver &amp; Dispatch
                  </Button>
                ) : null
              }
            />
          ))}
        </div>
      )}

      <Modal
        open={Boolean(dispatchBooking)}
        onClose={() => setDispatchBooking(null)}
        title={`Dispatch ${dispatchBooking?.bookingCode || "Booking"}`}
      >
        <form onSubmit={handleDispatch}>
          <div className="kr-field">
            <label className="kr-label" htmlFor="dp-vehicle">Vehicle</label>
            <select
              id="dp-vehicle"
              className="kr-select"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              required
            >
              <option value="">Select vehicle</option>
              {vehicles.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.registrationNumber} ({v.capacityKg} kg)
                </option>
              ))}
            </select>
          </div>
          <div className="kr-field">
            <label className="kr-label" htmlFor="dp-driver">Driver</label>
            <select
              id="dp-driver"
              className="kr-select"
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
              required
            >
              <option value="">Select driver</option>
              {drivers.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name} ({d.phone})
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" style={{ width: "100%" }}>Confirm Trip Dispatch</Button>
        </form>
      </Modal>
    </PageTransition>
  );
}

export default TransporterRequests;
