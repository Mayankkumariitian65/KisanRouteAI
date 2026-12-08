import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { SITE_IMAGES } from "../../assets/images";
import PageTransition from "../../components/common/PageTransition";
import StatisticsSection from "../../components/home/StatisticsSection";
import api, { probeBackendHealth } from "../../services/api";
import { demoGetAdminAnalytics } from "../../services/demoStore";

export function About() {
  const [stats, setStats] = useState(() => {
    const localAnalytics = demoGetAdminAnalytics();
    return {
      isLiveBackend: false,
      mandisCount: localAnalytics.mandis.active,
      farmersCount: localAnalytics.users.farmer,
      vehiclesCount: localAnalytics.vehicles.total,
      bookingsCount: Object.values(localAnalytics.bookings).reduce((a, b) => a + b, 0),
      queueTokensCount: localAnalytics.queue.todayTokens,
    };
  });

  useEffect(() => {
    let active = true;

    async function loadStats() {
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
        let waitingCount = 0;

        if (liveMandis[0]) {
          try {
            const qRes = await api.get(`/queue/mandi/${liveMandis[0]._id}`);
            waitingCount = qRes?.data?.data?.summary?.waitingCount ?? 0;
          } catch {
            // Keep default queue count if board is unavailable
          }
        }

        if (!active) return;
        setStats((prev) => ({
          ...prev,
          isLiveBackend: true,
          mandisCount: liveMandis.length,
          vehiclesCount: liveVehicles.length,
          queueTokensCount: waitingCount,
        }));
      } catch {
        // Keep local records if backend queries fail
      }
    }

    loadStats();
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageTransition>
      <Helmet>
        <title>About — KisanRoute AI</title>
        <meta
          name="description"
          content="Learn how KisanRoute AI addresses rural transport fragmentation and mandi gate congestion across Bihar."
        />
        <link rel="canonical" href="https://kisanroute.in/about" />
        <meta property="og:title" content="About — KisanRoute AI" />
        <meta
          property="og:description"
          content="Addressing post-harvest rural transport bottlenecks and mandi gate congestion with coordinated scheduling."
        />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="https://kisanroute.in/about" />
      </Helmet>

      <section className="section">
        <div className="container" style={{ maxWidth: "1020px" }}>
          <div className="kr-grid-2" style={{ alignItems: "center", gap: "2rem" }}>
            <div>
              <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.75rem" }}>
                Our Mission
              </span>
              <h1>Eliminating Harvest Bottlenecks Between Farms and Mandis</h1>
              <p style={{ fontSize: "1.05rem" }}>
                Small and marginal farmers frequently face two costly bottlenecks after harvest: fragmented, high-cost local transport and unpredictable multi-hour queues outside agricultural mandis.
              </p>
              <Link to="/how-it-works" className="kr-btn kr-btn--secondary kr-btn--sm" style={{ marginTop: "0.5rem" }}>
                Explore How It Works
              </Link>
            </div>

            <div className="kr-card kr-card--interactive" style={{ padding: "0.75rem" }}>
              <div className="kr-card-media" style={{ height: "235px" }}>
                <img
                  src={SITE_IMAGES.indianFarmersField}
                  alt="Indian farmer harvesting golden rice crops in sunlit agricultural fields"
                  style={{ objectPosition: "center 35%" }}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            </div>
          </div>

          <div className="kr-grid-2" style={{ marginTop: "2.25rem" }}>
            <div className="kr-card">
              <h3>The Challenge</h3>
              <p style={{ marginBottom: 0 }}>
                Uncoordinated arrivals overload mandi gates during peak morning hours, causing spoilage of perishable crops while empty-return transport drives up per-quintal freight rates.
              </p>
            </div>
            <div className="kr-card">
              <h3>The KisanRoute Approach</h3>
              <p style={{ marginBottom: 0 }}>
                By pairing advance unloading slot reservations, cooperative bulk load matching, and live digital queue tokens, KisanRoute AI brings predictability to every stakeholder in the supply chain.
              </p>
            </div>
          </div>
        </div>
      </section>

      <StatisticsSection stats={stats} />
    </PageTransition>
  );
}

export default About;
