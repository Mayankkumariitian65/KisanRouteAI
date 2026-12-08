import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import ScrollReveal from "../../components/animations/ScrollReveal";
import FAQSection from "../../components/home/FAQSection";
import FeaturesSection from "../../components/home/FeaturesSection";
import HeroSection from "../../components/home/HeroSection";
import HowItWorksSection from "../../components/home/HowItWorksSection";
import SolutionsSection from "../../components/home/SolutionsSection";
import StatisticsSection from "../../components/home/StatisticsSection";
import api, { probeBackendHealth } from "../../services/api";
import {
  demoGetAdminAnalytics,
  demoGetMandiQueue,
  demoListMandis,
} from "../../services/demoStore";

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
  const { hash } = useLocation();
  const [homeState, setHomeState] = useState(() => {
    const localMandis = demoListMandis().data || [];
    const localAnalytics = demoGetAdminAnalytics();
    const firstMandi = localMandis[0];
    const localQueue = firstMandi ? demoGetMandiQueue(firstMandi._id) : null;
    const activeToken = localQueue?.tokens?.[0];

    return {
      isLiveBackend: false,
      mandis: localMandis,
      insights: {
        availableVehicles: localAnalytics.vehicles.available,
        totalVehicles: localAnalytics.vehicles.total,
        waitingQueueCount: localQueue?.summary?.waitingCount ?? 0,
        bookingCounts: localAnalytics.bookings,
      },
      stats: {
        isLiveBackend: false,
        mandisCount: localAnalytics.mandis.active,
        farmersCount: localAnalytics.users.farmer,
        vehiclesCount: localAnalytics.vehicles.total,
        bookingsCount: Object.values(localAnalytics.bookings).reduce((a, b) => a + b, 0),
        queueTokensCount: localAnalytics.queue.todayTokens,
      },
      queueInfo: {
        isLiveBackend: false,
        mandiName: firstMandi?.name || "Musallahpur Hat Mandi",
        tokenNumber: activeToken?.tokenNumber ? activeToken.tokenNumber.slice(-4) : "A025",
        waitMinutes: localQueue?.summary?.estimatedNextWaitMinutes || 42,
        farmersAhead: String(localQueue?.summary?.waitingCount ?? 7).padStart(2, "0"),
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

    async function syncFromBackendIfReady() {
      const health = await probeBackendHealth();
      if (!active || !health.reachable || health.database !== "connected") {
        return;
      }

      try {
        const [mandisRes, vehiclesRes] = await Promise.all([
          api.get("/mandis", { params: { limit: 10 } }),
          api.get("/vehicles", { params: { limit: 50 } }),
        ]);
        if (!active) return;

        const liveMandis = mandisRes?.data?.data || [];
        const liveVehicles = vehiclesRes?.data?.data || [];
        const availableVehicles = liveVehicles.filter((v) => v.status === "available").length;

        let queueInfo = {
          isLiveBackend: true,
          mandiName: liveMandis[0]?.name || "Mandi Queue",
          tokenNumber: "OPEN",
          waitMinutes: 0,
          farmersAhead: "00",
        };
        let waitingQueueCount = 0;

        if (liveMandis[0]) {
          try {
            const qRes = await api.get(`/queue/mandi/${liveMandis[0]._id}`);
            const board = qRes?.data?.data;
            const firstTok = board?.tokens?.[0];
            waitingQueueCount = board?.summary?.waitingCount ?? 0;
            queueInfo = {
              isLiveBackend: true,
              mandiName: liveMandis[0].name,
              tokenNumber: firstTok?.tokenNumber || "OPEN",
              waitMinutes: board?.summary?.estimatedNextWaitMinutes ?? 0,
              farmersAhead: String(waitingQueueCount).padStart(2, "0"),
            };
          } catch {
            // Keep basic mandi info if queue board request fails
          }
        }

        if (!active) return;
        setHomeState((prev) => ({
          ...prev,
          isLiveBackend: true,
          mandis: liveMandis.length > 0 ? liveMandis : prev.mandis,
          queueInfo,
          insights: {
            availableVehicles,
            totalVehicles: liveVehicles.length,
            waitingQueueCount,
            bookingCounts: {},
          },
          stats: {
            ...prev.stats,
            isLiveBackend: true,
            mandisCount: liveMandis.length,
            vehiclesCount: liveVehicles.length,
            queueTokensCount: waitingQueueCount,
          },
        }));
      } catch {
        // Keep local records cleanly if backend endpoints are unavailable
      }
    }

    syncFromBackendIfReady();
    return () => {
      active = false;
    };
  }, []);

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
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(HOME_SCHEMA)}</script>
      </Helmet>

      <HeroSection queueInfo={homeState.queueInfo} />
      <StatisticsSection stats={homeState.stats} />
      <FeaturesSection />
      <HowItWorksSection />
      <SolutionsSection
        mandis={homeState.mandis}
        insights={homeState.insights}
        isLiveBackend={homeState.isLiveBackend}
      />
      <FAQSection />

      {/* Section F: Final CTA */}
      <section className="section section-tint" aria-labelledby="final-cta-heading">
        <div className="container">
          <ScrollReveal>
            <div className="kr-final-cta">
              <div style={{ maxWidth: "600px" }}>
                <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.85rem" }}>
                  Get Started Today
                </span>
                <h2 id="final-cta-heading" style={{ marginBottom: "0.6rem" }}>
                  Ready to Streamline Your Next Farm-to-Mandi Dispatch?
                </h2>
                <p style={{ marginBottom: 0 }}>
                  Register as a Farmer, Transporter, or Driver to coordinate bookings, delivery slots, and gate queue tokens.
                </p>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.85rem" }}>
                <Link to="/booking" className="kr-btn kr-btn--lime">
                  Book Transport Now <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/register" className="kr-btn kr-btn--outline-light">
                  Create Account
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>
    </>
  );
}

export default Home;
