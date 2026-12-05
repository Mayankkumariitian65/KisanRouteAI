import { Helmet } from "react-helmet-async";
import NotificationCard from "../../components/cards/NotificationCard";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import PageTransition from "../../components/common/PageTransition";
import { useNotifications } from "../../hooks/useNotifications";

export function Notifications() {
  const { notifications, unreadCount, loading, markRead, markAllRead } =
    useNotifications();

  return (
    <PageTransition>
      <Helmet>
        <title>Notifications — KisanRoute AI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="kr-page-header">
        <div>
          <h1 style={{ fontSize: "1.75rem", marginBottom: "0.25rem" }}>Notifications</h1>
          <p style={{ margin: 0 }}>
            {unreadCount} unread alert{unreadCount === 1 ? "" : "s"}.
          </p>
        </div>
        {unreadCount > 0 ? (
          <Button variant="secondary" size="sm" onClick={markAllRead}>
            Mark All Read
          </Button>
        ) : null}
      </div>

      {loading ? (
        <Loader rows={4} />
      ) : notifications.length === 0 ? (
        <div className="kr-empty-state">
          <p>No notifications yet. Booking, queue, and trip updates will appear here.</p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "0.85rem" }}>
          {notifications.map((n) => (
            <NotificationCard
              key={n._id}
              notification={n}
              onMarkRead={markRead}
            />
          ))}
        </div>
      )}
    </PageTransition>
  );
}

export default Notifications;
