import { NavLink } from "react-router-dom";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  MapPin,
  Sparkles,
  Sprout,
  Truck,
  UserCircle,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

const NAV_ITEMS_BY_ROLE = {
  farmer: [
    { to: "/farmer/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/farmer/book-transport", label: "Book Transport", icon: Truck },
    { to: "/farmer/bulk-transport", label: "Bulk Transport", icon: Users },
    { to: "/farmer/book-slot", label: "Book Delivery Slot", icon: CalendarClock },
    { to: "/farmer/vehicles", label: "Available Vehicles", icon: Truck },
    { to: "/farmer/live-queue", label: "Live Mandi Queue", icon: ListOrdered },
    { to: "/farmer/bookings", label: "My Bookings", icon: ClipboardList },
    { to: "/farmer/track", label: "Track Vehicle", icon: MapPin },
    { to: "/farmer/notifications", label: "Notifications", icon: Bell },
    { to: "/farmer/assistant", label: "AI & Smart ETA", icon: Sparkles },
    { to: "/farmer/profile", label: "Profile", icon: UserCircle },
  ],
  transporter: [
    { to: "/transporter/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/transporter/requests", label: "Booking Requests", icon: ClipboardList },
    { to: "/transporter/vehicles", label: "My Vehicles", icon: Truck },
    { to: "/transporter/drivers", label: "Drivers", icon: Users },
    { to: "/transporter/trips", label: "Trip History", icon: MapPin },
    { to: "/transporter/assistant", label: "AI Fleet Insights", icon: Sparkles },
  ],
  driver: [
    { to: "/driver/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/driver/trips", label: "Assigned Trips", icon: MapPin },
    { to: "/driver/assistant", label: "AI Trip Assistant", icon: Sparkles },
  ],
  admin: [
    { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/admin/assistant", label: "AI Ops Assistant", icon: Sparkles },
    { to: "/admin/mandis", label: "Manage Mandis", icon: Building2 },
    { to: "/admin/slots", label: "Manage Slots", icon: CalendarClock },
    { to: "/admin/queue", label: "Queue Management", icon: ListOrdered },
    { to: "/admin/bookings", label: "Manage Bookings", icon: ClipboardList },
    { to: "/admin/vehicles", label: "Manage Vehicles", icon: Truck },
    { to: "/admin/farmers", label: "Manage Farmers", icon: Users },
    { to: "/admin/transporters", label: "Manage Transporters", icon: Users },
    { to: "/admin/drivers", label: "Manage Drivers", icon: Users },
  ],
};

export function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const items = NAV_ITEMS_BY_ROLE[user?.role] || [];

  return (
    <>
      {open ? (
        <div
          className="kr-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      ) : null}

      <aside className={`kr-sidebar ${open ? "open" : ""}`} aria-label="Dashboard sidebar">
        <div className="kr-sidebar-brand" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
            <span className="kr-brand-mark" style={{ background: "var(--color-primary)" }}>
              <Sprout size={18} />
            </span>
            <span>KisanRoute AI</span>
          </div>
          {open ? (
            <button
              type="button"
              className="kr-btn kr-btn--ghost kr-btn--sm"
              onClick={onClose}
              style={{ color: "var(--color-white)" }}
              aria-label="Close sidebar"
            >
              <X size={18} />
            </button>
          ) : null}
        </div>

        <nav className="kr-sidebar-nav">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className="kr-sidebar-link"
                onClick={onClose}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={logout}
          className="kr-sidebar-link"
          style={{
            background: "transparent",
            border: "1px solid rgba(255,255,255,0.16)",
            cursor: "pointer",
            marginTop: "1rem",
            width: "100%",
          }}
        >
          <LogOut size={18} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </aside>
    </>
  );
}

export default Sidebar;
