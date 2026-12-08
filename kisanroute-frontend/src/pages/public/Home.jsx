import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import FeaturesSection from "../../components/home/FeaturesSection";
import HeroSection from "../../components/home/HeroSection";
import api, { probeBackendHealth } from "../../services/api";
import {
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
  const [queueInfo, setQueueInfo] = useState(() => {
    const localMandis = demoListMandis().data || [];
    const firstMandi = localMandis[0];
    const localQueue = firstMandi ? demoGetMandiQueue(firstMandi._id) : null;
    const activeToken = localQueue?.tokens?.[0];

    return {
      isLiveBackend: false,
      mandiName: firstMandi?.name || "Musallahpur Hat Mandi",
      tokenNumber: activeToken?.tokenNumber ? activeToken.tokenNumber.slice(-4) : "A025",
      waitMinutes: localQueue?.summary?.estimatedNextWaitMinutes || 42,
      farmersAhead: String(localQueue?.summary?.waitingCount ?? 7).padStart(2, "0"),
    };
  });

  useEffect(() => {
    let active = true;

    async function syncQueueFromBackendIfReady() {
      const health = await probeBackendHealth();
      if (!active || !health.reachable || health.database !== "connected") {
        return;
      }

      try {
        const mandisRes = await api.get("/mandis", { params: { limit: 5 } });
        if (!active) return;

        const liveMandis = mandisRes?.data?.data || [];
        let nextQueue = {
          isLiveBackend: true,
          mandiName: liveMandis[0]?.name || "Mandi Queue",
          tokenNumber: "OPEN",
          waitMinutes: 0,
          farmersAhead: "00",
        };

        if (liveMandis[0]) {
          try {
            const qRes = await api.get(`/queue/mandi/${liveMandis[0]._id}`);
            const board = qRes?.data?.data;
            const firstTok = board?.tokens?.[0];
            const waitingQueueCount = board?.summary?.waitingCount ?? 0;
            nextQueue = {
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
        setQueueInfo(nextQueue);
      } catch {
        // Keep local records cleanly if backend endpoints are unavailable
      }
    }

    syncQueueFromBackendIfReady();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Helmet>
        <title>KisanRoute AI — Smarter Farming. Faster Logistics. Better Profits.</title>
        <meta
          name="description"
          content="Book verified agricultural transport, join bulk crop pools, reserve mandi delivery slots, and track live queue tokens with KisanRoute AI."
        />
        <link rel="canonical" href="https://kisanroute.in/" />
        <meta property="og:title" content="KisanRoute AI — Smarter Farming. Faster Logistics. Better Profits." />
        <meta
          property="og:description"
          content="Coordinated farm-to-mandi transport booking, bulk load pooling, delivery slots, and live digital queue tokens."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kisanroute.in/" />
        <meta name="twitter:card" content="summary_large_image" />
        <script type="application/ld+json">{JSON.stringify(HOME_SCHEMA)}</script>
      </Helmet>

      <HeroSection queueInfo={queueInfo} />
      <FeaturesSection />
    </>
  );
}

export default Home;
