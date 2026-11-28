import { useState } from "react";
import useApi from "../../hooks/useApi";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { listActivityLog } from "../../services/scheduling.service";
import { formatDateTime, formatDate, formatTime, CANCELLED_BY } from "../../utils/format";

const ACTIONS = {
  booked: "Cita agendada",
  rescheduled: "Cita reprogramada",
  cancelled: "Cita cancelada",
  completed: "Cita realizada",
  credential_submitted: "Credencial enviada a revisión",
  credential_verified: "Credencial verificada",
  credential_rejected: "Credencial rechazada",
};

const when = (info) => (info?.date ? `${formatDate(info.date, { day: "numeric", month: "long" })} a las ${formatTime(info.startTime)}` : "");
// " del 3 de diciembre a las 10:00" or "" when the entry has no date.
const onDate = (info) => (info?.date ? ` del ${when(info)}` : "");

function describe(entry) {
  const d = entry.detail || {};
  const actor = entry.actor?.fullName || "Alguien";
  switch (entry.action) {
    case "booked":
      return `${d.clientName || actor} reservó una sesión${d.service ? ` (${d.service})` : ""}${d.date ? ` para el ${when(d)}` : ""}.`;
    case "rescheduled":
      return `${actor} movió la cita${onDate(d.from)}${d.to?.date ? ` al ${when(d.to)}` : ""}.`;
    case "cancelled":
      return `La cita${onDate(d)} fue cancelada por ${CANCELLED_BY[d.cancelledBy] || actor}.`;
    case "completed":
      return `La sesión${onDate(d)}${d.service ? ` (${d.service})` : ""} se marcó como realizada.`;
    case "credential_submitted":
      return `Se envió la credencial ${d.professionalLicense || ""} para revisión.`;
    case "credential_verified":
      return "El equipo de BOOST verificó la credencial.";
    case "credential_rejected":
      return `El equipo de BOOST rechazó la credencial${d.reason ? `: ${d.reason}` : "."}`;
    default:
      return actor;
  }
}

const PAGE = 30;

export default function ActivityLogPage() {
  const [action, setAction] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const log = useApi(() => listActivityLog({ action, limit }), [action, limit], { initialData: [] });
  const entries = log.data || [];

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Historial de actividad</h1>
          <p>Quién reservó, movió o canceló sesiones contigo, y cuándo.</p>
        </div>
      </div>

      <div className="page-toolbar">
        <div className="ui-field">
          <label htmlFor="log-action">Filtrar por acción</label>
          <select
            id="log-action"
            className="ui-input"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setLimit(PAGE);
            }}
          >
            <option value="">Todas</option>
            {Object.entries(ACTIONS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {log.loading && entries.length === 0 ? (
        <LoadingState />
      ) : log.error ? (
        <ErrorState message={log.error} onRetry={log.reload} />
      ) : entries.length === 0 ? (
        <EmptyState title="Todavía no hay movimientos">Aquí verás las reservas y cambios de tus citas.</EmptyState>
      ) : (
        <div className="ui-card">
          <ol className="log-list">
            {entries.map((e) => (
              <li key={e.id}>
                <time dateTime={String(e.createdAt).replace(" ", "T")}>{formatDateTime(e.createdAt)}</time>
                <p>
                  <strong>{ACTIONS[e.action] || e.action}.</strong> {describe(e)}
                </p>
              </li>
            ))}
          </ol>
          {entries.length >= limit && (
            <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setLimit((l) => l + PAGE)}>
              Ver más
            </button>
          )}
        </div>
      )}
    </div>
  );
}
