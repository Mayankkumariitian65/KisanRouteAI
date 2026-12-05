import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CalendarCheck2, ListOrdered, Truck, Users } from "lucide-react";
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
  const shouldReduceMotion = useReducedMotion();

  const easeOut = [0.22, 1, 0.36, 1];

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
      <section className="kr-hero" aria-labelledby="hero-heading">
        <div className="container">
          <div className="kr-hero-grid">
            <div>
              <motion.span
                className="kr-hero-badge"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: easeOut }}
              >
                <span className="kr-hero-badge-dot" aria-hidden="true" />
                AgriTech Logistics • Bihar Mandis
              </motion.span>

              <motion.h1
                id="hero-heading"
                className="kr-hero-title"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.05, ease: easeOut }}
              >
                Smart Transport &amp; Live Queue Coordination from Farm to Mandi
              </motion.h1>

              <motion.p
                className="kr-hero-desc"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.14, ease: easeOut }}
              >
                KisanRoute AI connects farmers, fleet transporters, drivers, and mandi gates in one coordinated workflow — reducing waiting times and improving agricultural transportation.
              </motion.p>

              <motion.div
                className="kr-hero-actions"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.22, ease: easeOut }}
              >
                <motion.div
                  whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.01 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                >
                  <Link to="/register" className="kr-btn kr-hero-cta-primary">
                    Book Transport Now <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                >
                  <Link to="/features" className="kr-btn kr-hero-cta-secondary">
                    Explore Features
                  </Link>
                </motion.div>
              </motion.div>
            </div>

            <motion.div
              className="kr-hero-media-wrap"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.97, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12, ease: easeOut }}
            >
              <div className="kr-hero-image-frame">
                <img
                  src="/images/kisanroute-hero-farmer.png"
                  alt="Indian farmer in a red turban and cream kurta standing beside a green agricultural transport truck loaded with harvested crops in a lush green field"
                  width={1200}
                  height={900}
                  loading="eager"
                  fetchPriority="high"
                  className="kr-hero-image"
                />
                <div className="kr-hero-image-overlay" aria-hidden="true" />
              </div>

              <motion.aside
                className="kr-hero-queue-card"
                aria-label="Illustrative mandi queue preview"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                animate={
                  shouldReduceMotion
                    ? { opacity: 1, y: 0 }
                    : { opacity: 1, y: [0, -4, 0] }
                }
                transition={
                  shouldReduceMotion
                    ? { duration: 0.3 }
                    : {
                        opacity: { duration: 0.45, delay: 0.3 },
                        y: {
                          duration: 4.5,
                          repeat: Infinity,
                          ease: "easeInOut",
                          delay: 0.5,
                        },
                      }
                }
              >
                <div className="kr-hero-queue-head">
                  <span className="kr-hero-queue-title">
                    <span className="kr-hero-badge-dot" aria-hidden="true" />
                    Live Mandi Queue
                  </span>
                  <span className="kr-hero-queue-tag">Demo Preview</span>
                </div>
                <div className="kr-hero-queue-stats">
                  <div>
                    <span className="kr-hero-queue-label">Token</span>
                    <strong className="kr-hero-queue-value">A025</strong>
                  </div>
                  <div>
                    <span className="kr-hero-queue-label">Estimated Wait</span>
                    <strong className="kr-hero-queue-value">42 min</strong>
                  </div>
                  <div>
                    <span className="kr-hero-queue-label">Farmers Ahead</span>
                    <strong className="kr-hero-queue-value">07</strong>
                  </div>
                </div>
              </motion.aside>
            </motion.div>
          </div>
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
