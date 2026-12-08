import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation } from "react-router-dom";
import {
  Bell,
  CalendarClock,
  Cpu,
  ListOrdered,
  MapPin,
  ShieldCheck,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import { SITE_IMAGES } from "../../assets/images";
import PageTransition from "../../components/common/PageTransition";
import FeatureCard from "../../components/cards/FeatureCard";
import SolutionsSection from "../../components/home/SolutionsSection";
import api, { probeBackendHealth } from "../../services/api";
import {
  demoGetAdminAnalytics,
  demoGetMandiQueue,
  demoListMandis,
} from "../../services/demoStore";

const AGRITECH_HIGHLIGHTS = [
  {
    icon: Cpu,
    title: "Smart Farming & Precision Visibility",
    description:
      "Connect harvest readiness and drone-monitored field yields directly with downstream mandi transport scheduling.",
    badge: "AgriTech",
    image: SITE_IMAGES.smartFarmingDrone,
    imageAlt: "Agricultural drone flying above green rice paddy fields for crop monitoring",
  },
  {
    icon: Warehouse,
    title: "Storage & Warehouse Dispatch",
    description:
      "Coordinate sack-packed produce storage and warehouse dispatch windows ahead of peak mandi arrivals.",
    badge: "Storage",
    image: SITE_IMAGES.grainWarehouseStorage,
    imageAlt: "Organized agricultural grain warehouse with neatly stacked jute produce sacks",
  },
  {
    icon: ShieldCheck,
    title: "AI Logistics Intelligence",
    description:
      "Use real booking, distance, and mandi gate queue counts to surface practical slot and ETA recommendations.",
    badge: "Smart Tech",
    image: SITE_IMAGES.modernAgritechField,
    imageAlt: "Modern agricultural technology visualization in an open farmland setting",
  },
];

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
  const { hash } = useLocation();
  const [solutionsState, setSolutionsState] = useState(() => {
    const localMandis = demoListMandis().data || [];
    const localAnalytics = demoGetAdminAnalytics();
    const firstMandi = localMandis[0];
    const localQueue = firstMandi ? demoGetMandiQueue(firstMandi._id) : null;

    return {
      isLiveBackend: false,
      mandis: localMandis,
      insights: {
        availableVehicles: localAnalytics.vehicles.available,
        totalVehicles: localAnalytics.vehicles.total,
        waitingQueueCount: localQueue?.summary?.waitingCount ?? 0,
        bookingCounts: localAnalytics.bookings,
      },
    };
  });

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace(/^#/, "");
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  }, [hash]);

  useEffect(() => {
    let active = true;

    async function syncMandiInsights() {
      const health = await probeBackendHealth();
      if (!active || !health.reachable || health.database !== "connected") return;

      try {
        const [mandisRes, vehiclesRes] = await Promise.all([
          api.get("/mandis", { params: { limit: 10 } }),
          api.get("/vehicles", { params: { limit: 50 } }),
        ]);
        if (!active) return;

        const liveMandis = mandisRes?.data?.data || [];
        const liveVehicles = vehiclesRes?.data?.data || [];
        const availableVehicles = liveVehicles.filter((v) => v.status === "available").length;
        let waitingQueueCount = 0;

        if (liveMandis[0]) {
          try {
            const qRes = await api.get(`/queue/mandi/${liveMandis[0]._id}`);
            waitingQueueCount = qRes?.data?.data?.summary?.waitingCount ?? 0;
          } catch {
            // Keep default waiting count
          }
        }

        if (!active) return;
        setSolutionsState((prev) => ({
          isLiveBackend: true,
          mandis: liveMandis.length > 0 ? liveMandis : prev.mandis,
          insights: {
            availableVehicles,
            totalVehicles: liveVehicles.length,
            waitingQueueCount,
            bookingCounts: {},
          },
        }));
      } catch {
        // Retain local records on error
      }
    }

    syncMandiInsights();
    return () => {
      active = false;
    };
  }, []);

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

          <div style={{ marginBottom: "2.5rem" }}>
            <span className="kr-section-eyebrow">Technology &amp; Infrastructure</span>
            <h2 style={{ marginBottom: "1rem" }}>From Smart Fields to Storage &amp; Dispatch</h2>
            <div className="kr-grid-3">
              {AGRITECH_HIGHLIGHTS.map((item) => (
                <FeatureCard key={item.title} {...item} />
              ))}
            </div>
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

      <SolutionsSection
        mandis={solutionsState.mandis}
        insights={solutionsState.insights}
        isLiveBackend={solutionsState.isLiveBackend}
      />
    </PageTransition>
  );
}

export default Features;
