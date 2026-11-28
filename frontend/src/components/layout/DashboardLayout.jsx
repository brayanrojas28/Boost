import { Outlet } from "react-router-dom";
import DashboardNavbar from "./DashboardNavbar";

// Shell for authenticated pages. Access control lives in <ProtectedRoute>.
export default function DashboardLayout() {
  return (
    <div className="dashboard-app-layout">
      <a href="#contenido" className="ui-skip-link">
        Saltar al contenido
      </a>
      <DashboardNavbar />
      <main id="contenido" className="dashboard-main-viewport">
        <Outlet />
      </main>
    </div>
  );
}
