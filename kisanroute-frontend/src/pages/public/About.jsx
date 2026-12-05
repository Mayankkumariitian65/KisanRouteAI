import { Helmet } from "react-helmet-async";
import PageTransition from "../../components/common/PageTransition";

export function About() {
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
        <div className="container" style={{ maxWidth: "860px" }}>
          <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.75rem" }}>
            Our Mission
          </span>
          <h1>Eliminating Harvest Bottlenecks Between Farms and Mandis</h1>
          <p style={{ fontSize: "1.08rem" }}>
            Small and marginal farmers frequently face two costly bottlenecks after harvest: fragmented, high-cost local transport and unpredictable multi-hour queues outside agricultural mandis.
          </p>

          <div className="kr-grid-2" style={{ marginTop: "2rem" }}>
            <div className="kr-card">
              <h3>The Challenge</h3>
              <p style={{ marginBottom: 0 }}>
                Uncoordinated arrivals overload mandi gates during peak morning hours, causing spoilage of perishable crops while empty-return transport drives up per-quintal freight rates.
              </p>
            </div>
            <div className="kr-card">
              <h3>The KisanRoute Approach</h3>
              <p style={{ marginBottom: 0 }}>
                By pairing advance unloading slot reservations, cooperative bulk load matching, and live digital queue tokens, KisanRoute AI brings predictability to every stake-holder in the supply chain.
              </p>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

export default About;
