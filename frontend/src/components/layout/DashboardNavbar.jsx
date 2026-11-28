import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { homeForRole } from "../../context/AuthContext";
import { useConfirm } from "../feedback/FeedbackProvider";
import { uploadUrl } from "../../services/api";
import "./DashboardNavbar.css";

const LINKS = {
  client: [
    { to: "/client/dashboard", label: "Inicio" },
    { to: "/professionals", label: "Profesionales" },
    { to: "/citas", label: "Mis citas" },
    { to: "/actividades", label: "Actividades" },
    { to: "/recursos", label: "Recursos" },
    { to: "/client/biblioteca", label: "Mi biblioteca" },
  ],
  professional: [
    { to: "/professional/dashboard", label: "Inicio" },
    { to: "/citas", label: "Mis citas" },
    { to: "/professional/disponibilidad", label: "Disponibilidad" },
    { to: "/actividades", label: "Actividades" },
    { to: "/professional/recursos", label: "Mis recursos" },
    { to: "/professional/historial", label: "Historial" },
    { to: "/mensajes", label: "Mensajes" },
  ],
  admin: [
    { to: "/admin/profesionales", label: "Profesionales" },
    { to: "/mensajes", label: "Mensajes" },
  ],
};

const ROLE_LABEL = { client: "Cliente", professional: "Profesional", admin: "Administrador" };

export default function DashboardNavbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const confirm = useConfirm();

  useEffect(() => setOpen(false), [location]);

  if (!user) return null;

  const links = LINKS[user.role] || [];
  const profilePath = user.role === "client" ? "/client/profile" : user.role === "professional" ? "/professional/profile" : null;
  const editPath = user.role === "client" ? "/register/client?edit=true" : "/register/professional?edit=true";

  const handleLogout = async () => {
    const ok = await confirm({
      title: "Cerrar sesión",
      message: "¿Seguro que quieres cerrar sesión?",
      confirmText: "Cerrar sesión",
    });
    if (ok) {
      logout();
      navigate("/login", { replace: true });
    }
  };

  return (
    <header className="dashboard-navbar-shared">
      <div className="db-nav-container">
        <NavLink to={homeForRole(user.role)} className="db-nav-brand" aria-label="Ir al inicio">
          <span className="brand-text">BOOST</span>
        </NavLink>

        <nav className="db-nav-links" aria-label="Navegación principal">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `db-nav-link ${isActive ? "active" : ""}`}>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="db-nav-user-wrapper">
          <button
            type="button"
            className="db-nav-user"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="db-user-details">
              <span className="db-user-name">{user.fullName}</span>
              <span className="db-user-role">{ROLE_LABEL[user.role]}</span>
            </span>
            <span className="db-user-avatar">
              {user.profileImage ? (
                <img src={uploadUrl(user.profileImage)} alt="" />
              ) : (
                <span className="db-avatar-placeholder">{user.fullName?.charAt(0).toUpperCase() || "U"}</span>
              )}
            </span>
            <span className={`db-dropdown-arrow ${open ? "open" : ""}`} aria-hidden="true">
              ▼
            </span>
          </button>

          {open && (
            <div className="db-profile-dropdown" role="menu">
              {profilePath && (
                <>
                  <button type="button" role="menuitem" className="db-dropdown-item" onClick={() => navigate(profilePath)}>
                    Ver perfil
                  </button>
                  <button type="button" role="menuitem" className="db-dropdown-item" onClick={() => navigate(editPath)}>
                    Editar perfil
                  </button>
                  <div className="db-dropdown-divider" />
                </>
              )}
              <button type="button" role="menuitem" className="db-dropdown-item db-dropdown-logout" onClick={handleLogout}>
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
