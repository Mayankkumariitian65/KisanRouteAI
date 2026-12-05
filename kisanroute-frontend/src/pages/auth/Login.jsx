import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/common/Button";
import PageTransition from "../../components/common/PageTransition";
import { useAuth } from "../../hooks/useAuth";
import { getDemoCredentialsList } from "../../services/demoStore";
import { ROLE_HOME_PATHS } from "../../utils/constants";

const DEMO_ACCOUNTS = getDemoCredentialsList();

export function Login() {
  const { login, demoLoginRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState("");

  const redirectAfterAuth = (user) => {
    const fallbackPath = ROLE_HOME_PATHS[user.role] || "/farmer/dashboard";
    const from = location.state?.from?.pathname;
    const safeTarget =
      from && from.startsWith("/") && !from.startsWith("//") ? from : fallbackPath;
    navigate(safeTarget, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await login({ identifier: identifier.trim(), password });
      redirectAfterAuth(user);
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (role) => {
    setError("");
    setDemoLoadingRole(role);
    try {
      const user = await demoLoginRole(role);
      redirectAfterAuth(user);
    } catch (err) {
      setError(err.message || "Demo login failed.");
    } finally {
      setDemoLoadingRole("");
    }
  };

  return (
    <PageTransition>
      <Helmet>
        <title>Log In — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <section className="section">
        <div className="container" style={{ maxWidth: "960px" }}>
          <div className="kr-grid-2" style={{ alignItems: "start" }}>
            <div className="kr-card">
              <h1 style={{ fontSize: "1.75rem" }}>Sign In to KisanRoute AI</h1>
              <p>Access your farmer, transporter, driver, or admin workspace.</p>

              {error ? (
                <div className="kr-alert kr-alert--error" role="alert">
                  {error}
                </div>
              ) : null}

              <form onSubmit={handleSubmit}>
                <div className="kr-field">
                  <label className="kr-label" htmlFor="login-identifier">
                    Mobile Number or Email
                  </label>
                  <span className="kr-stat-label">10-digit mobile number or registered email</span>
                  <input
                    id="login-identifier"
                    name="username"
                    type="text"
                    autoComplete="username"
                    className="kr-input"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    required
                    placeholder="9876543210"
                  />
                </div>

                <div className="kr-field">
                  <label className="kr-label" htmlFor="login-password">
                    Password
                  </label>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    className="kr-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    placeholder="Enter your password"
                  />
                </div>

                <Button type="submit" loading={submitting} style={{ width: "100%" }}>
                  Sign In
                </Button>
              </form>

              <p style={{ marginTop: "1.25rem", marginBottom: 0, textAlign: "center", fontSize: "0.92rem" }}>
                New to KisanRoute AI?{" "}
                <Link to="/register">
                  <strong>Create an account</strong>
                </Link>
              </p>
            </div>

            <aside className="kr-card section-tint" aria-label="Hackathon demo credentials">
              <span className="kr-badge kr-badge--lime" style={{ marginBottom: "0.75rem" }}>
                Round 1 Demo Access • Local Persistence
              </span>
              <h2 style={{ fontSize: "1.3rem" }}>Quick Role Demo Login</h2>
              <p style={{ fontSize: "0.92rem" }}>
                Test all four roles instantly without MongoDB Atlas credentials. Changes persist in browser <code>localStorage</code>.
              </p>

              <div style={{ display: "grid", gap: "0.75rem" }}>
                {DEMO_ACCOUNTS.map((acc) => (
                  <div
                    key={acc.role}
                    style={{
                      background: "var(--color-white)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "var(--radius-md)",
                      padding: "0.85rem 1rem",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.75rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <strong style={{ color: "var(--color-forest)" }}>{acc.label}</strong>
                      <div style={{ fontSize: "0.82rem", color: "var(--color-muted)" }}>
                        {acc.name} • Phone: <code>{acc.phone}</code> • Pass: <code>{acc.password}</code>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={demoLoadingRole === acc.role}
                      onClick={() => handleQuickDemo(acc.role)}
                    >
                      Login as {acc.label}
                    </Button>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

export default Login;
