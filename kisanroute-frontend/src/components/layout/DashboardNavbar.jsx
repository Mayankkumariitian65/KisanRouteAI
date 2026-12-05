import { Link } from "react-router-dom";
import { Bell, Menu, RotateCcw } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { resetDemoDatabase } from "../../services/demoStore";

export function DashboardNavbar({ onMenuClick }) {
  const { user, isDemoMode, refreshUser } = useAuth();
  const { unreadCount, reload } = useNotifications();

  const notifPath =
    user?.role === "farmer" ? "/farmer/notifications" : null;

  const handleResetDemo = async () => {
    resetDemoDatabase();
    await refreshUser();
    await reload();
    window.location.reload();
  };

  return (
    <header className="kr-dashboard-topbar">
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
        <button
          type="button"
          className="kr-btn kr-btn--ghost kr-btn--sm kr-mobile-toggle"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <strong style={{ color: "var(--color-forest)" }}>{user?.name || "User"}</strong>
          <span
            className="kr-badge kr-badge--lime"
            style={{ marginLeft: "0.6rem", textTransform: "capitalize" }}
          >
            {user?.role}
          </span>
          {isDemoMode ? (
            <span className="kr-badge kr-badge--info" style={{ marginLeft: "0.5rem" }}>
              Demo Mode
            </span>
          ) : null}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
        {isDemoMode ? (
          <button
            type="button"
            onClick={handleResetDemo}
            className="kr-btn kr-btn--ghost kr-btn--sm"
            title="Reset demo records back to initial sample dataset"
          >
            <RotateCcw size={15} /> Reset Demo
          </button>
        ) : null}
        {notifPath ? (
          <Link
            to={notifPath}
            className="kr-btn kr-btn--secondary kr-btn--sm"
            aria-label={`Notifications (${unreadCount} unread)`}
          >
            <Bell size={16} />
            <span>{unreadCount}</span>
          </Link>
        ) : null}
        <Link to="/" className="kr-btn kr-btn--ghost kr-btn--sm">
          Public Site
        </Link>
      </div>
    </header>
  );
}

export default DashboardNavbar;
