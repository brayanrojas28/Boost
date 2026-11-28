import { Navigate, Outlet, useLocation } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { homeForRole } from "../../context/AuthContext";

/**
 * Protects a group of routes.
 * - Not authenticated -> /login (remembers the requested page).
 * - Authenticated with a role that is not allowed -> the dashboard of their role.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homeForRole(user.role)} replace />;
  }
  return children || <Outlet />;
}
