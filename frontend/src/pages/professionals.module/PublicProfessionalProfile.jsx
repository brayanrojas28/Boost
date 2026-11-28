import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { useToast } from "../../components/feedback/FeedbackProvider";
import Avatar from "../../components/ui/Avatar";
import Modal from "../../components/ui/Modal";
import { VerificationBadge } from "../../components/ui/Badge";
import { LoadingState, ErrorState } from "../../components/ui/States";
import SlotPicker from "../../components/scheduling/SlotPicker";
import { getProfessional } from "../../services/professionals.service";
import { bookSession } from "../../services/scheduling.service";
import { sendMessage } from "../../services/contact.service";
import { formatDate, formatTime, professionLabel } from "../../utils/format";

function ContactModal({ professional, user, onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ name: user?.fullName || "", email: user?.email || "", subject: "", message: "" });
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const res = await sendMessage({ ...form, professional: professional.id });
      toast.success(res.message);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal title={`Escribir a ${professional.fullName}`} onClose={onClose}>
      <form className="ui-form" onSubmit={submit}>
        {error && (
          <div className="ui-alert ui-alert-error" role="alert">
            {error}
          </div>
        )}
        <div className="ui-form-row">
          <div className="ui-field">
            <label htmlFor="pc-name">Tu nombre</label>
            <input id="pc-name" name="name" className="ui-input" value={form.name} onChange={change} required />
          </div>
          <div className="ui-field">
            <label htmlFor="pc-email">Tu correo</label>
            <input id="pc-email" name="email" type="email" className="ui-input" value={form.email} onChange={change} required />
          </div>
        </div>
        <div className="ui-field">
          <label htmlFor="pc-subject">Asunto (opcional)</label>
          <input id="pc-subject" name="subject" className="ui-input" value={form.subject} onChange={change} maxLength={150} />
        </div>
        <div className="ui-field">
          <label htmlFor="pc-msg">Mensaje</label>
          <textarea id="pc-msg" name="message" className="ui-input" value={form.message} onChange={change} minLength={10} maxLength={2000} required />
        </div>
        <div className="ui-actions">
          <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={sending}>
            {sending ? "Enviando..." : "Enviar mensaje"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function PublicProfessionalProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const pro = useApi(() => getProfessional(id), [id]);
  const [slot, setSlot] = useState(null);
  const [service, setService] = useState("");
  const [booking, setBooking] = useState(false);
  const [contacting, setContacting] = useState(false);
  const [pickerKey, setPickerKey] = useState(0);

  if (pro.loading) return <div className="ui-page"><LoadingState text="Cargando perfil..." /></div>;
  if (pro.error) return <div className="ui-page"><ErrorState message={pro.error} onRetry={pro.reload} /></div>;
  const p = pro.data;
  if (!p) return null;

  const isClient = user?.role === "client";
  const isSelf = user?.id === p.id;
  const canBook = p.isVerified;

  const book = async () => {
    setBooking(true);
    try {
      const res = await bookSession({ idAvailability: slot.id, service: service.trim() || undefined });
      toast.success(res.message || "Cita agendada correctamente.");
      navigate("/citas");
    } catch (err) {
      toast.error(err.message);
      setSlot(null);
      setPickerKey((k) => k + 1); // refresh slots: it may have been taken
    } finally {
      setBooking(false);
    }
  };

  return (
    <div className="ui-page">
      <section className="ui-card profile-hero" aria-labelledby="pp-name">
        <Avatar name={p.fullName} image={p.profileImage} size="lg" />
        <div style={{ flex: 1, minWidth: 240 }}>
          <h1 id="pp-name" style={{ margin: 0, color: "#030347" }}>
            {p.fullName}
          </h1>
          <p className="meta-line" style={{ margin: "0.35rem 0" }}>
            <span>{professionLabel(p.profession)}</span>
            {p.city && <span>{p.city}</span>}
            {p.experience != null && <span>{p.experience} años de experiencia</span>}
          </p>
          <VerificationBadge status={p.verificationStatus} />
        </div>
        {!isSelf && (
          <button type="button" className="ui-btn ui-btn-secondary" onClick={() => setContacting(true)}>
            Enviar mensaje
          </button>
        )}
      </section>

      <div className="profile-columns" style={{ marginTop: "1.25rem" }}>
        <section className="ui-card" aria-labelledby="pp-about">
          <h2 id="pp-about">Sobre mí</h2>
          <p style={{ color: "#475569", lineHeight: 1.6 }}>{p.bio || "Este profesional aún no ha agregado una descripción."}</p>
          {p.languages?.length > 0 && (
            <>
              <h3 className="ui-label">Idiomas</h3>
              <div>{p.languages.map((l) => <span key={l} className="tag">{l}</span>)}</div>
            </>
          )}
          {p.softSkills?.length > 0 && (
            <>
              <h3 className="ui-label">Habilidades blandas</h3>
              <div>{p.softSkills.map((s) => <span key={s} className="tag">{s}</span>)}</div>
            </>
          )}
          <p style={{ marginBottom: 0 }}>
            <Link to={`/recursos?professional=${p.id}`}>Ver recursos de {p.fullName.split(" ")[0]}</Link>
          </p>
        </section>

        <section className="ui-card" aria-labelledby="pp-book">
          <h2 id="pp-book">Agendar una sesión</h2>
          {!canBook ? (
            <div className="ui-alert ui-alert-info" role="status">
              Este profesional todavía no ha sido verificado por BOOST, por eso aún no se pueden agendar citas con él.
            </div>
          ) : !user ? (
            <div className="ui-alert ui-alert-info">
              <Link to="/login" state={{ from: `/professional/public/${id}` }}>Inicia sesión</Link> o{" "}
              <Link to="/register">crea una cuenta</Link> como cliente para agendar.
            </div>
          ) : !isClient ? (
            <div className="ui-alert ui-alert-info" role="status">
              Solo las cuentas de cliente pueden agendar citas.
            </div>
          ) : (
            <>
              <SlotPicker key={pickerKey} professionalId={p.id} selectedId={slot?.id} onSelect={setSlot} />
              {slot && (
                <div className="ui-form" style={{ marginTop: "1rem" }}>
                  <div className="ui-alert ui-alert-info">
                    Seleccionaste el {formatDate(slot.date)} de {formatTime(slot.startTime)} a {formatTime(slot.endTime)}.
                  </div>
                  <div className="ui-field">
                    <label htmlFor="bk-service">¿Sobre qué quieres tratar? (opcional)</label>
                    <input id="bk-service" className="ui-input" value={service} onChange={(e) => setService(e.target.value)} maxLength={150} />
                  </div>
                  <div className="ui-actions">
                    <button type="button" className="ui-btn ui-btn-primary" onClick={book} disabled={booking}>
                      {booking ? "Agendando..." : "Confirmar cita"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {contacting && <ContactModal professional={p} user={user} onClose={() => setContacting(false)} />}
    </div>
  );
}
