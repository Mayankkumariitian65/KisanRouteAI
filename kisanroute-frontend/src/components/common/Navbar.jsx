import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, Sprout, X } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { ROLE_HOME_PATHS } from "../../utils/constants";

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const dashboardPath = user ? ROLE_HOME_PATHS[user.role] || "/farmer/dashboard" : "/login";

  return (
    <header className="kr-navbar">
      <div className="container kr-navbar-inner">
        <Link to="/" className="kr-brand">
          <span className="kr-brand-mark" aria-hidden="true">
            <Sprout size={20} />
          </span>
          <span>KisanRoute AI</span>
        </Link>

        <nav aria-label="Main navigation">
          <ul className="kr-nav-links">
            <li>
              <NavLink to="/" end className="kr-nav-link">
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/features" className="kr-nav-link">
                Features
              </NavLink>
            </li>
            <li>
              <NavLink to="/how-it-works" className="kr-nav-link">
                How It Works
              </NavLink>
            </li>
            <li>
              <NavLink to="/about" className="kr-nav-link">
                About
              </NavLink>
            </li>
            <li>
              <NavLink to="/contact" className="kr-nav-link">
                Contact
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="kr-nav-actions">
          {isAuthenticated ? (
            <>
              <Link to={dashboardPath} className="kr-btn kr-btn--primary kr-btn--sm">
                Dashboard
              </Link>
              <button
                type="button"
                onClick={logout}
                className="kr-btn kr-btn--secondary kr-btn--sm"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="kr-btn kr-btn--ghost kr-btn--sm">
                Log In
              </Link>
              <Link to="/register" className="kr-btn kr-btn--primary kr-btn--sm">
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="kr-btn kr-btn--ghost kr-btn--sm kr-mobile-toggle"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
          aria-label="Toggle navigation menu"
        >
          {drawerOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {drawerOpen ? (
        <div
          style={{
            background: "var(--color-white)",
            borderBottom: "1px solid var(--color-border)",
            padding: "1rem 1.25rem",
            display: "grid",
            gap: "0.75rem",
          }}
        >
          <NavLink to="/" end onClick={() => setDrawerOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/features" onClick={() => setDrawerOpen(false)}>
            Features
          </NavLink>
          <NavLink to="/how-it-works" onClick={() => setDrawerOpen(false)}>
            How It Works
          </NavLink>
          <NavLink to="/about" onClick={() => setDrawerOpen(false)}>
            About
          </NavLink>
          <NavLink to="/contact" onClick={() => setDrawerOpen(false)}>
            Contact
          </NavLink>
          <hr style={{ border: "none", borderTop: "1px solid var(--color-border)", margin: "0.25rem 0" }} />
          {isAuthenticated ? (
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <Link
                to={dashboardPath}
                className="kr-btn kr-btn--primary kr-btn--sm"
                onClick={() => setDrawerOpen(false)}
              >
                Dashboard
              </Link>
              <button
                type="button"
                className="kr-btn kr-btn--secondary kr-btn--sm"
                onClick={() => {
                  logout();
                  setDrawerOpen(false);
                }}
              >
                Logout
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", gap: "0.75rem" }}>
              <Link
                to="/login"
                className="kr-btn kr-btn--secondary kr-btn--sm"
                onClick={() => setDrawerOpen(false)}
              >
                Log In
              </Link>
              <Link
                to="/register"
                className="kr-btn kr-btn--primary kr-btn--sm"
                onClick={() => setDrawerOpen(false)}
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      ) : null}
    </header>
  );
}

export default Navbar;
