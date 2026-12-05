import { MapPin, Truck, Weight } from "lucide-react";
import { STATUS_BADGE_MAP } from "../../utils/constants";
import { formatCurrency } from "../../utils/formatDate";
import { formatVehicleType } from "../../utils/validators";

export function VehicleCard({ vehicle, actions }) {
  const badgeVariant = STATUS_BADGE_MAP[vehicle.status] || "neutral";

  return (
    <article className="kr-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", marginBottom: "0.65rem" }}>
        <div>
          <span style={{ fontSize: "0.8rem", fontWeight: 700, color: "var(--color-primary)" }}>
            {formatVehicleType(vehicle.vehicleType)}
          </span>
          <h3 style={{ margin: "0.1rem 0 0" }}>{vehicle.registrationNumber}</h3>
          {vehicle.modelName ? (
            <span style={{ fontSize: "0.85rem", color: "var(--color-muted)" }}>
              {vehicle.modelName}
            </span>
          ) : null}
        </div>
        <span className={`kr-badge kr-badge--${badgeVariant}`}>{vehicle.status}</span>
      </div>

      <div style={{ display: "grid", gap: "0.4rem", fontSize: "0.9rem", color: "var(--color-muted)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Weight size={15} aria-hidden="true" />
          <span>Capacity: <strong>{vehicle.capacityKg} kg</strong> • Rate: {formatCurrency(vehicle.ratePerKm)}/km</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <MapPin size={15} aria-hidden="true" />
          <span>Base District: {vehicle.baseDistrict}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
          <Truck size={15} aria-hidden="true" />
          <span>
            Driver: {vehicle.driver?.name || "Unassigned"}
            {vehicle.transporter?.name ? ` • Fleet: ${vehicle.transporter.name}` : ""}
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

export default VehicleCard;
