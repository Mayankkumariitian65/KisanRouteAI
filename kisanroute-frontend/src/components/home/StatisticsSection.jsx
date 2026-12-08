import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { Building2, CheckSquare, ListOrdered, Truck, Users } from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";

function AnimatedCounter({ target }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const shouldReduceMotion = useReducedMotion();
  const numericTarget = Number(target) || 0;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView || shouldReduceMotion) return undefined;

    let frameId = 0;
    const duration = 650;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(numericTarget * eased));
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [inView, numericTarget, shouldReduceMotion]);

  const shownValue = shouldReduceMotion ? numericTarget : display;

  return <span ref={ref}>{shownValue}</span>;
}

export function StatisticsSection({ stats }) {
  if (!stats) return null;

  const cards = [
    { label: "Connected Mandis", value: stats.mandisCount, icon: Building2 },
    { label: "Registered Farmers", value: stats.farmersCount, icon: Users },
    { label: "Fleet Vehicles", value: stats.vehiclesCount, icon: Truck },
    { label: "Recorded Bookings", value: stats.bookingsCount, icon: CheckSquare },
    { label: "Active Queue Tokens", value: stats.queueTokensCount, icon: ListOrdered },
  ];

  return (
    <section className="kr-stats-strip" aria-label="Platform overview metrics">
      <div className="container">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <span className="kr-section-eyebrow" style={{ marginBottom: 0 }}>
            Platform Statistics
          </span>
          <span className={`kr-badge ${stats.isLiveBackend ? "kr-badge--success" : "kr-badge--neutral"}`}>
            {stats.isLiveBackend ? "Live Database" : "Platform Records"}
          </span>
        </div>

        <div className="kr-public-stats-grid">
          {cards.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.label} delay={idx * 0.04}>
                <div className="kr-public-stat">
                  <span className="kr-public-stat-icon" aria-hidden="true">
                    <Icon size={20} />
                  </span>
                  <div>
                    <strong style={{ fontSize: "1.5rem", color: "var(--color-forest)", display: "block", lineHeight: 1.1 }}>
                      <AnimatedCounter target={item.value} />
                    </strong>
                    <span style={{ fontSize: "0.83rem", color: "var(--color-muted)", fontWeight: 500 }}>
                      {item.label}
                    </span>
                  </div>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default StatisticsSection;
