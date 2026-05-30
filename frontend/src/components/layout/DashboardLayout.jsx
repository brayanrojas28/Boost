import { useEffect, useState } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import DashboardNavbar from "./DashboardNavbar";

export default function DashboardLayout() {
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const rawUser = localStorage.getItem("user");
    let storedUser = null;
    try {
      const validRawUser = rawUser && rawUser !== "undefined" ? rawUser : null;
      storedUser = validRawUser ? JSON.parse(validRawUser) : null;
    } catch (e) {
      console.error("Error parsing user context in layout:", e);
    }

    if (!storedUser) {
      localStorage.removeItem("user");
      navigate("/login");
    } else {
      setLoading(false);
    }
  }, [navigate]);

  if (loading) {
    return (
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        background: "#f8fafc",
        fontFamily: "sans-serif",
        color: "#030347",
        fontWeight: "600"
      }}>
        Cargando tu espacio...
      </div>
    );
  }

  return (
    <div className="dashboard-app-layout" style={{ minHeight: "100vh", background: "#f8fafc", display: "flex", flexDirection: "column" }}>
      <DashboardNavbar />
      <div className="dashboard-main-viewport" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <Outlet />
      </div>
    </div>
  );
}
