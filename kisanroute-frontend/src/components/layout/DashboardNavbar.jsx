import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, Menu, RotateCcw } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { useNotifications } from "../../hooks/useNotifications";
import { resetDemoDataset } from "../../services/bookingService";
import Button from "../common/Button";
import Modal from "../common/Modal";

export function DashboardNavbar({ onMenuClick, onResetFeedback }) {
  const { user, isDemoMode, refreshUser } = useAuth();
  const { unreadCount, reload } = useNotifications();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const canResetDemo = isDemoMode || user?.role === "admin";
  const notifPath = user?.role === "farmer" ? "/farmer/notifications" : null;

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      const result = await resetDemoDataset();
      await refreshUser();
      await reload();
      setConfirmOpen(false);
      window.dispatchEvent(
        new CustomEvent("kisanroute:demo-reset", {
          detail: {
            type: "success",
            message:
              result?.message ||
              "Demo data reset successfully. Registered user accounts were preserved.",
          },
        }),
      );
    } catch (err) {
      setConfirmOpen(false);
      onResetFeedback?.({
        type: "error",
        message: err.message || "Failed to reset demo data.",
      });
    } finally {
      setResetting(false);
    }
  };

  return (
    <>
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
          {canResetDemo ? (
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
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

      <Modal
        open={confirmOpen}
        onClose={() => !resetting && setConfirmOpen(false)}
        title="Confirm Demo Data Reset"
      >
        <p style={{ marginBottom: "1.25rem" }}>
          This will restore demo bookings, delivery slots, trips, bulk groups, and queue tokens to the initial sample dataset. Your registered user accounts will be preserved.
        </p>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setConfirmOpen(false)}
            disabled={resetting}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleConfirmReset}
            loading={resetting}
          >
            Confirm Reset
          </Button>
        </div>
      </Modal>
    </>
  );
}

export default DashboardNavbar;
