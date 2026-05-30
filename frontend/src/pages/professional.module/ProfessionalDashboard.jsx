import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import dashboardBg from "../../assets/images/......jpg";
import "./ProfessionalDashboard.css";

export default function ProfessionalDashboard() {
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
    return <div className="professional-dashboard loading">Cargando tu espacio...</div>;
  }

  return (
    <div className="professional-dashboard hero-dashboard" style={{ backgroundImage: `url(${dashboardBg})` }}>
      <div className="dashboard-hero-overlay"></div>
      <div className="dashboard-hero-content">
        <h1>Bienvenido, {user.fullName}</h1>
        <p>
          BOOST es tu espacio de desarrollo profesional. Conectamos tu talento y especialidades con personas que buscan alcanzar sus metas, ofreciéndote herramientas modernas y sutiles para gestionar tus sesiones y expandir tu impacto de forma profesional.
        </p>
        <button onClick={() => navigate("/professionals")} className="btn-dashboard-action">
          Buscar Profesionales
        </button>
      </div>
    </div>
  );
}
