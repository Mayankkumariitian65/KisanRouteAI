import { Bell, Check } from "lucide-react";
import { formatDateTime } from "../../utils/formatDate";

export function NotificationCard({ notification, onMarkRead }) {
  return (
    <article
      className="kr-card"
      style={{
        borderLeft: notification.isRead
          ? "1px solid var(--color-border)"
          : "4px solid var(--color-primary)",
        background: notification.isRead ? "var(--color-white)" : "var(--color-tint)",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <div style={{ color: "var(--color-primary)", marginTop: "2px" }} aria-hidden="true">
            <Bell size={18} />
          </div>
          <div>
            <h3 style={{ margin: "0 0 0.25rem", fontSize: "1rem" }}>{notification.title}</h3>
            <p style={{ margin: "0 0 0.35rem", fontSize: "0.9rem" }}>{notification.message}</p>
            <span style={{ fontSize: "0.78rem", color: "var(--color-muted)" }}>
              {formatDateTime(notification.createdAt)} • {notification.type}
            </span>
          </div>
        </div>
        {!notification.isRead && onMarkRead ? (
          <button
            type="button"
            className="kr-btn kr-btn--secondary kr-btn--sm"
            onClick={() => onMarkRead(notification._id)}
          >
            <Check size={15} /> Mark Read
          </button>
        ) : null}
      </div>
    </article>
  );
}

export default NotificationCard;
