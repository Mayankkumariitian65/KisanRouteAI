import { Suspense, lazy, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { X } from "lucide-react";
import DashboardNavbar from "./DashboardNavbar";
import Sidebar from "./Sidebar";

const FloatingAiAssistant = lazy(() => import("../ai/FloatingAiAssistant"));

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resetVersion, setResetVersion] = useState(0);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    const handleReset = (event) => {
      setResetVersion((v) => v + 1);
      if (event.detail?.message) {
        setBanner(event.detail);
      }
    };
    window.addEventListener("kisanroute:demo-reset", handleReset);
    return () => {
      window.removeEventListener("kisanroute:demo-reset", handleReset);
    };
  }, []);

  return (
    <div className="kr-dashboard-shell">
      <a href="#main-content" className="kr-skip-link">
        Skip to main content
      </a>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="kr-dashboard-main">
        <DashboardNavbar
          onMenuClick={() => setSidebarOpen(true)}
          onResetFeedback={setBanner}
        />
        <main id="main-content" className="kr-dashboard-content" tabIndex={-1}>
          {banner ? (
            <div
              className={`kr-alert ${
                banner.type === "error" ? "kr-alert--error" : "kr-alert--success"
              }`}
              role="status"
              style={{ justifyContent: "space-between", alignItems: "center" }}
            >
              <span>{banner.message}</span>
              <button
                type="button"
                className="kr-btn kr-btn--ghost kr-btn--sm"
                onClick={() => setBanner(null)}
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          ) : null}
          <Outlet key={resetVersion} />
        </main>
      </div>
      <Suspense fallback={null}>
        <FloatingAiAssistant />
      </Suspense>
    </div>
  );
}

export default DashboardLayout;
