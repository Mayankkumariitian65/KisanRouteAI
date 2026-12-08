import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck2,
  ListOrdered,
  Radio,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import ScrollReveal from "../animations/ScrollReveal";
import FeatureCard from "../cards/FeatureCard";

const CORE_FEATURES = [
  {
    icon: Truck,
    title: "Smart Transport Booking",
    description:
      "Request agricultural transport by crop type, quantity, pickup village, and mandi destination with distance-based fare estimates.",
    badge: "Booking",
    to: "/booking",
  },
  {
    icon: ListOrdered,
    title: "Live Mandi Queue",
    description:
      "View digital token numbers, assigned unloading gates, and estimated waiting times before arriving at the mandi yard.",
    badge: "Queue",
    to: "/queue",
  },
  {
    icon: ShieldCheck,
    title: "Verified Transporters",
    description:
      "Connect with verified local fleet operators, tractor trolleys, pickups, and trucks with transparent capacity and per-km rates.",
    badge: "Verified Fleet",
    to: "/vehicles",
  },
  {
    icon: CalendarCheck2,
    title: "Delivery Slot Booking",
    description:
      "Reserve capacity-controlled mandi entry windows so incoming harvests clear weighbridges without hours of gate congestion.",
    badge: "Slots",
    to: "/slots",
  },
  {
    icon: Radio,
    title: "Real-Time Logistics Coordination",
    description:
      "Synchronize farmers, drivers, and mandi operators through trip checkpoints, notifications, and live Socket.IO queue events.",
    badge: "Coordinated",
    to: "/farmer/track",
  },
  {
    icon: Users,
    title: "Bulk Transport Matching",
    description:
      "Pool produce with nearby farmers traveling along similar routes to share vehicle capacity and reduce per-kilogram freight cost.",
    badge: "Shared Load",
    to: "/bulk-booking",
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="section section-tint" aria-labelledby="features-heading">
      <div className="container">
        <ScrollReveal>
          <div className="kr-section-head">
            <div>
              <span className="kr-section-eyebrow">Smart Features</span>
              <h2 id="features-heading" style={{ marginBottom: "0.4rem" }}>
                Built for End-to-End Mandi Logistics
              </h2>
              <p style={{ marginBottom: 0, maxWidth: "620px" }}>
                Every workflow connects farmers, fleet transporters, drivers, and mandi gates in a single coordinated system.
              </p>
            </div>
            <Link to="/features" className="kr-btn kr-btn--secondary kr-btn--sm">
              All Features <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="kr-grid-3">
          {CORE_FEATURES.map((feat, idx) => (
            <ScrollReveal key={feat.title} delay={idx * 0.04}>
              <Link to={feat.to} style={{ textDecoration: "none", display: "block", height: "100%" }}>
                <FeatureCard
                  icon={feat.icon}
                  title={feat.title}
                  description={feat.description}
                  badge={feat.badge}
                />
              </Link>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FeaturesSection;
