import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  ClipboardEdit,
  ListOrdered,
  Sprout,
  Truck,
} from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";

const WORKFLOW_STEPS = [
  {
    number: "01",
    icon: Sprout,
    title: "Farmer",
    description:
      "Harvest produce is ready at the farm gate with crop type, weight, and target mandi.",
  },
  {
    number: "02",
    icon: ClipboardEdit,
    title: "Transport Booking",
    description:
      "Farmer books a dedicated vehicle or joins a bulk pool and selects a delivery slot.",
  },
  {
    number: "03",
    icon: Truck,
    title: "Transporter Assignment",
    description:
      "Fleet operator assigns a verified vehicle and driver who logs route checkpoints.",
  },
  {
    number: "04",
    icon: ListOrdered,
    title: "Mandi Queue",
    description:
      "Digital token tracks gate number, position, and estimated unloading wait time.",
  },
  {
    number: "05",
    icon: CheckCircle2,
    title: "Delivery Completion",
    description:
      "Vehicle clears the assigned mandi gate and completes unloading cleanly.",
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
              <span className="kr-section-eyebrow">How KisanRoute Works</span>
              <h2 id="how-heading" style={{ marginBottom: "0.4rem" }}>
                From Farm Gate to Mandi Unloading in Five Connected Steps
              </h2>
              <p style={{ marginBottom: 0, maxWidth: "640px" }}>
                One continuous operational flow uniting farmers, transporters, drivers, and mandi gate teams.
              </p>
            </div>
          </div>
        </ScrollReveal>

        <div className="kr-timeline-wrap">
          <div className="kr-timeline-track" aria-hidden="true">
            <motion.div
              className="kr-timeline-fill"
              initial={shouldReduceMotion ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <div className="kr-timeline">
            {WORKFLOW_STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.number} delay={idx * 0.06}>
                  <article className="kr-timeline-step" style={{ height: "100%" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: "1rem",
                      }}
                    >
                      <span className="kr-timeline-num" style={{ marginBottom: 0 }}>
                        {step.number}
                      </span>
                      <Icon size={20} color="var(--color-primary)" aria-hidden="true" />
                    </div>
                    <h3 style={{ fontSize: "1.06rem" }}>{step.title}</h3>
                    <p style={{ marginBottom: 0, fontSize: "0.9rem" }}>{step.description}</p>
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
