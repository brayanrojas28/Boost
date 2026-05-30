import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "./DashboardNavbar.css";

export default function DashboardNavbar() {
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);

  useEffect(() => {
    const rawUser = localStorage.getItem("user");
    if (rawUser && rawUser !== "undefined") {
      try {
        setUser(JSON.parse(rawUser));
      } catch (e) {
        console.error("Error parsing user from localStorage:", e);
      }
    }
  }, [location]);

  // Cerrar dropdown al cambiar de ruta
  useEffect(() => {
    setDropdownOpen(false);
  }, [location]);

  const handleLogout = () => {
    if (window.confirm("¿Estás seguro de que quieres cerrar sesión?")) {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
      navigate("/login");
    }
  };

  if (!user) return null;

  const isClient = user.role === "client";
  const isProfessional = user.role === "professional";

  const isActive = (path) => {
    if (path === "/professionals") {
      return location.pathname === "/professionals" || location.pathname.startsWith("/professional/public/");
    }
    return location.pathname === path;
  };

  const handleProfileRedirect = () => {
    navigate(isClient ? "/client/profile" : "/professional/profile");
    setDropdownOpen(false);
  };

  const handleEditRedirect = () => {
    navigate(isClient ? "/register/client?edit=true" : "/register/professional?edit=true");
    setDropdownOpen(false);
  };

  return (
    <header className="dashboard-navbar-shared">
      <div className="db-nav-container">
        <div className="db-nav-brand" onClick={() => navigate(isClient ? "/client/dashboard" : "/professional/dashboard")}>
          <span className="brand-text">BOOST</span>
        </div>

        <nav className="db-nav-links">
          {isClient && (
            <>
              <button 
                className={`db-nav-link ${isActive("/client/dashboard") ? "active" : ""}`} 
                onClick={() => navigate("/client/dashboard")}
              >
                Inicio
              </button>
              <button 
                className={`db-nav-link ${isActive("/professionals") ? "active" : ""}`} 
                onClick={() => navigate("/professionals")}
              >
                Buscar Profesionales
              </button>
            </>
          )}

          {isProfessional && (
            <>
              <button 
                className={`db-nav-link ${isActive("/professional/dashboard") ? "active" : ""}`} 
                onClick={() => navigate("/professional/dashboard")}
              >
                Inicio
              </button>
              <button 
                className={`db-nav-link ${isActive("/professionals") ? "active" : ""}`} 
                onClick={() => navigate("/professionals")}
              >
                Explorar Profesionales
              </button>
            </>
          )}
        </nav>

        <div 
          className="db-nav-user-wrapper" 
          ref={dropdownRef}
          onMouseLeave={() => setDropdownOpen(false)}
        >
          <div 
            className="db-nav-user" 
            onClick={() => setDropdownOpen(!dropdownOpen)}
            title="Opciones de perfil"
          >
            <div className="db-user-details">
              <span className="db-user-name">{user.fullName}</span>
              <span className="db-user-role">{isClient ? "Cliente" : "Profesional"}</span>
            </div>
            
            <div className="db-user-avatar">
              {user.profileImage ? (
                <img src={`http://localhost:8080/uploads/${user.profileImage}`} alt="Avatar" />
              ) : (
                <div className="db-avatar-placeholder">
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                </div>
              )}
            </div>
            <span className={`db-dropdown-arrow ${dropdownOpen ? "open" : ""}`}>▼</span>
          </div>

          {dropdownOpen && (
            <div className="db-profile-dropdown">
              <button className="db-dropdown-item" onClick={handleProfileRedirect}>
                Ver Perfil
              </button>
              <button className="db-dropdown-item" onClick={handleEditRedirect}>
                Editar Perfil
              </button>
              <div className="db-dropdown-divider"></div>
              <button className="db-dropdown-item db-dropdown-logout" onClick={handleLogout}>
                Cerrar Sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
