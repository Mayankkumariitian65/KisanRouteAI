import { Helmet } from "react-helmet-async";
import { Mail, MapPin, Phone } from "lucide-react";
import PageTransition from "../../components/common/PageTransition";

export function Contact() {
  return (
    <PageTransition>
      <Helmet>
        <title>Contact — KisanRoute AI</title>
        <meta
          name="description"
          content="Contact the KisanRoute AI team for mandi onboarding, fleet partnerships, and farmer support."
        />
        <link rel="canonical" href="https://kisanroute.in/contact" />
        <meta property="og:title" content="Contact — KisanRoute AI" />
        <meta
          property="og:description"
          content="Reach out for mandi yard onboarding, transporter fleet registration, or farmer support."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kisanroute.in/contact" />
      </Helmet>

      <section className="section">
        <div className="container" style={{ maxWidth: "820px" }}>
          <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.75rem" }}>
            Get In Touch
          </span>
          <h1>Contact KisanRoute AI</h1>
          <p>
            Reach out for mandi yard onboarding, transporter fleet registration, or technical support.
          </p>

          <div className="kr-grid-3" style={{ marginTop: "2rem" }}>
            <div className="kr-card">
              <Mail size={22} color="var(--color-primary)" aria-hidden="true" />
              <h3 style={{ marginTop: "0.75rem" }}>Support Email</h3>
              <p style={{ marginBottom: 0 }}>
                <a href="mailto:support@kisanroute.in">support@kisanroute.in</a>
              </p>
            </div>
            <div className="kr-card">
              <Phone size={22} color="var(--color-primary)" aria-hidden="true" />
              <h3 style={{ marginTop: "0.75rem" }}>Operations Desk</h3>
              <p style={{ marginBottom: 0 }}>Mon–Sat, 07:00 AM – 07:00 PM IST</p>
            </div>
            <div className="kr-card">
              <MapPin size={22} color="var(--color-primary)" aria-hidden="true" />
              <h3 style={{ marginTop: "0.75rem" }}>Region</h3>
              <p style={{ marginBottom: 0 }}>Patna &amp; Bihar Mandi Network</p>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

export default Contact;
