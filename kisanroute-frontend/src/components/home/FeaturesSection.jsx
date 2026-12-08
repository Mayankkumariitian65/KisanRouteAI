import { Link } from "react-router-dom";
import {
  ArrowRight,
  ListOrdered,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { SITE_IMAGES } from "../../assets/images";
import ScrollReveal from "../animations/ScrollReveal";
import FeatureCard from "../cards/FeatureCard";

const CORE_FEATURES = [
  {
    icon: Truck,
    title: "Smart Transport Booking",
    description:
      "Schedule pickups directly from your farm with transparent fare estimates and verified mandi slots.",
    badge: "Booking",
    to: "/booking",
    image: SITE_IMAGES.supplyChainDistribution,
    imageAlt: "Agricultural harvest grain trailer coordinated with field harvesting machinery",
    imagePosition: "center center",
  },
  {
    icon: ListOrdered,
    title: "Live Mandi Queue & Slots",
    description:
      "Reserve unloading delivery slots and track digital queue tokens before arriving at the mandi yard.",
    badge: "Queue & Slots",
    to: "/queue",
    image: SITE_IMAGES.freshProduceMandi,
    imageAlt: "Fresh vegetables and tomatoes displayed across an active Indian wholesale produce market",
    imagePosition: "center center",
  },
  {
    icon: ShieldCheck,
    title: "Verified Fleet Operators",
    description:
      "Connect with verified Indian trucks, pickups, and tractor trolleys matched by load capacity.",
    badge: "Verified Fleet",
    to: "/vehicles",
    image: SITE_IMAGES.agriculturalTransportTruck,
    imageAlt: "Decorated Indian goods carrier truck transporting regional freight along a highway",
    imagePosition: "center 35%",
  },
  {
    icon: Users,
    title: "Bulk Transport Matching",
    description:
      "Pool produce with nearby farmers traveling toward the same mandi to lower per-kilogram cost.",
    badge: "Shared Load",
    to: "/bulk-booking",
    image: SITE_IMAGES.farmerCommunityCoop,
    imageAlt: "Farmers collaborating together across green paddy fields during cultivation",
    imagePosition: "center center",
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

        <div className="kr-grid-4">
          {CORE_FEATURES.map((feat, idx) => (
            <ScrollReveal key={feat.title} delay={idx * 0.05}>
              <Link to={feat.to} style={{ textDecoration: "none", display: "block", height: "100%" }}>
                <FeatureCard
                  icon={feat.icon}
                  title={feat.title}
                  description={feat.description}
                  badge={feat.badge}
                  image={feat.image}
                  imageAlt={feat.imageAlt}
                  imagePosition={feat.imagePosition}
                />
              </Link>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={0.1}>
          <div
            className="kr-card"
            style={{
              marginTop: "2rem",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
              padding: "1.35rem 1.6rem",
            }}
          >
            <div>
              <h3 style={{ marginBottom: "0.2rem", fontSize: "1.1rem" }}>
                Ready to coordinate your next farm-to-mandi dispatch?
              </h3>
              <p style={{ marginBottom: 0, fontSize: "0.92rem" }}>
                Explore the live mandi map, multi-role solutions, or start a booking right away.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
              <Link to="/booking" className="kr-btn kr-btn--primary kr-btn--sm">
                Book Transport <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link to="/features#solutions" className="kr-btn kr-btn--secondary kr-btn--sm">
                Live Mandi Map &amp; Solutions
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export default FeaturesSection;
