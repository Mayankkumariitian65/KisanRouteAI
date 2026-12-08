import { AlertTriangle, CheckCircle2, Clock, Info, Navigation, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const PROGRESS_STEPS = [
  { key: "assigned", label: "Assigned" },
  { key: "en_route_pickup", label: "En Route" },
  { key: "loaded", label: "Loaded" },
  { key: "in_transit", label: "In Transit" },
  { key: "arrived_mandi", label: "At Mandi" },
  { key: "completed", label: "Completed" },
];

function getStepIndex(status) {
  if (!status) return -1;
  if (status === "pending" || status === "confirmed") return 0;
  if (status === "arrived") return 4;
  return PROGRESS_STEPS.findIndex((s) => s.key === status);
}

export function SmartEtaCard({
  etaContext,
  assistantPath = null,
  onAskAi = null,
  compact = false,
}) {
  const smartEta = etaContext?.smartEta;
  const queueMetrics = etaContext?.queueMetrics;

  if (!smartEta) return null;

  const activeIdx = getStepIndex(smartEta.status);
  const confidenceBadge =
    smartEta.dataConfidence === "high"
      ? "kr-badge--success"
      : smartEta.dataConfidence === "moderate"
        ? "kr-badge--info"
        : "kr-badge--warning";

  return (
    <article className="kr-card kr-eta-card" aria-label="Smart ETA and Logistics Summary">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "0.65rem",
          marginBottom: "0.85rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span className="kr-stat-icon" aria-hidden="true">
            <Sparkles size={17} />
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: "1.05rem" }}>
              Smart ETA &amp; Dispatch Assistant
            </h3>
            <span style={{ fontSize: "0.78rem", color: "var(--color-muted)" }}>
              {smartEta.referenceCode ? `Ref: ${smartEta.referenceCode}` : "Role Operational Summary"}
            </span>
          </div>
        </div>

        <span className={`kr-badge ${confidenceBadge}`}>
          {smartEta.dataConfidence === "unavailable"
            ? "No Active Dispatch"
            : smartEta.isApproximate
              ? "Approximate ETA"
              : "Live Route ETA"}
        </span>
      </div>

      <p style={{ fontSize: "0.92rem", marginBottom: "1rem", color: "var(--color-text)" }}>
        {smartEta.statusSummary}
      </p>

      {smartEta.hasActiveRecord ? (
        <>
          <div className="kr-eta-metrics-grid">
            <div className="kr-eta-metric">
              <span className="kr-eta-metric-label">Total Est. Time</span>
              <strong>
                {smartEta.totalEstimatedMinutes !== null
                  ? `~${smartEta.totalEstimatedMinutes} min`
                  : "N/A"}
              </strong>
            </div>
            <div className="kr-eta-metric">
              <span className="kr-eta-metric-label">Road Transit</span>
              <strong>
                {smartEta.transitMinutesRemaining !== null
                  ? `~${smartEta.transitMinutesRemaining} min`
                  : "N/A"}
              </strong>
            </div>
            <div className="kr-eta-metric">
              <span className="kr-eta-metric-label">Mandi Gate Wait</span>
              <strong>
                {smartEta.queueWaitMinutes !== null
                  ? `~${smartEta.queueWaitMinutes} min`
                  : "N/A"}
              </strong>
            </div>
            <div className="kr-eta-metric">
              <span className="kr-eta-metric-label">Distance</span>
              <strong>
                {smartEta.distanceKm ? `${smartEta.distanceKm} km` : "Est."}
              </strong>
            </div>
          </div>

          {!compact && smartEta.status !== "cancelled" ? (
            <div className="kr-eta-stepper" aria-label="Trip milestone progress">
              {PROGRESS_STEPS.map((step, idx) => {
                const done = activeIdx >= idx;
                return (
                  <div
                    key={step.key}
                    className={`kr-eta-step ${done ? "done" : ""}`}
                  >
                    <span className="kr-eta-step-dot" aria-hidden="true">
                      {done ? <CheckCircle2 size={12} /> : null}
                    </span>
                    <span className="kr-eta-step-label">{step.label}</span>
                  </div>
                );
              })}
            </div>
          ) : null}
        </>
      ) : null}

      {smartEta.delayReasons?.length > 0 ? (
        <div
          className="kr-alert kr-alert--error"
          style={{ marginTop: "0.85rem", marginBottom: "0.75rem", fontSize: "0.85rem" }}
        >
          <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: "2px" }} aria-hidden="true" />
          <div>
            <strong>Delay Advisory:</strong> {smartEta.delayReasons.join(" ")}
          </div>
        </div>
      ) : null}

      {queueMetrics ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.5rem",
            marginTop: "0.75rem",
            padding: "0.6rem 0.85rem",
            borderRadius: "var(--radius-sm)",
            background: "var(--color-tint)",
            fontSize: "0.84rem",
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <Clock size={14} color="var(--color-primary)" aria-hidden="true" />
            <strong>{etaContext.focusMandiName || "Mandi"} Queue:</strong>{" "}
            {queueMetrics.waitingCount} waiting • Congestion: {queueMetrics.congestionLevel}
          </span>
          {smartEta.missingFields?.length > 0 ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "0.3rem",
                color: "var(--color-muted)",
                fontSize: "0.78rem",
              }}
            >
              <Info size={13} aria-hidden="true" />
              Estimate without live GPS
            </span>
          ) : null}
        </div>
      ) : null}

      {!compact && smartEta.nextSteps?.length > 0 ? (
        <ul
          style={{
            margin: "0.85rem 0 0",
            paddingLeft: "1.1rem",
            fontSize: "0.85rem",
            color: "var(--color-muted)",
            display: "grid",
            gap: "0.25rem",
          }}
        >
          {smartEta.nextSteps.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      ) : null}

      {assistantPath || onAskAi ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginTop: "1rem" }}>
          {assistantPath ? (
            <Link to={assistantPath} className="kr-btn kr-btn--secondary kr-btn--sm">
              <Navigation size={14} aria-hidden="true" /> Open AI &amp; ETA Console
            </Link>
          ) : null}
          {onAskAi ? (
            <button type="button" onClick={onAskAi} className="kr-btn kr-btn--lime kr-btn--sm">
              <Sparkles size={14} aria-hidden="true" /> Ask AI About ETA
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export default SmartEtaCard;
