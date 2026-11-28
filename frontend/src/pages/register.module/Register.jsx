import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { registerAccount } from "../../services/auth.service";
import "./Register.css";

const ROLES = {
  client: {
    icon: "👤",
    title: "Soy cliente",
    description: "Busco acompañamiento profesional en bienestar, finanzas, educación o desarrollo laboral.",
    features: ["Busca profesionales verificados", "Agenda, reprograma y cancela citas", "Recibe actividades de seguimiento"],
  },
  professional: {
    icon: "💼",
    title: "Soy profesional",
    description: "Ofrezco servicios de psicología, tutoría, asesoría y más.",
    features: ["Perfil público con tus credenciales", "Publica tu disponibilidad", "Comparte recursos digitales"],
  },
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateAccount = (form) => {
  if (!/^[A-Za-z0-9-]{5,20}$/.test(form.userName.trim())) {
    return "El número de documento debe tener entre 5 y 20 caracteres (números, letras o guiones).";
  }
  if (form.fullName.trim().length < 3) return "El nombre completo debe tener al menos 3 caracteres.";
  if (!EMAIL_RE.test(form.email.trim())) return "El correo electrónico no es válido.";
  if (form.password.length < 8) return "La contraseña debe tener al menos 8 caracteres.";
  if (form.password !== form.confirmPassword) return "Las contraseñas no coinciden.";
  return "";
};

// Registration step 1: role and account. Step 2 (profile) is /register/client or /register/professional.
export default function Register() {
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(null);
  const [form, setForm] = useState({ userName: "", fullName: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateAccount(form);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await registerAccount({
        userName: form.userName.trim(),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: selectedRole,
      });
      startSession(data);
      navigate(selectedRole === "professional" ? "/register/professional" : "/register/client", { replace: true });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const background = (
    <div className="register-background">
      <div className="register-background-image"></div>
      <div className="register-background-overlay"></div>
    </div>
  );

  if (!selectedRole) {
    return (
      <div className="register-container">
        {background}
        <Link className="register-btn-back" to="/">
          ← Volver al inicio
        </Link>
        <main className="register-wrapper">
          <div className="role-selector">
            <div className="selector-header">
              <h1>¿Quién eres?</h1>
              <p>Selecciona tu rol para continuar</p>
            </div>
            <div className="role-options">
              {Object.entries(ROLES).map(([role, info]) => (
                <button
                  key={role}
                  type="button"
                  className={`role-card ${role === "client" ? "client-card" : "professional-card"}`}
                  onClick={() => setSelectedRole(role)}
                >
                  <div className="role-icon" aria-hidden="true">
                    {info.icon}
                  </div>
                  <h2>{info.title}</h2>
                  <p>{info.description}</p>
                  <ul className="role-features">
                    {info.features.map((feature) => (
                      <li key={feature}>✓ {feature}</li>
                    ))}
                  </ul>
                </button>
              ))}
            </div>
            <p className="register-footer">
              ¿Ya tienes cuenta? <Link to="/login" className="login-link">Inicia sesión aquí</Link>
            </p>
          </div>
        </main>
      </div>
    );
  }

  const isProfessional = selectedRole === "professional";

  return (
    <div className="register-container">
      {background}
      <button type="button" className="register-btn-back" onClick={() => setSelectedRole(null)}>
        ← Atrás
      </button>

      <main className="register-wrapper">
        <div className="register-card">
          <div className="register-header">
            <div className="register-icon" aria-hidden="true">
              {ROLES[selectedRole].icon}
            </div>
            <h1>{isProfessional ? "Registro de profesional" : "Registro de cliente"}</h1>
            <p>Paso 1 de 2 · Datos de la cuenta</p>
          </div>

          {error && (
            <div className="error-alert" role="alert">
              <span className="error-icon" aria-hidden="true">
                ⚠️
              </span>
              <p>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="register-form" noValidate>
            {[
              { name: "userName", label: "Número de documento", icon: "📄", placeholder: "Ej: 1020304050", autoComplete: "username" },
              { name: "fullName", label: "Nombre completo", icon: "👤", placeholder: "Ej: Ana María Pérez", autoComplete: "name" },
              { name: "email", label: "Correo electrónico", icon: "📧", placeholder: "Ej: ana@correo.com", type: "email", autoComplete: "email" },
            ].map((field) => (
              <div className="form-group" key={field.name}>
                <label htmlFor={field.name}>{field.label}</label>
                <div className="input-wrapper">
                  <span className="input-icon" aria-hidden="true">
                    {field.icon}
                  </span>
                  <input
                    id={field.name}
                    name={field.name}
                    type={field.type || "text"}
                    placeholder={field.placeholder}
                    autoComplete={field.autoComplete}
                    value={form[field.name]}
                    onChange={handleChange}
                    required
                    disabled={loading}
                  />
                </div>
              </div>
            ))}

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
                  placeholder="Mínimo 8 caracteres"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={8}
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

            <div className="form-group">
              <label htmlFor="confirmPassword">Confirmar contraseña</label>
              <div className="input-wrapper">
                <span className="input-icon" aria-hidden="true">
                  🔒
                </span>
                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  name="confirmPassword"
                  placeholder="Repite tu contraseña"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true"></span>
                  Creando cuenta...
                </>
              ) : (
                "Continuar"
              )}
            </button>
          </form>

          <div className="register-footer">
            <p>¿Ya tienes cuenta?</p>
            <Link to="/login" className="login-link">
              Inicia sesión aquí
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
