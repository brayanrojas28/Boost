import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword } from "../../services/auth.service";
import { useToast } from "../../components/feedback/FeedbackProvider";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  if (!token) {
    return (
      <main className="centered-page">
        <div className="ui-card centered-card">
          <h1>Enlace no válido</h1>
          <p>El enlace para restablecer la contraseña no es válido o está incompleto.</p>
          <Link to="/recover" className="ui-btn ui-btn-primary">
            Solicitar un nuevo enlace
          </Link>
        </div>
      </main>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setSaving(true);
    try {
      const res = await resetPassword(token, password);
      toast.success(res?.message || "Tu contraseña fue actualizada. Ya puedes iniciar sesión.");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="centered-page">
      <div className="ui-card centered-card">
        <h1>Nueva contraseña</h1>
        <p>Elige una contraseña de al menos 8 caracteres, con letras y números.</p>
        {error && (
          <div className="ui-alert ui-alert-error" role="alert">
            {error}
          </div>
        )}
        <form className="ui-form" onSubmit={handleSubmit}>
          <div className="ui-field">
            <label htmlFor="rp-pass">Nueva contraseña</label>
            <input id="rp-pass" type="password" className="ui-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
          </div>
          <div className="ui-field">
            <label htmlFor="rp-confirm">Confirmar contraseña</label>
            <input id="rp-confirm" type="password" className="ui-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
          </div>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={saving}>
            {saving ? "Guardando..." : "Cambiar contraseña"}
          </button>
        </form>
      </div>
    </main>
  );
}
