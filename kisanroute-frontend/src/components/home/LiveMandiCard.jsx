import { motion, useReducedMotion } from "framer-motion";
import { Clock, ListOrdered } from "lucide-react";

export function LiveMandiCard({ queueInfo }) {
  const shouldReduceMotion = useReducedMotion();
  const isLiveBackend = Boolean(queueInfo?.isLiveBackend);
  const mandiName = queueInfo?.mandiName || "Musallahpur Hat Mandi (Sample)";
  const tokenNumber = queueInfo?.tokenNumber || "A025";
  const waitMinutes = queueInfo?.waitMinutes ?? 42;
  const farmersAhead = queueInfo?.farmersAhead ?? "07";

  return (
    <motion.aside
      className="kr-glass-card"
      aria-label={isLiveBackend ? "Live mandi status" : "Demo preview of mandi queue status"}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      animate={
        shouldReduceMotion
          ? { opacity: 1, y: 0 }
          : { opacity: 1, y: [0, -5, 0] }
      }
      transition={
        shouldReduceMotion
          ? { duration: 0.3 }
          : {
              opacity: { duration: 0.45, delay: 0.25 },
              y: {
                duration: 4.8,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.4,
              },
            }
      }
    >
      <div className="kr-glass-head">
        <span className="kr-glass-title">
          {isLiveBackend ? (
            <span className="kr-hero-badge-dot" aria-hidden="true" />
          ) : (
            <ListOrdered size={14} aria-hidden="true" />
          )}
          LIVE MANDI STATUS
        </span>
        <span className="kr-badge kr-badge--lime" style={{ fontSize: "0.7rem", padding: "0.16rem 0.55rem" }}>
          {isLiveBackend ? "Connected" : "DEMO PREVIEW"}
        </span>
      </div>

      <p className="kr-glass-sub" style={{ marginBottom: "0.85rem" }}>
        {mandiName}
      </p>

      <div className="kr-glass-metrics">
        <div>
          <span className="kr-glass-metric-label">Token Number</span>
          <strong className="kr-glass-metric-val">{tokenNumber}</strong>
        </div>
        <div>
          <span className="kr-glass-metric-label">Est. Wait</span>
          <strong className="kr-glass-metric-val" style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem" }}>
            <Clock size={14} color="#C6F36A" aria-hidden="true" />
            {waitMinutes} min
          </strong>
        </div>
        <div>
          <span className="kr-glass-metric-label">Ahead</span>
          <strong className="kr-glass-metric-val">{farmersAhead}</strong>
        </div>
      </div>
    </motion.aside>
  );
}

export default LiveMandiCard;
