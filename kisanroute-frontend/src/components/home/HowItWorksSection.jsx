import { motion, useReducedMotion } from "framer-motion";
import {
  Building2,
  CheckCircle2,
  ClipboardEdit,
  ListOrdered,
  Truck,
  UserPlus,
} from "lucide-react";
import { SITE_IMAGES } from "../../assets/images";
import ScrollReveal from "../animations/ScrollReveal";

const WORKFLOW_STEPS = [
  {
    number: "01",
    icon: UserPlus,
    title: "Farmer Registration",
    description:
      "Create a verified farmer account with mobile number, village, and district.",
  },
  {
    number: "02",
    icon: Building2,
    title: "Mandi Selection",
    description:
      "Choose your destination mandi yard and inspect open unloading delivery slots.",
  },
  {
    number: "03",
    icon: ClipboardEdit,
    title: "Transport Booking",
    description:
      "Enter crop type, load quantity, and pickup address for dedicated or bulk transport.",
  },
  {
    number: "04",
    icon: Truck,
    title: "Transporter Assignment",
    description:
      "Fleet operator confirms vehicle capacity and dispatches an assigned driver.",
  },
  {
    number: "05",
    icon: ListOrdered,
    title: "Mandi Queue Token",
    description:
      "Receive a sequential digital token with gate number and waiting estimate.",
  },
  {
    number: "06",
    icon: CheckCircle2,
    title: "Delivery Completion",
    description:
      "Complete weighbridge entry and unloading cleanly at your assigned mandi bay.",
  },
];

export function HowItWorksSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="section" aria-labelledby="how-heading">
      <div className="container">
        <ScrollReveal>
          <div className="kr-section-head">
            <div>
              <span className="kr-section-eyebrow">Visual Workflow</span>
              <h2 id="how-heading" style={{ marginBottom: "0.4rem" }}>
                How KisanRoute Works: Farm to Mandi
              </h2>
              <p style={{ marginBottom: 0, maxWidth: "660px" }}>
                Six straightforward steps built so every farmer, fleet operator, driver, and mandi coordinator can follow the journey visually.
              </p>
            </div>
          </div>
        </ScrollReveal>

        {/* Visual Storytelling Strip */}
        <div className="kr-grid-3" style={{ marginBottom: "2.25rem" }}>
          <ScrollReveal>
            <article className="kr-card kr-card--interactive" style={{ padding: "1rem" }}>
              <div className="kr-card-media" style={{ height: "160px", marginBottom: "0.75rem" }}>
                <img
                  src={SITE_IMAGES.harvestWheatGrain}
                  alt="Freshly ripened wheat stalks ready for harvest and dispatch"
                  style={{ objectPosition: "center center" }}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
              <strong style={{ color: "var(--color-forest)", fontSize: "0.95rem" }}>
                1. Farmer &amp; Harvest Ready
              </strong>
              <p style={{ margin: "0.25rem 0 0", fontSize: "0.84rem" }}>
                Verified produce weight, crop type, and pickup location recorded before dispatch.
              </p>
            </article>
          </ScrollReveal>

          <ScrollReveal delay={0.05}>
            <article className="kr-card kr-card--interactive" style={{ padding: "1rem" }}>
              <div className="kr-card-media" style={{ height: "160px", marginBottom: "0.75rem" }}>
                <img
                  src={SITE_IMAGES.cargoDeliveryOperations}
                  alt="Driver loading fresh produce crates onto a green agricultural pickup delivery van"
                  style={{ objectPosition: "center 30%" }}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
              <strong style={{ color: "var(--color-forest)", fontSize: "0.95rem" }}>
                2. Transport &amp; Fleet Dispatch
              </strong>
              <p style={{ margin: "0.25rem 0 0", fontSize: "0.84rem" }}>
                Dedicated mini-trucks or pooled bulk groups assigned with verified drivers.
              </p>
            </article>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <article className="kr-card kr-card--interactive" style={{ padding: "1rem" }}>
              <div className="kr-card-media" style={{ height: "160px", marginBottom: "0.75rem" }}>
                <img
                  src={SITE_IMAGES.ahmedabadVegetableMarket}
                  alt="Fresh vegetables arranged in woven baskets at an organized Indian agricultural market"
                  style={{ objectPosition: "center center" }}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
              <strong style={{ color: "var(--color-forest)", fontSize: "0.95rem" }}>
                3. Queue Token &amp; Gate Clearance
              </strong>
              <p style={{ margin: "0.25rem 0 0", fontSize: "0.84rem" }}>
                Digital token coordinates unloading bay entry and minimizes gate congestion.
              </p>
            </article>
          </ScrollReveal>
        </div>

        {/* 6-Step Animated Sequence */}
        <div className="kr-timeline-wrap">
          <div className="kr-timeline-track" aria-hidden="true">
            <motion.div
              className="kr-timeline-fill"
              initial={shouldReduceMotion ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <div className="kr-timeline">
            {WORKFLOW_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.number} delay={idx * 0.05}>
                  <article className="kr-timeline-step" style={{ height: "100%" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "0.85rem",
                      }}
                    >
                      <span className="kr-timeline-num" style={{ marginBottom: 0 }}>
                        {step.number}
                      </span>
                      <Icon size={20} color="var(--color-primary)" aria-hidden="true" />
                    </div>
                    <h3 style={{ fontSize: "1.04rem" }}>{step.title}</h3>
                    <p style={{ marginBottom: 0, fontSize: "0.89rem" }}>{step.description}</p>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
