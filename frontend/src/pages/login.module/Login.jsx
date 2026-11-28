import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { homeForRole } from "../../context/AuthContext";
import { login } from "../../services/auth.service";
import "./Login.css";

// Where to go after login: the requested page, the profile form if incomplete, or the dashboard.
export const nextPathFor = (user, from) => {
  if (!user.dataCompleted && user.role !== "admin") {
    return user.role === "professional" ? "/register/professional" : "/register/client";
  }
  return from || homeForRole(user.role);
};

export default function Login() {
  const { startSession, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ userName: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.userName.trim()) {
      setError("El número de documento es obligatorio.");
      return;
    }
    if (!formData.password) {
      setError("La contraseña es obligatoria.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await login({ userName: formData.userName.trim(), password: formData.password });
      startSession(data);
      navigate(nextPathFor(data.user, location.state?.from), { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-background">
        <div className="login-background-image"></div>
        <div className="login-background-overlay"></div>
      </div>

      <Link className="btn-home" to="/">
        ← Volver al inicio
      </Link>

      <main className="login-wrapper">
        <div className="login-card">
          <div className="login-header">
            <div className="login-icon" aria-hidden="true">
              👤
            </div>
            <h1>Bienvenido</h1>
            <p className="subtitle">Inicia sesión en BOOST</p>
          </div>

          {sessionExpired && !error && (
            <div className="error-alert" role="status">
              <p>Tu sesión expiró. Inicia sesión de nuevo.</p>
            </div>
          )}

          {error && (
            <div className="error-alert" role="alert">
              <span className="error-icon" aria-hidden="true">
                ⚠️
              </span>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <div className="form-group">
              <label htmlFor="userName">Número de documento</label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">
                  🪪
                </span>
                <input
                  id="userName"
                  type="text"
                  name="userName"
                  inputMode="text"
                  autoComplete="username"
                  placeholder="Ingresa tu número de documento"
                  value={formData.userName}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Contraseña</label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">
                  🔒
                </span>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Ingresa tu contraseña"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={loading}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div className="form-options">
              <Link to="/recover" className="forgot-password">
                ¿Olvidaste tu contraseña?
              </Link>
            </div>

            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true"></span>
                  Iniciando sesión...
                </>
              ) : (
                "Iniciar sesión"
              )}
            </button>
          </form>

          <div className="login-footer">
            <p>¿Aún no tienes cuenta?</p>
            <Link to="/register" className="register-link">
              Regístrate aquí
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
