import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck2, ListOrdered, Truck, Users } from "lucide-react";
import FadeIn from "../../components/animations/FadeIn";
import ScrollReveal from "../../components/animations/ScrollReveal";
import FeatureCard from "../../components/cards/FeatureCard";

const HIGHLIGHTS = [
  {
    icon: Truck,
    title: "Verified Transport Booking",
    description:
      "Book tractors, pickups, and mini-trucks from local fleet operators with distance-based fare estimates.",
    badge: "On-Demand",
  },
  {
    icon: Users,
    title: "Bulk Load Pooling",
    description:
      "Combine produce with nearby farmers heading to the same mandi to lower per-kilogram freight cost.",
    badge: "Shared Freight",
  },
  {
    icon: CalendarCheck2,
    title: "Mandi Delivery Slots",
    description:
      "Reserve unloading time windows before departure to avoid congested mandi gates.",
    badge: "Slot Verified",
  },
  {
    icon: ListOrdered,
    title: "Live Digital Queue",
    description:
      "Track real-time token position, assigned gate number, and estimated wait time on arrival.",
    badge: "Live Socket",
  },
];

const HOME_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "KisanRoute AI",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "AgriTech transport booking, cooperative bulk pooling, mandi delivery slot reservation, and live digital queue management platform.",
};

export function Home() {
  return (
    <>
      <Helmet>
        <title>KisanRoute AI — Smart Transport &amp; Mandi Queue Platform</title>
        <meta
          name="description"
          content="Book verified agricultural transport, join bulk crop pools, reserve mandi delivery slots, and track live queue tokens with KisanRoute AI."
        />
        <link rel="canonical" href="https://kisanroute.in/" />
        <meta property="og:title" content="KisanRoute AI — Smart Transport &amp; Mandi Queue Platform" />
        <meta
          property="og:description"
          content="Coordinated farm-to-mandi transport booking, bulk load pooling, delivery slots, and live digital queue tokens."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kisanroute.in/" />
        <meta name="twitter:card" content="summary" />
        <script type="application/ld+json">{JSON.stringify(HOME_SCHEMA)}</script>
      </Helmet>

      {/* Hero Section */}
      <section
        className="section"
        style={{
          background:
            "linear-gradient(135deg, var(--color-forest) 0%, #174B35 65%, var(--color-primary) 100%)",
          color: "var(--color-white)",
          paddingBlock: "4.75rem",
        }}
      >
        <div className="container">
          <FadeIn>
            <div style={{ maxWidth: "740px" }}>
              <span className="kr-badge kr-badge--lime" style={{ marginBottom: "1rem" }}>
                AgriTech Logistics • Bihar Mandis
              </span>
              <h1 style={{ color: "var(--color-white)", marginBottom: "1.1rem" }}>
                Smart Transport &amp; Live Queue Coordination from Farm to Mandi
              </h1>
              <p
                style={{
                  color: "rgba(255,255,255,0.88)",
                  fontSize: "1.12rem",
                  marginBottom: "2rem",
                  maxWidth: "640px",
                }}
              >
                KisanRoute AI connects farmers, fleet transporters, drivers, and mandi gates in one coordinated workflow—reducing wait times and freight costs.
              </p>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem" }}>
                <Link to="/register" className="kr-btn kr-btn--lime">
                  Book Transport Now <ArrowRight size={18} />
                </Link>
                <Link
                  to="/features"
                  className="kr-btn kr-btn--secondary"
                  style={{
                    background: "rgba(255,255,255,0.12)",
                    color: "var(--color-white)",
                    borderColor: "rgba(255,255,255,0.28)",
                  }}
                >
                  Explore Features
                </Link>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Small Feature Highlights Section */}
      <section className="section section-tint">
        <div className="container">
          <ScrollReveal>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: "1rem",
                marginBottom: "2rem",
              }}
            >
              <div>
                <h2 style={{ marginBottom: "0.35rem" }}>Core Logistics Highlights</h2>
                <p style={{ marginBottom: 0 }}>
                  Purpose-built workflows for farmers, transporters, drivers, and mandi operators.
                </p>
              </div>
              <Link to="/how-it-works" className="kr-btn kr-btn--secondary kr-btn--sm">
                See How It Works <ArrowRight size={16} />
              </Link>
            </div>
          </ScrollReveal>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: "1.25rem",
            }}
          >
            {HIGHLIGHTS.map((item, idx) => (
              <ScrollReveal key={item.title} delay={idx * 0.05}>
                <FeatureCard {...item} />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

export default Home;
