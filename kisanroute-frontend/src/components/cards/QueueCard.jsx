import { Clock, DoorOpen } from "lucide-react";
import { STATUS_BADGE_MAP } from "../../utils/constants";

export function QueueCard({ token, actions }) {
  const badgeVariant = STATUS_BADGE_MAP[token.status] || "neutral";

  return (
    <article className="kr-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.65rem" }}>
        <div>
          <span style={{ fontSize: "0.78rem", color: "var(--color-muted)" }}>
            {token.mandi?.name || "Mandi Queue"}
          </span>
          <h3 style={{ margin: "0.1rem 0 0" }}>{token.tokenNumber}</h3>
        </div>
        <span className={`kr-badge kr-badge--${badgeVariant}`}>
          {String(token.status).replace(/_/g, " ")}
        </span>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.9rem", color: "var(--color-muted)" }}>
        <span>Position: <strong>#{token.position || 0}</strong></span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <DoorOpen size={15} aria-hidden="true" /> Gate {token.gateNumber}
        </span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <Clock size={15} aria-hidden="true" /> Est. Wait: ~{token.estimatedWaitMinutes || 0} min
        </span>
      </div>

      {actions ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1rem" }}>
          {actions}
        </div>
      ) : null}
    </article>
  );
}

export default QueueCard;
