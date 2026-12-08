import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Sprout } from "lucide-react";
import Modal from "./Modal";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const [policyModal, setPolicyModal] = useState(null);

  return (
    <>
      <footer className="kr-footer">
        <div className="container">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "2rem",
              marginBottom: "2.25rem",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
                <span className="kr-brand-mark" aria-hidden="true">
                  <Sprout size={18} />
                </span>
                <strong style={{ color: "var(--color-white)", fontSize: "1.12rem" }}>
                  KisanRoute AI
                </strong>
              </div>
              <p style={{ color: "rgba(255,255,255,0.78)", fontSize: "0.9rem" }}>
                Agricultural transport booking, bulk load pooling, mandi delivery slots, and live queue coordination from farm to mandi.
              </p>
            </div>

            <div>
              <h4>Quick Links</h4>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.5rem", fontSize: "0.92rem" }}>
                <li><Link to="/">Home</Link></li>
                <li><Link to="/features">Features</Link></li>
                <li><Link to="/how-it-works">How It Works</Link></li>
                <li><Link to="/features#solutions">Solutions</Link></li>
              </ul>
            </div>

            <div>
              <h4>Resources &amp; Portals</h4>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.5rem", fontSize: "0.92rem" }}>
                <li><Link to="/about">About Platform</Link></li>
                <li><Link to="/contact">Contact Support</Link></li>
                <li><Link to="/login">Sign In</Link></li>
                <li><Link to="/register">Create Account</Link></li>
              </ul>
            </div>

            <div>
              <h4>Contact &amp; Legal</h4>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.5rem", fontSize: "0.92rem" }}>
                <li style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                  <Mail size={15} aria-hidden="true" />
                  <a href="mailto:support@kisanroute.in">support@kisanroute.in</a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicyModal("privacy")}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "rgba(255,255,255,0.88)",
                      padding: 0,
                      cursor: "pointer",
                      font: "inherit",
                    }}
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setPolicyModal("terms")}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "rgba(255,255,255,0.88)",
                      padding: 0,
                      cursor: "pointer",
                      font: "inherit",
                    }}
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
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
            <span>&copy; {CURRENT_YEAR} KisanRoute AI. All rights reserved.</span>
            <span>Farm-to-Mandi Logistics &amp; Queue Coordination</span>
          </div>
        </div>
      </footer>

      <Modal
        open={Boolean(policyModal)}
        onClose={() => setPolicyModal(null)}
        title={policyModal === "privacy" ? "Privacy Policy" : "Terms & Conditions"}
      >
        {policyModal === "privacy" ? (
          <p style={{ marginBottom: 0 }}>
            KisanRoute AI stores only the account, booking, vehicle, and mandi queue details required to coordinate transport dispatches. Passwords are encrypted and never stored in plain text. Demo mode data stays in your browser&apos;s local storage.
          </p>
        ) : (
          <p style={{ marginBottom: 0 }}>
            Estimated transit times, freight fares, and queue wait times displayed in KisanRoute AI are operational estimates to assist planning and depend on real-world traffic and mandi unloading throughput.
          </p>
        )}
      </Modal>
    </>
  );
}

export default Footer;
