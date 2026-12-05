import { Link, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ROLE_HOME_PATHS } from "../utils/constants";

export function RoleRoute({ allowedRoles }) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    const home = user ? ROLE_HOME_PATHS[user.role] || "/" : "/";
    return (
      <div className="container section" style={{ maxWidth: "560px", textAlign: "center" }}>
        <span className="kr-badge kr-badge--danger" style={{ marginBottom: "0.75rem" }}>
          403 Forbidden
        </span>
        <h1>Access Restricted</h1>
        <p>
          Your account role does not have permission to open this workspace.
        </p>
        <Link to={home} className="kr-btn kr-btn--primary">
          Return to My Dashboard
        </Link>
      </div>
    );
  }

  return <Outlet />;
}

export default RoleRoute;
