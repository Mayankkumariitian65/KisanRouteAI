import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, ListOrdered, Route, ShieldCheck, Truck } from "lucide-react";
import { SITE_IMAGES } from "../../assets/images";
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

  const easeOut = [0.22, 1, 0.36, 1];

  return (
    <section className="kr-hero" aria-labelledby="hero-heading">
      <div className="kr-hero-bg" aria-hidden="true">
        <img
          src={SITE_IMAGES.indianFarmlandHero}
          alt="Lush sunlit green Indian paddy farmland framed by distant hills"
          className="kr-hero-bg-img"
          width="1280"
          height="849"
          fetchPriority="high"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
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
              Smarter Farming. Faster Logistics. Better Profits.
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
                <Link to="/how-it-works" className="kr-btn kr-btn--outline-light">
                  Explore How It Works
                </Link>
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

          <div className="kr-hero-visual-stack">
            <motion.div
              className="kr-glass-pill"
              initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.18, ease: easeOut }}
            >
              <Route size={15} color="var(--color-lime)" aria-hidden="true" />
              <span>
                AI Route Advisory • {queueInfo?.mandiName || "Regional Mandi"} Dispatch Ready
              </span>
            </motion.div>
            <LiveMandiCard queueInfo={queueInfo} />
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
