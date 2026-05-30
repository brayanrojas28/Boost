import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dashboardBg from "../../assets/images/imagenFront2.jpg";
import "./ClientDashboard.css";

export default function ClientDashboard() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const rawUser = localStorage.getItem("user");
    let storedUser = null;

    try {
      const validRawUser = rawUser && rawUser !== "undefined" ? rawUser : null;
      if (!validRawUser && rawUser) {
        localStorage.removeItem("user");
      }
      storedUser = validRawUser ? JSON.parse(validRawUser) : null;
    } catch (parseError) {
      console.error("Error parsing user in dashboard:", parseError);
      localStorage.removeItem("user");
    }

    if (storedUser) {
      setUser(storedUser);
    } else {
      navigate("/login");
    }
  }, [navigate]);

  if (!user) {
    return <div className="client-dashboard loading">Cargando tu espacio...</div>;
  }

  return (
    <div className="client-dashboard hero-dashboard" style={{ backgroundImage: `url(${dashboardBg})` }}>
      <div className="dashboard-hero-overlay"></div>
      <div className="dashboard-hero-content">
        <h1>Bienvenido, {user.fullName}</h1>
        <p>
          BOOST es tu plataforma integrada de bienestar y desarrollo. Te conectamos con profesionales certificados para ayudarte a alcanzar tus metas personales y profesionales de manera sutil, moderna y eficiente.
        </p>
        <button onClick={() => navigate("/professionals")} className="btn-dashboard-action">
          Buscar Profesionales
        </button>
      </div>
    </div>
  );
}
