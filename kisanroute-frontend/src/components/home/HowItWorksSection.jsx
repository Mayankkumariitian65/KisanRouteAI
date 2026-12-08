import { CheckCircle2, ClipboardEdit, MapPin, Truck } from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";

const WORKFLOW_STEPS = [
  {
    number: "01",
    icon: ClipboardEdit,
    title: "Farmer Requests Transport",
    description:
      "Enter crop type, harvest quantity in kg, pickup village/district, and destination mandi.",
  },
  {
    number: "02",
    icon: Truck,
    title: "Book Transport",
    description:
      "Select an available fleet vehicle directly or join a district Bulk Transport Group to share capacity.",
  },
  {
    number: "03",
    icon: MapPin,
    title: "Track & Queue",
    description:
      "Monitor driver checkpoints, estimated arrival time, and digital mandi queue token position.",
  },
  {
    number: "04",
    icon: CheckCircle2,
    title: "Sell at Mandi",
    description:
      "Arrive at the assigned mandi gate during your unloading slot and complete weighbridge clearance.",
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="section" aria-labelledby="how-heading">
      <div className="container">
        <ScrollReveal>
          <div className="kr-section-head">
            <div>
              <span className="kr-section-eyebrow">Step-by-Step Workflow</span>
              <h2 id="how-heading" style={{ marginBottom: "0.4rem" }}>
                How KisanRoute AI Works
              </h2>
              <p style={{ marginBottom: 0, maxWidth: "600px" }}>
                A four-step operational timeline designed for clarity on both desktop and mobile devices.
              </p>
            </div>
          </div>
        </ScrollReveal>

        <div className="kr-timeline">
          {WORKFLOW_STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <ScrollReveal key={step.number} delay={idx * 0.06}>
                <article className="kr-timeline-step">
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
                    <span className="kr-timeline-num" style={{ marginBottom: 0 }}>
                      {step.number}
                    </span>
                    <Icon size={20} color="var(--color-primary)" aria-hidden="true" />
                  </div>
                  <h3>{step.title}</h3>
                  <p style={{ marginBottom: 0, fontSize: "0.93rem" }}>{step.description}</p>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
