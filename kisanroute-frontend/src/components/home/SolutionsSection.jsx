import { Link } from "react-router-dom";
import {
  Building2,
  Check,
  MapPin,
  ShieldCheck,
  Sprout,
  Truck,
  UserCheck,
} from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";

const WHY_CHOOSE = [
  "Easier transport coordination without middlemen delays",
  "Reduced unnecessary gate waiting through scheduled delivery slots",
  "Better vehicle utilization via cooperative bulk load pooling",
  "Transparent booking status and fare estimates before dispatch",
  "Direct communication and milestone visibility between farmers and transporters",
];

const ROLE_SOLUTIONS = [
  {
    icon: Sprout,
    role: "For Farmers",
    summary:
      "Book verified vehicles, join bulk crop pools, reserve mandi unloading slots, and track queue tokens.",
    cta: "Farmer Registration",
    to: "/register",
  },
  {
    icon: Truck,
    role: "For Transporters",
    summary:
      "Register fleet vehicles, receive farmer dispatch requests, assign drivers, and monitor active trips.",
    cta: "Fleet Onboarding",
    to: "/register",
  },
  {
    icon: UserCheck,
    role: "For Drivers",
    summary:
      "View assigned pickups, log loading and arrival checkpoints, and update trip coordinates cleanly.",
    cta: "Driver Portal",
    to: "/login",
  },
  {
    icon: Building2,
    role: "For Mandi Operators",
    summary:
      "Manage mandi yards, control delivery slot capacities, call queue tokens to gates, and view analytics.",
    cta: "Admin Console",
    to: "/login",
  },
];

const PLATFORM_BENEFITS = [
  {
    title: "Predictable Gate Throughput",
    detail:
      "Capacity-guarded delivery slots spread arrivals across morning and afternoon windows instead of single-hour bottlenecks.",
  },
  {
    title: "Lower Freight Cost for Smallholders",
    detail:
      "District bulk groups let multiple farmers share one mini-truck or tractor trolley when individual loads are below full capacity.",
  },
  {
    title: "Honest Operational Estimates",
    detail:
      "Distance-based fare and transit time estimates are transparent, while AI route recommendations fall back cleanly to deterministic heuristics.",
  },
];

export function SolutionsSection({ mandis = [], isLiveBackend = false }) {
  return (
    <>
      {/* Why Choose + Solutions */}
      <section id="solutions" className="section section-dark" aria-labelledby="solutions-heading">
        <div className="container">
          <div className="kr-grid-2" style={{ alignItems: "start", marginBottom: "3.5rem" }}>
            <ScrollReveal>
              <div>
                <span className="kr-section-eyebrow">Why Choose KisanRoute AI</span>
                <h2 id="solutions-heading">
                  Practical AgriTech Coordination Built for Every Stakeholder
                </h2>
                <p style={{ maxWidth: "520px" }}>
                  Instead of uncoordinated phone calls and unpredictable mandi queues, KisanRoute AI keeps every participant aligned on pickup, route, and gate status.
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

      {/* Connected Mandis Preview + Platform Benefits */}
      <section className="section section-tint" aria-labelledby="mandi-preview-heading">
        <div className="container">
          <ScrollReveal>
            <div className="kr-section-head">
              <div>
                <span className="kr-section-eyebrow">Regional Network</span>
                <h2 id="mandi-preview-heading" style={{ marginBottom: "0.35rem" }}>
                  Connected Mandis Preview
                </h2>
                <p style={{ marginBottom: 0 }}>
                  {isLiveBackend
                    ? "Active agricultural market yards loaded from the KisanRoute backend."
                    : "Representative Bihar mandi yards from the KisanRoute sample dataset."}
                </p>
              </div>
              <span className={`kr-badge ${isLiveBackend ? "kr-badge--success" : "kr-badge--info"}`}>
                {isLiveBackend ? "Live API" : "Sample Mandis"}
              </span>
            </div>
          </ScrollReveal>

          {mandis.length > 0 ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: "1.15rem",
                marginBottom: "3.5rem",
              }}
            >
              {mandis.slice(0, 4).map((m) => (
                <article key={m._id} className="kr-card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <span className="kr-badge kr-badge--lime">{m.code}</span>
                    <span style={{ fontSize: "0.82rem", color: "var(--color-muted)" }}>
                      {m.gateCount || 2} Gates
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
              ))}
            </div>
          ) : null}

          <ScrollReveal>
            <div style={{ marginBottom: "1.5rem" }}>
              <span className="kr-section-eyebrow">Platform Benefits</span>
              <h2>Built Around Ground Realities</h2>
            </div>
          </ScrollReveal>

          <div className="kr-grid-3">
            {PLATFORM_BENEFITS.map((benefit, idx) => (
              <ScrollReveal key={benefit.title} delay={idx * 0.05}>
                <article className="kr-card">
                  <ShieldCheck size={20} color="var(--color-primary)" aria-hidden="true" style={{ marginBottom: "0.75rem" }} />
                  <h3>{benefit.title}</h3>
                  <p style={{ marginBottom: 0, fontSize: "0.93rem" }}>{benefit.detail}</p>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default SolutionsSection;
