import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <>
      <Helmet>
        <title>Page Not Found — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <section className="section">
        <div className="container" style={{ textAlign: "center", maxWidth: "560px" }}>
          <span className="kr-badge kr-badge--warning" style={{ marginBottom: "0.75rem" }}>
            404 Error
          </span>
          <h1>Page Not Found</h1>
          <p>
            The page you requested does not exist or has moved. Return to the home page or sign in to your dashboard.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "1.5rem" }}>
            <Link to="/" className="kr-btn kr-btn--primary">
              Go Home
            </Link>
            <Link to="/login" className="kr-btn kr-btn--secondary">
              Log In
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

export default NotFound;
