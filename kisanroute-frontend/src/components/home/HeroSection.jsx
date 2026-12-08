import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, ListOrdered, ShieldCheck, Truck } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { ROLE_HOME_PATHS } from "../../utils/constants";
import LiveMandiCard from "./LiveMandiCard";

export function HeroSection({ queueInfo }) {
  const shouldReduceMotion = useReducedMotion();
  const { isAuthenticated, user } = useAuth();

  const bookRoute = !isAuthenticated
    ? "/booking"
    : user?.role === "farmer"
      ? "/farmer/book-transport"
      : ROLE_HOME_PATHS[user?.role] || "/dashboard";

  const scrollToHowItWorks = (e) => {
    const target = document.getElementById("how-it-works");
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: shouldReduceMotion ? "auto" : "smooth" });
    }
  };

  const easeOut = [0.22, 1, 0.36, 1];

  return (
    <section className="kr-hero" aria-labelledby="hero-heading">
      <div className="kr-hero-bg" aria-hidden="true">
        <img
          src="/images/kisanroute-hero-farmer.webp"
          alt="Indian farmer in red turban standing beside a green agricultural transport truck loaded with produce in a sunlit field"
          className="kr-hero-bg-img"
          width="1600"
          height="900"
          fetchPriority="high"
        />
        <div className="kr-hero-scrim" />
      </div>

      <div className="container">
        <div className="kr-hero-content-grid">
          <div>
            <motion.span
              className="kr-hero-badge"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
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
              transition={{ duration: 0.45, delay: 0.06, ease: easeOut }}
            >
              From Farm to Mandi. Smarter, Faster, Better.
            </motion.h1>

            <motion.p
              className="kr-hero-desc"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.14, ease: easeOut }}
            >
              KisanRoute AI connects farmers, transporters, drivers and mandis through intelligent transport booking, live queue coordination and real-time logistics — making agricultural transportation simpler and more efficient.
            </motion.p>

            <motion.div
              className="kr-hero-actions"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.22, ease: easeOut }}
            >
              <motion.div
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              >
                <Link to={bookRoute} className="kr-btn kr-btn--lime">
                  Book Transport Now <ArrowRight size={18} aria-hidden="true" />
                </Link>
              </motion.div>

              <motion.div
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              >
                <a
                  href="#how-it-works"
                  onClick={scrollToHowItWorks}
                  className="kr-btn kr-btn--outline-light"
                >
                  Explore How It Works
                </a>
              </motion.div>
            </motion.div>

            <div className="kr-trust-row">
              <span className="kr-trust-item">
                <ListOrdered size={17} aria-hidden="true" />
                Live Mandi Queue
              </span>
              <span className="kr-trust-item">
                <ShieldCheck size={17} aria-hidden="true" />
                Verified Transporters
              </span>
              <span className="kr-trust-item">
                <Truck size={17} aria-hidden="true" />
                Smart Transport Coordination
              </span>
              <span className="kr-trust-item">
                <CheckCircle2 size={17} aria-hidden="true" />
                Delivery Slot Booking
              </span>
            </div>
          </div>

          <LiveMandiCard queueInfo={queueInfo} />
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
