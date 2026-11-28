import { useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { useConfirm, useToast } from "../../components/feedback/FeedbackProvider";
import { Badge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { createSlots, listDays, listSlots, removeSlot, setSlotStatus } from "../../services/scheduling.service";
import { formatDate, formatTime, localDateString } from "../../utils/format";

const DURATIONS = [30, 45, 60, 90];

export default function AvailabilityPage() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const verified = user.verificationStatus === "verified";
  const pid = user.id; // availability endpoints take the professional's user id

  const [form, setForm] = useState({ date: localDateString(1), startTime: "08:00", endTime: "12:00", slotMinutes: 60 });
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState("");

  const days = useApi(() => listDays(pid), [pid], { initialData: [], enabled: Boolean(pid) });
  const activeDate = date || (days.data || []).find((d) => d.date >= localDateString())?.date || "";
  const slots = useApi(() => listSlots(pid, activeDate), [pid, activeDate], { initialData: [], enabled: Boolean(pid && activeDate) });

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createSlots({ ...form, slotMinutes: Number(form.slotMinutes) });
      toast.success(res.message);
      setDate(form.date);
      days.reload();
      slots.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const refresh = () => {
    days.reload();
    slots.reload();
  };

  const toggle = async (slot) => {
    try {
      await setSlotStatus(slot.id, slot.status === "blocked" ? "available" : "blocked");
      toast.success(slot.status === "blocked" ? "Horario habilitado." : "Horario bloqueado.");
      refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (slot) => {
    const ok = await confirm({
      title: "Eliminar horario",
      message: `¿Eliminar el horario de las ${formatTime(slot.startTime)}? Si ya tiene historial de citas se bloqueará en lugar de borrarse.`,
      confirmText: "Eliminar",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await removeSlot(slot.id);
      toast.success(res.message);
      refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const slotLabel = { available: ["Libre", "success"], booked: ["Reservado", "info"], blocked: ["Bloqueado", "neutral"] };

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Mi disponibilidad</h1>
          <p>Publica los horarios en los que tus clientes pueden reservar sesiones contigo.</p>
        </div>
      </div>

      {!verified ? (
        <div className="ui-alert ui-alert-warning" role="status">
          Solo los profesionales con credencial verificada pueden publicar horarios. Revisa el estado de tu credencial en el{" "}
          <Link to="/professional/dashboard">inicio</Link>.
        </div>
      ) : (
        <section className="ui-card" aria-labelledby="nuevo-horario">
          <h2 id="nuevo-horario">Publicar horarios</h2>
          <form className="ui-form" onSubmit={submit}>
            <div className="ui-form-row">
              <div className="ui-field">
                <label htmlFor="av-date">Fecha</label>
                <input id="av-date" name="date" type="date" className="ui-input" min={localDateString()} value={form.date} onChange={change} required />
              </div>
              <div className="ui-field">
                <label htmlFor="av-start">Desde</label>
                <input id="av-start" name="startTime" type="time" className="ui-input" value={form.startTime} onChange={change} required />
              </div>
              <div className="ui-field">
                <label htmlFor="av-end">Hasta</label>
                <input id="av-end" name="endTime" type="time" className="ui-input" value={form.endTime} onChange={change} required />
              </div>
              <div className="ui-field">
                <label htmlFor="av-min">Duración de cada sesión</label>
                <select id="av-min" name="slotMinutes" className="ui-input" value={form.slotMinutes} onChange={change}>
                  {DURATIONS.map((m) => (
                    <option key={m} value={m}>
                      {m} minutos
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="ui-hint">El rango se divide automáticamente en sesiones de la duración elegida (máximo 16 por publicación).</p>
            <div className="ui-actions">
              <button type="submit" className="ui-btn ui-btn-primary" disabled={saving}>
                {saving ? "Publicando..." : "Publicar horarios"}
              </button>
            </div>
          </form>
        </section>
      )}

      <h2 className="section-title">Mis horarios</h2>
      {days.loading ? (
        <LoadingState />
      ) : days.error ? (
        <ErrorState message={days.error} onRetry={days.reload} />
      ) : (days.data || []).length === 0 ? (
        <EmptyState title="Aún no has publicado horarios" />
      ) : (
        <>
          <div className="day-picker" role="group" aria-label="Días con horarios">
            {days.data.map((d) => (
              <button key={d.date} type="button" className="day-chip" aria-pressed={d.date === activeDate} onClick={() => setDate(d.date)}>
                <small>{formatDate(d.date, { weekday: "short" })}</small>
                <strong>{formatDate(d.date, { day: "numeric", month: "short" })}</strong>
              </button>
            ))}
          </div>
          {slots.loading ? (
            <LoadingState />
          ) : slots.error ? (
            <ErrorState message={slots.error} onRetry={slots.reload} />
          ) : (
            <div className="slot-grid">
              {(slots.data || []).map((s) => (
                <div key={s.id} className="slot-card">
                  <span className="time">
                    {formatTime(s.startTime)} – {formatTime(s.endTime)}
                  </span>
                  <Badge tone={slotLabel[s.status]?.[1] || "neutral"}>{slotLabel[s.status]?.[0] || s.status}</Badge>
                  {s.booking && (
                    <span className="ui-hint">
                      {s.booking.clientName}
                      {s.booking.service ? ` · ${s.booking.service}` : ""}
                    </span>
                  )}
                  {s.status !== "booked" && (
                    <div className="row-actions">
                      <button type="button" className="ui-btn ui-btn-ghost ui-btn-sm" onClick={() => toggle(s)}>
                        {s.status === "blocked" ? "Habilitar" : "Bloquear"}
                      </button>
                      <button type="button" className="ui-btn ui-btn-danger ui-btn-sm" onClick={() => remove(s)}>
                        Eliminar
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
