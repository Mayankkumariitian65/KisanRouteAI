import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import PageTransition from "../../components/common/PageTransition";

const STEPS = [
  {
    step: "01",
    title: "Select Mandi & Delivery Slot",
    detail:
      "Farmers pick a target mandi, crop type, quantity, and an open unloading time window.",
  },
  {
    step: "02",
    title: "Book Dedicated or Bulk Transport",
    detail:
      "Choose an available vehicle directly or join a district Bulk Group to split freight costs with nearby growers.",
  },
  {
    step: "03",
    title: "Driver Dispatch & Checkpoints",
    detail:
      "Transporters assign a verified driver who updates trip checkpoints and coordinates en route to the mandi.",
  },
  {
    step: "04",
    title: "Digital Queue Token & Gate Call",
    detail:
      "Generate a digital queue token, watch live position updates via Socket.IO, and proceed directly to your assigned gate.",
  },
];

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
          content="Four transparent steps connecting rural farm gates with organized mandi unloading yards."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kisanroute.in/how-it-works" />
      </Helmet>

      <section className="section">
        <div className="container">
          <div style={{ maxWidth: "680px", marginBottom: "2.5rem" }}>
            <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.75rem" }}>
              Workflow
            </span>
            <h1>How KisanRoute AI Works</h1>
            <p>
              Four transparent steps connecting rural farm gates with organized mandi unloading yards.
            </p>
          </div>

          <div className="kr-grid-2" style={{ marginBottom: "2.5rem" }}>
            {STEPS.map((item) => (
              <article key={item.step} className="kr-card">
                <span className="kr-badge kr-badge--forest" style={{ marginBottom: "0.85rem" }}>
                  Step {item.step}
                </span>
                <h3>{item.title}</h3>
                <p style={{ marginBottom: 0 }}>{item.detail}</p>
              </article>
            ))}
          </div>

          <Link to="/register" className="kr-btn kr-btn--primary">
            Start Using KisanRoute AI
          </Link>
        </div>
      </section>
    </PageTransition>
  );
}

export default HowItWorks;
