import { useState } from "react";
import useAuth from "../../hooks/useAuth";
import { sendMessage } from "../../services/contact.service";
import "./Contacto.css";

const contactInfo = [
  { icon: "✉️", label: "Escríbenos", value: "Usa el formulario y el equipo de BOOST recibirá tu mensaje." },
  { icon: "📍", label: "Ubicación", value: "Medellín, Colombia" },
  { icon: "🌐", label: "Atención", value: "En línea, a través de la plataforma" },
];

const benefits = [
  { icon: "💬", title: "Mensaje directo", description: "Tu consulta llega directamente al equipo de BOOST." },
  { icon: "🎯", title: "Atención personalizada", description: "Cada caso se revisa de forma individual." },
  { icon: "🔒", title: "Tus datos, protegidos", description: "Solo usamos tu información para responderte." },
  { icon: "✅", title: "Profesionales verificados", description: "Los profesionales con la insignia han pasado por una revisión de credenciales." },
];

export default function Contacto() {
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.fullName || "", email: user?.email || "", subject: "", message: "" });
  const [status, setStatus] = useState({ type: "", text: "" });
  const [sending, setSending] = useState(false);

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });
    setSending(true);
    try {
      const res = await sendMessage(form);
      setStatus({ type: "success", text: res.message });
      setForm((f) => ({ ...f, subject: "", message: "" }));
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="contacto-page">
      <section className="contacto-hero">
        <h1>Contáctanos</h1>
        <p className="hero-subtitle">¿Tienes dudas sobre BOOST? Escríbenos.</p>
        <p className="hero-description">Cuéntanos qué necesitas y el equipo revisará tu mensaje para responderte al correo que nos indiques.</p>
      </section>

      <section className="contacto-section">
        <div className="section-inner">
          <div className="contacto-grid">
            <div className="contacto-info-card">
              <div className="card-header">
                <h2>Información de contacto</h2>
                <p>Así puedes comunicarte con nosotros</p>
              </div>
              <div className="contacto-items">
                {contactInfo.map((item) => (
                  <div key={item.label} className="contacto-item">
                    <span className="contacto-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    <div className="contacto-details">
                      <h3>{item.label}</h3>
                      <p>{item.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="contacto-form-card">
              <div className="card-header">
                <h2>Envíanos un mensaje</h2>
                <p>Completa el formulario y te responderemos pronto</p>
              </div>

              {status.text && (
                <div className={`ui-alert ui-alert-${status.type === "success" ? "success" : "error"}`} role={status.type === "error" ? "alert" : "status"}>
                  {status.text}
                </div>
              )}

              <form className="contacto-form" onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="c-name" className="ui-sr-only">Tu nombre completo</label>
                  <input id="c-name" name="name" type="text" placeholder="Tu nombre completo" className="form-input" value={form.name} onChange={change} minLength={2} maxLength={120} required />
                </div>
                <div className="form-group">
                  <label htmlFor="c-email" className="ui-sr-only">Tu correo electrónico</label>
                  <input id="c-email" name="email" type="email" placeholder="Tu correo electrónico" className="form-input" value={form.email} onChange={change} required />
                </div>
                <div className="form-group">
                  <label htmlFor="c-subject" className="ui-sr-only">Asunto</label>
                  <input id="c-subject" name="subject" type="text" placeholder="Asunto (opcional)" className="form-input" value={form.subject} onChange={change} maxLength={150} />
                </div>
                <div className="form-group">
                  <label htmlFor="c-msg" className="ui-sr-only">Mensaje</label>
                  <textarea id="c-msg" name="message" placeholder="Escribe tu mensaje aquí (mínimo 10 caracteres)" rows="5" className="form-textarea" value={form.message} onChange={change} minLength={10} maxLength={2000} required />
                </div>
                <button type="submit" className="btn-submit" disabled={sending}>
                  <span>{sending ? "Enviando..." : "Enviar mensaje"}</span>
                  <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="benefits-section">
        <div className="section-inner">
          <div className="section-header">
            <h2>¿Por qué escribirnos?</h2>
          </div>
          <div className="benefits-grid">
            {benefits.map((b) => (
              <div key={b.title} className="benefit-card">
                <h3>
                  <span aria-hidden="true">{b.icon}</span> {b.title}
                </h3>
                <p>{b.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
