import { Outlet } from "react-router-dom";
import Footer from "../common/Footer";
import Navbar from "../common/Navbar";

export function PublicLayout() {
  return (
    <div className="kr-app-shell">
      <a href="#main-content" className="kr-skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="kr-main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default PublicLayout;
