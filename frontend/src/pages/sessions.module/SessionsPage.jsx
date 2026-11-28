import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { useConfirm, useToast } from "../../components/feedback/FeedbackProvider";
import Modal from "../../components/ui/Modal";
import Avatar from "../../components/ui/Avatar";
import { SessionStatusBadge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import SlotPicker from "../../components/scheduling/SlotPicker";
import { cancelSession, completeSession, listMySessions, rescheduleSession } from "../../services/scheduling.service";
import { CANCELLED_BY, formatDate, formatTime, professionLabel } from "../../utils/format";

const TABS = [
  { id: "upcoming", label: "Próximas" },
  { id: "past", label: "Realizadas" },
  { id: "cancelled", label: "Canceladas" },
];

function RescheduleModal({ session, onClose, onDone }) {
  const toast = useToast();
  const [slot, setSlot] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    try {
      const res = await rescheduleSession(session.id, slot.id);
      toast.success(res.message || "La cita fue reprogramada.");
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Reprogramar cita" onClose={onClose}>
      <p className="ui-muted">
        Cita actual: {formatDate(session.date)}, {formatTime(session.startTime)}. Elige un nuevo horario con{" "}
        {session.professional.fullName}.
      </p>
      <SlotPicker professionalId={session.professional.id} selectedId={slot?.id} onSelect={setSlot} />
      <div className="ui-actions" style={{ marginTop: "1rem" }}>
        <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="ui-btn ui-btn-primary" disabled={!slot || saving} onClick={submit}>
          {saving ? "Guardando..." : "Confirmar nuevo horario"}
        </button>
      </div>
    </Modal>
  );
}

export default function SessionsPage() {
  const { user } = useAuth();
  const isPro = user.role === "professional";
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState("upcoming");
  const [rescheduling, setRescheduling] = useState(null);
  const sessions = useApi(() => listMySessions(), [], { initialData: [] });

  const groups = useMemo(() => {
    const list = sessions.data || [];
    return {
      upcoming: list.filter((s) => s.status === "booked").sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)),
      past: list.filter((s) => s.status === "completed").sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`)),
      cancelled: list.filter((s) => s.status === "cancelled").sort((a, b) => `${b.date}${b.startTime}`.localeCompare(`${a.date}${a.startTime}`)),
    };
  }, [sessions.data]);

  const act = async (fn, session, successFallback) => {
    try {
      const res = await fn(session.id);
      toast.success(res?.message || successFallback);
      sessions.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onCancel = async (session) => {
    const other = isPro ? session.client.fullName : session.professional.fullName;
    const ok = await confirm({
      title: "Cancelar cita",
      message: `¿Seguro que quieres cancelar la cita del ${formatDate(session.date)} a las ${formatTime(session.startTime)} con ${other}? El horario volverá a quedar libre.`,
      confirmText: "Sí, cancelar cita",
      cancelText: "Mantener cita",
      danger: true,
    });
    if (ok) act(cancelSession, session, "La cita fue cancelada.");
  };

  const onComplete = async (session) => {
    const ok = await confirm({
      title: "Marcar como realizada",
      message: `¿Confirmas que la sesión con ${session.client.fullName} ya se realizó?`,
      confirmText: "Sí, marcar realizada",
    });
    if (ok) act(completeSession, session, "La cita se marcó como realizada.");
  };

  const current = groups[tab];

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Mis citas</h1>
          <p>{isPro ? "Las sesiones que tus clientes reservaron contigo." : "Tus sesiones con profesionales de BOOST."}</p>
        </div>
        {!isPro && (
          <Link to="/professionals" className="ui-btn ui-btn-primary">
            Agendar una cita
          </Link>
        )}
        {isPro && (
          <Link to="/professional/disponibilidad" className="ui-btn ui-btn-primary">
            Gestionar disponibilidad
          </Link>
        )}
      </div>

      <div className="ui-tabs" role="tablist" aria-label="Estado de las citas">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="panel-citas"
            className="ui-tab"
            onClick={() => setTab(t.id)}
          >
            {t.label} ({groups[t.id].length})
          </button>
        ))}
      </div>

      <div id="panel-citas" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {sessions.loading ? (
          <LoadingState text="Cargando tus citas..." />
        ) : sessions.error ? (
          <ErrorState message={sessions.error} onRetry={sessions.reload} />
        ) : current.length === 0 ? (
          <EmptyState title="No hay citas en esta sección">
            {tab === "upcoming" && !isPro ? "Cuando agendes una sesión aparecerá aquí." : "Todavía no hay nada que mostrar."}
          </EmptyState>
        ) : (
          <ul className="ui-list">
            {current.map((s) => {
              const other = isPro ? { name: s.client.fullName, image: null, sub: s.client.email } : { name: s.professional.fullName, image: s.professional.profileImage, sub: professionLabel(s.professional.profession) };
              return (
                <li key={s.id} className="ui-list-item">
                  <div className="person">
                    <Avatar name={other.name} image={other.image} />
                    <div className="person-info">
                      <strong>{other.name}</strong>
                      <span>{other.sub}</span>
                    </div>
                  </div>
                  <div>
                    <p className="meta-line" style={{ color: "#030347", fontWeight: 600 }}>
                      {formatDate(s.date)} · {formatTime(s.startTime)} – {formatTime(s.endTime)}
                    </p>
                    {s.service && <p className="meta-line">Servicio: {s.service}</p>}
                    {s.status === "cancelled" && s.cancelledBy && <p className="meta-line">Cancelada por {CANCELLED_BY[s.cancelledBy] || s.cancelledBy}.</p>}
                  </div>
                  <div className="row-actions">
                    <SessionStatusBadge status={s.status} />
                    {s.canModify && (
                      <>
                        <button type="button" className="ui-btn ui-btn-secondary ui-btn-sm" onClick={() => setRescheduling(s)}>
                          Reprogramar
                        </button>
                        <button type="button" className="ui-btn ui-btn-danger ui-btn-sm" onClick={() => onCancel(s)}>
                          Cancelar
                        </button>
                      </>
                    )}
                    {isPro && s.canComplete && (
                      <button type="button" className="ui-btn ui-btn-primary ui-btn-sm" onClick={() => onComplete(s)}>
                        Marcar realizada
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {rescheduling && (
        <RescheduleModal
          session={rescheduling}
          onClose={() => setRescheduling(null)}
          onDone={() => {
            setRescheduling(null);
            sessions.reload();
          }}
        />
      )}
    </div>
  );
}
