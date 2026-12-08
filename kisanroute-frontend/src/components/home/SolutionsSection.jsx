import { Link } from "react-router-dom";
import {
  Building2,
  Check,
  MapPin,
  Sprout,
  Truck,
  UserCheck,
} from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";
import LogisticsMap from "../common/LogisticsMap";

const WHY_CHOOSE = [
  "Easier transport coordination without middlemen delays",
  "Reduced gate waiting through scheduled delivery slots",
  "Higher vehicle utilization via cooperative bulk load pooling",
  "Transparent booking status and fare estimates before dispatch",
  "Direct milestone visibility across farmers, drivers, and mandis",
];

const ROLE_SOLUTIONS = [
  {
    icon: Sprout,
    role: "For Farmers",
    summary:
      "Book verified vehicles, pool bulk loads with nearby growers, reserve unloading slots, and track gate tokens.",
    cta: "Farmer Portal",
    to: "/register",
  },
  {
    icon: Truck,
    role: "For Transporters",
    summary:
      "Manage fleet vehicles, accept farmer transport bookings, assign drivers, and monitor active deliveries.",
    cta: "Fleet Onboarding",
    to: "/register",
  },
  {
    icon: UserCheck,
    role: "For Drivers",
    summary:
      "Access assigned pickups, log loading and arrival checkpoints, and update trip coordinates cleanly.",
    cta: "Driver Console",
    to: "/login",
  },
  {
    icon: Building2,
    role: "For Mandi Administrators",
    summary:
      "Configure mandi yards, regulate delivery slot capacities, advance gate queues, and inspect real analytics.",
    cta: "Admin Console",
    to: "/login",
  },
];

export function SolutionsSection({
  mandis = [],
  insights = null,
  isLiveBackend = false,
}) {
  const statusEntries = Object.entries(insights?.bookingCounts || {});
  const totalBookings = statusEntries.reduce((sum, [, count]) => sum + count, 0);

  return (
    <>
      {/* Section C: Live Mandi Insights */}
      <section className="section section-tint" aria-labelledby="mandi-insights-heading">
        <div className="container">
          <ScrollReveal>
            <div className="kr-section-head">
              <div>
                <span className="kr-section-eyebrow">Mandi &amp; Fleet Insights</span>
                <h2 id="mandi-insights-heading" style={{ marginBottom: "0.35rem" }}>
                  Mandi Yards, Queue &amp; Transport Availability
                </h2>
                <p style={{ marginBottom: 0 }}>
                  {isLiveBackend
                    ? "Connected agricultural market yards and operational counts from the backend database."
                    : "Configured regional mandi yards and current local operational records. Connect the backend database for live server sync."}
                </p>
              </div>
              <span className={`kr-badge ${isLiveBackend ? "kr-badge--success" : "kr-badge--neutral"}`}>
                {isLiveBackend ? "Live Backend Connected" : "Local Operational Records"}
              </span>
            </div>
          </ScrollReveal>

          {mandis.length > 0 ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(245px, 1fr))",
                gap: "1.15rem",
                marginBottom: "2rem",
              }}
            >
              {mandis.slice(0, 4).map((m, idx) => (
                <ScrollReveal key={m._id} delay={idx * 0.04}>
                  <article className="kr-card kr-card--interactive" style={{ height: "100%" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.6rem" }}>
                      <span className="kr-badge kr-badge--lime">{m.code}</span>
                      <span style={{ fontSize: "0.82rem", color: "var(--color-muted)" }}>
                        {m.gateCount || 2} Gates • ~{m.avgUnloadingMinutes || 20}m unload
                      </span>
                    </div>
                    <h3>{m.name}</h3>
                    <p style={{ fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "0.35rem", marginBottom: "0.5rem" }}>
                      <MapPin size={14} aria-hidden="true" /> {m.district}, {m.state || "Bihar"}
                    </p>
                    <p style={{ fontSize: "0.84rem", marginBottom: 0 }}>
                      Crops: {(m.supportedCrops || []).slice(0, 4).join(", ")}
                    </p>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          ) : null}

          {insights ? (
            <div className="kr-grid-2">
              <div className="kr-card">
                <h3>Fleet &amp; Queue Availability</h3>
                <div style={{ display: "grid", gap: "0.95rem", marginTop: "1rem" }}>
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "0.3rem" }}>
                      <span>Available Transport Vehicles</span>
                      <strong>
                        {insights.availableVehicles} / {insights.totalVehicles}
                      </strong>
                    </div>
                    <div style={{ height: "9px", borderRadius: "999px", background: "var(--color-tint)", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${
                            insights.totalVehicles > 0
                              ? Math.round((insights.availableVehicles / insights.totalVehicles) * 100)
                              : 0
                          }%`,
                          height: "100%",
                          background: "var(--color-primary)",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem", marginBottom: "0.3rem" }}>
                      <span>Active Mandi Queue Waiting</span>
                      <strong>{insights.waitingQueueCount} vehicle(s)</strong>
                    </div>
                    <div style={{ height: "9px", borderRadius: "999px", background: "var(--color-tint)", overflow: "hidden" }}>
                      <div
                        style={{
                          width: `${Math.min(100, insights.waitingQueueCount * 15)}%`,
                          height: "100%",
                          background: "var(--color-lime)",
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="kr-card">
                <h3>Recorded Booking Distribution</h3>
                {statusEntries.length === 0 ? (
                  <p style={{ marginBottom: 0 }}>
                    {isLiveBackend
                      ? "Sign in to view detailed booking distributions."
                      : "No recorded bookings found."}
                  </p>
                ) : (
                  <div style={{ display: "grid", gap: "0.75rem", marginTop: "0.85rem" }}>
                    {statusEntries.map(([status, count]) => {
                      const pct = totalBookings > 0 ? Math.round((count / totalBookings) * 100) : 0;
                      return (
                        <div key={status}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.86rem", marginBottom: "0.25rem" }}>
                            <span style={{ textTransform: "capitalize" }}>
                              {status.replace(/_/g, " ")}
                            </span>
                            <strong>
                              {count} ({pct}%)
                            </strong>
                          </div>
                          <div style={{ height: "8px", borderRadius: "999px", background: "var(--color-tint)", overflow: "hidden" }}>
                            <div
                              style={{
                                width: `${pct}%`,
                                height: "100%",
                                background: "var(--color-forest)",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
          {mandis.length > 0 ? (
            <div style={{ marginTop: "1.75rem" }}>
              <LogisticsMap
                mandis={mandis}
                title="Regional Mandi Network Map"
                height={340}
              />
            </div>
          ) : null}
        </div>
      </section>

      {/* Section E: Platform Benefits & Solutions */}
      <section id="solutions" className="section section-dark" aria-labelledby="solutions-heading">
        <div className="container">
          <div className="kr-grid-2" style={{ alignItems: "start", marginBottom: "3.25rem" }}>
            <ScrollReveal>
              <div>
                <span className="kr-section-eyebrow">Platform Benefits</span>
                <h2 id="solutions-heading">
                  Practical AgriTech Coordination Built for Every Stakeholder
                </h2>
                <p style={{ maxWidth: "520px" }}>
                  KisanRoute AI replaces fragmented phone coordination and long gate waits with structured scheduling across farmers, fleet operators, and mandi yards.
                </p>
              </div>
            </ScrollReveal>

            <ScrollReveal delay={0.08}>
              <ul
                style={{
                  listStyle: "none",
                  padding: "1.5rem",
                  margin: 0,
                  background: "var(--color-card-dark)",
                  border: "1px solid rgba(198, 243, 106, 0.16)",
                  borderRadius: "var(--radius-lg)",
                  display: "grid",
                  gap: "0.85rem",
                }}
              >
                {WHY_CHOOSE.map((point) => (
                  <li
                    key={point}
                    style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem", fontSize: "0.95rem" }}
                  >
                    <span
                      style={{
                        width: "22px",
                        height: "22px",
                        borderRadius: "50%",
                        background: "rgba(198, 243, 106, 0.18)",
                        color: "var(--color-lime)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        marginTop: "2px",
                      }}
                      aria-hidden="true"
                    >
                      <Check size={14} />
                    </span>
                    <span style={{ color: "rgba(255,255,255,0.9)" }}>{point}</span>
                  </li>
                ))}
              </ul>
            </ScrollReveal>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "1.25rem",
            }}
          >
            {ROLE_SOLUTIONS.map((sol, idx) => {
              const Icon = sol.icon;
              return (
                <ScrollReveal key={sol.role} delay={idx * 0.05}>
                  <article className="kr-card kr-card--dark" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "12px",
                        background: "var(--color-secondary-green)",
                        color: "var(--color-lime)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "1rem",
                      }}
                      aria-hidden="true"
                    >
                      <Icon size={20} />
                    </div>
                    <h3>{sol.role}</h3>
                    <p style={{ fontSize: "0.92rem", flex: 1 }}>{sol.summary}</p>
                    <Link
                      to={sol.to}
                      style={{ color: "var(--color-lime)", fontWeight: 600, fontSize: "0.9rem" }}
                    >
                      {sol.cta} &rarr;
                    </Link>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

export default SolutionsSection;
