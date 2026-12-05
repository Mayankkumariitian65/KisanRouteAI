import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import {
  Bell,
  CalendarClock,
  Cpu,
  ListOrdered,
  MapPin,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import PageTransition from "../../components/common/PageTransition";
import FeatureCard from "../../components/cards/FeatureCard";

const FEATURES = [
  {
    icon: Truck,
    title: "Dedicated Vehicle Booking",
    description:
      "Select verified tractor trolleys, pickup vans, mini-trucks, or full trucks matched to your crop load.",
    badge: "Farmers",
  },
  {
    icon: Users,
    title: "Cluster Bulk Pooling",
    description:
      "Join district-level bulk groups heading to the same mandi and unlock shared freight savings.",
    badge: "Cost Saver",
  },
  {
    icon: CalendarCheckOrClock(),
    title: "Capacity-Guarded Delivery Slots",
    description:
      "Reserve morning or afternoon unloading windows with atomic slot capacity validation.",
    badge: "Slots",
  },
  {
    icon: ListOrdered,
    title: "Real-Time Mandi Queue Tokens",
    description:
      "Receive sequential gate tokens with live Socket.IO position updates and gate call alerts.",
    badge: "Live Socket",
  },
  {
    icon: MapPin,
    title: "Trip & ETA Tracking",
    description:
      "Drivers report checkpoints and coordinates so farmers and transporters see honest distance-based ETA estimates.",
    badge: "Trips",
  },
  {
    icon: Cpu,
    title: "AI Transport Advisor",
    description:
      "Get crop-aware vehicle sizing, slot timing, and perishable handling tips powered by Gemini or built-in heuristics.",
    badge: "AI Assist",
  },
  {
    icon: Bell,
    title: "Instant Role Notifications",
    description:
      "Automatic alerts for booking confirmation, driver assignment, gate call, and bulk vehicle matches.",
    badge: "Alerts",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access Portals",
    description:
      "Dedicated dashboards for Farmers, Transporters, Drivers, and Mandi Admins protected by JWT authorization.",
    badge: "Security",
  },
];

function CalendarCheckOrClock() {
  return CalendarClock;
}

export function Features() {
  return (
    <PageTransition>
      <Helmet>
        <title>Features — KisanRoute AI</title>
        <meta
          name="description"
          content="Explore KisanRoute AI capabilities: transport booking, bulk load matching, mandi delivery slots, live queue tokens, and driver trip updates."
        />
        <link rel="canonical" href="https://kisanroute.in/features" />
        <meta property="og:title" content="Features — KisanRoute AI" />
        <meta
          property="og:description"
          content="Transport booking, cooperative bulk load pooling, delivery slot reservations, and real-time mandi queue coordination."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kisanroute.in/features" />
      </Helmet>

      <section className="section">
        <div className="container">
          <div style={{ maxWidth: "700px", marginBottom: "2.5rem" }}>
            <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.75rem" }}>
              Platform Capabilities
            </span>
            <h1>Built for End-to-End Mandi Logistics</h1>
            <p>
              Every tool in KisanRoute AI maps directly to real agricultural transport operations—from farm-gate pickup to mandi unloading.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "1.25rem",
              marginBottom: "2.5rem",
            }}
          >
            {FEATURES.map((feat) => (
              <FeatureCard key={feat.title} {...feat} />
            ))}
          </div>

          <div className="kr-card section-tint" style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
            <div>
              <h3 style={{ marginBottom: "0.25rem" }}>Ready to schedule your next mandi dispatch?</h3>
              <p style={{ margin: 0 }}>Create a farmer, transporter, or driver account in seconds.</p>
            </div>
            <Link to="/register" className="kr-btn kr-btn--primary">
              Create Account
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

export default Features;
