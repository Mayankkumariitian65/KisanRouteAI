import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck, Sprout } from "lucide-react";
import { SITE_IMAGES } from "../../assets/images";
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
  const [showPassword, setShowPassword] = useState(false);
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

      <section className="section section-tint" style={{ paddingBlock: "2.75rem" }}>
        <div className="container">
          <div className="kr-auth-split">
            <aside className="kr-auth-aside" aria-label="KisanRoute AI platform highlights">
              <img
                src={SITE_IMAGES.grainWarehouseStorage}
                alt="Modern agricultural grain storage warehouse with stacked jute produce sacks"
                className="kr-auth-aside-img"
                aria-hidden="true"
              />
              <div className="kr-auth-aside-inner">
                <span className="kr-badge kr-badge--lime" style={{ marginBottom: "1rem" }}>
                  <Sprout size={14} aria-hidden="true" /> Farm-to-Mandi Logistics
                </span>
                <h2 style={{ fontSize: "1.9rem" }}>Welcome Back to KisanRoute AI</h2>
                <p>
                  Sign in to manage transport bookings, delivery slots, bulk load pools, driver checkpoints, and mandi gate queues.
                </p>
              </div>

              <div className="kr-auth-aside-inner" style={{ marginTop: "2rem" }}>
                <div
                  style={{
                    background: "rgba(20, 45, 32, 0.85)",
                    border: "1px solid rgba(198, 243, 106, 0.22)",
                    borderRadius: "var(--radius-md)",
                    padding: "1rem",
                    marginBottom: "1rem",
                  }}
                >
                  <strong style={{ display: "flex", alignItems: "center", gap: "0.45rem", color: "var(--color-lime)", fontSize: "0.85rem", marginBottom: "0.5rem" }}>
                    <ShieldCheck size={16} aria-hidden="true" /> Quick Role Access
                  </strong>
                  <div style={{ display: "grid", gap: "0.55rem" }}>
                    {DEMO_ACCOUNTS.map((acc) => (
                      <div
                        key={acc.role}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                          fontSize: "0.8rem",
                          padding: "0.45rem 0.6rem",
                          borderRadius: "8px",
                          background: "rgba(255, 255, 255, 0.06)",
                        }}
                      >
                        <div>
                          <strong style={{ color: "var(--color-white)" }}>{acc.label}</strong>
                          <div style={{ color: "rgba(255,255,255,0.72)" }}>
                            {acc.phone} • {acc.password}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="lime"
                          loading={demoLoadingRole === acc.role}
                          onClick={() => handleQuickDemo(acc.role)}
                        >
                          Sign In
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </aside>

            <div className="kr-auth-panel">
              <div style={{ maxWidth: "430px", width: "100%", margin: "0 auto" }}>
                <h1 style={{ fontSize: "1.9rem", marginBottom: "0.35rem" }}>Sign In</h1>
                <p style={{ marginBottom: "1.5rem" }}>
                  Access your Farmer, Transporter, Driver, or Admin workspace.
                </p>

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
                    <div className="kr-password-wrap">
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        className="kr-input"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        minLength={6}
                        placeholder="Enter your password"
                      />
                      <button
                        type="button"
                        className="kr-password-toggle"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" loading={submitting} style={{ width: "100%", marginTop: "0.5rem" }}>
                    Sign In
                  </Button>
                </form>

                <p style={{ marginTop: "1.35rem", marginBottom: 0, textAlign: "center", fontSize: "0.92rem" }}>
                  New to KisanRoute AI?{" "}
                  <Link to="/register">
                    <strong>Create an account</strong>
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

export default Login;
