import { Link } from "react-router-dom";
import { Sprout } from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="kr-footer">
      <div className="container">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "2rem",
            marginBottom: "2rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
              <span className="kr-brand-mark" aria-hidden="true">
                <Sprout size={18} />
              </span>
              <strong style={{ color: "var(--color-white)", fontSize: "1.1rem" }}>
                KisanRoute AI
              </strong>
            </div>
            <p style={{ color: "rgba(255,255,255,0.78)", fontSize: "0.9rem" }}>
              Smart AgriTech transport booking, bulk load pooling, delivery slots, and live mandi queue coordination for Bihar.
            </p>
          </div>

          <div>
            <h4>Platform</h4>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem" }}>
              <li><Link to="/features">Features</Link></li>
              <li><Link to="/how-it-works">How It Works</Link></li>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h4>Portals</h4>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.45rem" }}>
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Register Account</Link></li>
            </ul>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "1.25rem",
            fontSize: "0.85rem",
            color: "rgba(255,255,255,0.72)",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <span>&copy; {CURRENT_YEAR} KisanRoute AI. Smart Transport. Smart Queue.</span>
          <span>Serving Farmers, Transporters &amp; Mandis</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
