import { useState } from "react";
import { Outlet } from "react-router-dom";
import DashboardNavbar from "./DashboardNavbar";
import Sidebar from "./Sidebar";

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="kr-dashboard-shell">
      <a href="#main-content" className="kr-skip-link">
        Skip to main content
      </a>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="kr-dashboard-main">
        <DashboardNavbar onMenuClick={() => setSidebarOpen(true)} />
        <main id="main-content" className="kr-dashboard-content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
