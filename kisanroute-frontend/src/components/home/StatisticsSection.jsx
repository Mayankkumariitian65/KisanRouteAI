import { Building2, CheckSquare, ListOrdered, Truck, Users } from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";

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
            Platform Snapshot
          </span>
          <span className={`kr-badge ${stats.isLiveBackend ? "kr-badge--success" : "kr-badge--info"}`}>
            {stats.isLiveBackend ? "Live Backend Data" : "Demo Sample Dataset"}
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
                    <strong style={{ fontSize: "1.45rem", color: "var(--color-forest)", display: "block", lineHeight: 1.1 }}>
                      {item.value}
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
