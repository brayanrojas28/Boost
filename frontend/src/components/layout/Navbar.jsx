import { Link, NavLink } from "react-router-dom";
import logo from "../../assets/images/logoBoost.png";
import useAuth from "../../hooks/useAuth";
import { homeForRole } from "../../context/AuthContext";
import "./Navbar.css";

export const PUBLIC_LINKS = [
  { to: "/", label: "Inicio", end: true },
  { to: "/servicios", label: "Servicios" },
  { to: "/especialidades", label: "Especialidades" },
  { to: "/professionals", label: "Profesionales" },
  { to: "/recursos", label: "Recursos" },
  { to: "/contacto", label: "Contacto" },
];

// Navigation bar of the public pages.
export default function Navbar() {
  const { user } = useAuth();

  return (
    <header className="navbar">
      <Link to="/" aria-label="BOOST, ir al inicio">
        <img src={logo} alt="BOOST" className="logo-img" />
      </Link>

      <nav aria-label="Navegación principal">
        <ul className="nav-links">
          {PUBLIC_LINKS.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.end} className={({ isActive }) => (isActive ? "active" : "")}>
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="navbar-buttons">
        {user ? (
          <Link to={homeForRole(user.role)} className="nav-btn">
            Ir a mi panel
          </Link>
        ) : (
          <>
            <Link to="/login" className="nav-btn">
              Iniciar sesión
            </Link>
            <Link to="/register" className="nav-btn">
              Crear cuenta
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
