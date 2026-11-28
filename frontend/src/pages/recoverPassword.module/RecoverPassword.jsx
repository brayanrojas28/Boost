import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../../services/auth.service";

export default function Recover() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });
    setSending(true);
    try {
      const res = await forgotPassword(email.trim());
      setStatus({
        type: "success",
        text: res?.message || "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.",
      });
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="centered-page">
      <div className="ui-card centered-card">
        <h1>Recuperar contraseña</h1>
        <p>Escribe el correo con el que te registraste y te enviaremos un enlace para crear una nueva contraseña.</p>
        {status.text && (
          <div className={`ui-alert ui-alert-${status.type === "success" ? "success" : "error"}`} role={status.type === "error" ? "alert" : "status"}>
            {status.text}
          </div>
        )}
        <form className="ui-form" onSubmit={handleSubmit}>
          <div className="ui-field">
            <label htmlFor="rec-email">Correo electrónico</label>
            <input id="rec-email" type="email" className="ui-input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </div>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={sending}>
            {sending ? "Enviando..." : "Enviar enlace"}
          </button>
          <Link to="/login">Volver a iniciar sesión</Link>
        </form>
      </div>
    </main>
  );
}
