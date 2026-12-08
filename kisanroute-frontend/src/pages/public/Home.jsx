import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import FAQSection from "../../components/home/FAQSection";
import FeaturesSection from "../../components/home/FeaturesSection";
import HeroSection from "../../components/home/HeroSection";
import HowItWorksSection from "../../components/home/HowItWorksSection";
import SolutionsSection from "../../components/home/SolutionsSection";
import StatisticsSection from "../../components/home/StatisticsSection";
import api from "../../services/api";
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
    const sampleMandis = demoListMandis().data || [];
    const sampleAnalytics = demoGetAdminAnalytics();
    const firstMandi = sampleMandis[0];
    const sampleQueue = firstMandi ? demoGetMandiQueue(firstMandi._id) : null;
    const activeToken = sampleQueue?.tokens?.[0];

    return {
      isLiveBackend: false,
      mandis: sampleMandis,
      stats: {
        isLiveBackend: false,
        mandisCount: sampleAnalytics.mandis.active,
        farmersCount: sampleAnalytics.users.farmer,
        vehiclesCount: sampleAnalytics.vehicles.total,
        bookingsCount: Object.values(sampleAnalytics.bookings).reduce((a, b) => a + b, 0),
        queueTokensCount: sampleAnalytics.queue.todayTokens,
      },
      queueInfo: {
        isLiveBackend: false,
        mandiName: firstMandi?.name || "Musallahpur Hat Mandi",
        tokenNumber: activeToken?.tokenNumber ? activeToken.tokenNumber.slice(-4) : "A025",
        waitMinutes: sampleQueue?.summary?.estimatedNextWaitMinutes || 42,
        farmersAhead: String(sampleQueue?.summary?.waitingCount ?? 7).padStart(2, "0"),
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
    // Probe public backend endpoints only; never invent live stats if DB is standby/offline.
    Promise.all([api.get("/health"), api.get("/mandis", { params: { limit: 10 } })])
      .then(async ([healthRes, mandisRes]) => {
        if (!active) return;
        const dbConnected = healthRes?.data?.database === "connected";
        const liveMandis = mandisRes?.data?.data || [];
        if (!dbConnected || liveMandis.length === 0) return;

        let queueInfo = {
          isLiveBackend: true,
          mandiName: liveMandis[0].name,
          tokenNumber: "OPEN",
          waitMinutes: 0,
          farmersAhead: "00",
        };

        try {
          const qRes = await api.get(`/queue/mandi/${liveMandis[0]._id}`);
          const board = qRes?.data?.data;
          const firstTok = board?.tokens?.[0];
          queueInfo = {
            isLiveBackend: true,
            mandiName: liveMandis[0].name,
            tokenNumber: firstTok?.tokenNumber || "OPEN",
            waitMinutes: board?.summary?.estimatedNextWaitMinutes ?? 0,
            farmersAhead: String(board?.summary?.waitingCount ?? 0).padStart(2, "0"),
          };
        } catch {
          // Keep public mandi summary if queue query fails
        }

        if (!active) return;
        setHomeState((prev) => ({
          ...prev,
          isLiveBackend: true,
          mandis: liveMandis,
          queueInfo,
          stats: {
            ...prev.stats,
            isLiveBackend: true,
            mandisCount: liveMandis.length,
          },
        }));
      })
      .catch(() => {
        // Keep clearly labeled demo dataset when backend is offline or standby
      });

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
        isLiveBackend={homeState.isLiveBackend}
      />
      <FAQSection />
    </>
  );
}

export default Home;
