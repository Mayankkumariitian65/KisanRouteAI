import { Calendar, MapPin, Package, Truck } from "lucide-react";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { formatCurrency } from "../../utils/formatDate";

export function BookingCard({ booking, actions }) {
  const badgeVariant = STATUS_BADGE_MAP[booking.status] || "neutral";

  return (
    <article className="kr-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", marginBottom: "0.75rem" }}>
        <div>
          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--color-primary)" }}>
            {booking.bookingCode || "BOOKING"}
          </span>
          <h3 style={{ margin: "0.15rem 0 0" }}>
            {booking.cropType} ({booking.quantityKg} kg)
          </h3>
        </div>
        <span className={`kr-badge kr-badge--${badgeVariant}`}>
          {String(booking.status || "").replace(/_/g, " ")}
        </span>
      </div>

      <div style={{ display: "grid", gap: "0.45rem", fontSize: "0.9rem", color: "var(--color-muted)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <MapPin size={16} aria-hidden="true" />
          <span>
            {booking.pickupAddress}, {booking.pickupDistrict} &rarr;{" "}
            <strong>{booking.mandi?.name || "Mandi"}</strong>
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Calendar size={16} aria-hidden="true" />
          <span>
            Date: {booking.scheduledDate}
            {booking.slot?.label ? ` • Slot: ${booking.slot.label}` : ""}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Truck size={16} aria-hidden="true" />
          <span>
            Vehicle: {booking.vehicle?.registrationNumber || "Pending assignment"}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Package size={16} aria-hidden="true" />
          <span>
            Est. Distance: {booking.distanceKm || 0} km • Est. Fare:{" "}
            <strong>{formatCurrency(booking.estimatedFare)}</strong>
          </span>
        </div>
      </div>

      {actions ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1rem" }}>
          {actions}
        </div>
      ) : null}
    </article>
  );
}

export default BookingCard;
