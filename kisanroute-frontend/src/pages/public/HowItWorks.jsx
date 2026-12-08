import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import PageTransition from "../../components/common/PageTransition";
import FAQSection from "../../components/home/FAQSection";
import HowItWorksSection from "../../components/home/HowItWorksSection";

export function HowItWorks() {
  return (
    <PageTransition>
      <Helmet>
        <title>How It Works — KisanRoute AI</title>
        <meta
          name="description"
          content="Step-by-step workflow of KisanRoute AI from booking transport and delivery slots to live mandi gate clearance."
        />
        <link rel="canonical" href="https://kisanroute.in/how-it-works" />
        <meta property="og:title" content="How It Works — KisanRoute AI" />
        <meta
          property="og:description"
          content="Six transparent steps connecting rural farm gates with organized mandi unloading yards."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kisanroute.in/how-it-works" />
      </Helmet>

      <HowItWorksSection />
      <FAQSection />

      <section className="section" style={{ paddingTop: "0" }}>
        <div className="container">
          <div className="kr-final-cta">
            <div style={{ maxWidth: "560px" }}>
              <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.75rem" }}>
                Ready to Dispatch
              </span>
              <h2 style={{ marginBottom: "0.5rem" }}>Start Your Farm-to-Mandi Workflow</h2>
              <p style={{ marginBottom: 0 }}>
                Register as a farmer, fleet transporter, or driver to reserve delivery slots and receive live queue tokens.
              </p>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem" }}>
              <Link to="/booking" className="kr-btn kr-btn--lime">
                Book Transport Now
              </Link>
              <Link to="/register" className="kr-btn kr-btn--outline-light">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

export default HowItWorks;
