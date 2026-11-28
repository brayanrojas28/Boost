import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { listMySessions } from "../../services/scheduling.service";
import { listMyActivities } from "../../services/activities.service";
import { LoadingState, ErrorState, EmptyState } from "../../components/ui/States";
import { SessionStatusBadge, VerificationBadge } from "../../components/ui/Badge";
import { formatDate, formatTime } from "../../utils/format";

export default function ProfessionalDashboard() {
  const { user } = useAuth();
  const sessions = useApi(() => listMySessions("booked"), [], { initialData: [] });
  const activities = useApi(() => listMyActivities("pending"), [], { initialData: [] });

  const upcoming = [...(sessions.data || [])].sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  const status = user.verificationStatus;

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Hola, {user.fullName}</h1>
          <p className="row-actions">
            Estado de tu credencial: <VerificationBadge status={status} />
          </p>
        </div>
        <Link to="/professional/disponibilidad" className="ui-btn ui-btn-primary">
          Publicar horarios
        </Link>
      </div>

      {status === "pending" && (
        <div className="ui-alert ui-alert-warning" role="status">
          Tu credencial está en revisión. Mientras no sea verificada por el equipo de BOOST no podrás publicar horarios ni recursos, y los clientes no podrán agendar contigo.
        </div>
      )}
      {status === "rejected" && (
        <div className="ui-alert ui-alert-error" role="alert">
          Tu credencial fue rechazada{user.rejectionReason ? `: ${user.rejectionReason}` : "."} Puedes <Link to="/register/professional?edit=true">actualizar tu perfil</Link> para enviarla de nuevo.
        </div>
      )}
      {!user.dataCompleted && status !== "rejected" && (
        <div className="ui-alert ui-alert-info" role="status">
          Completa tu perfil profesional en <Link to="/register/professional?edit=true">Editar perfil</Link> para aparecer en el directorio.
        </div>
      )}

      <div className="stat-grid">
        <div className="stat">
          <strong>{sessions.loading ? "–" : upcoming.length}</strong>
          <span>Citas próximas</span>
        </div>
        <div className="stat">
          <strong>{activities.loading ? "–" : (activities.data || []).length}</strong>
          <span>Actividades pendientes de tus clientes</span>
        </div>
      </div>

      <section className="ui-card" aria-labelledby="pro-prox">
        <h2 id="pro-prox">Próximas citas</h2>
        {sessions.loading ? (
          <LoadingState />
        ) : sessions.error ? (
          <ErrorState message={sessions.error} onRetry={sessions.reload} />
        ) : upcoming.length === 0 ? (
          <EmptyState title="No tienes citas próximas">Publica horarios para que tus clientes puedan reservar.</EmptyState>
        ) : (
          <ul className="ui-list">
            {upcoming.slice(0, 5).map((s) => (
              <li key={s.id} className="ui-list-item">
                <div>
                  <h3>{s.client.fullName}</h3>
                  <p className="meta-line">
                    {formatDate(s.date)} · {formatTime(s.startTime)} – {formatTime(s.endTime)}
                    {s.service ? ` · ${s.service}` : ""}
                  </p>
                </div>
                <SessionStatusBadge status={s.status} />
              </li>
            ))}
          </ul>
        )}
        {upcoming.length > 0 && (
          <p style={{ marginBottom: 0 }}>
            <Link to="/citas">Ver todas mis citas</Link>
          </p>
        )}
      </section>
    </div>
  );
}
