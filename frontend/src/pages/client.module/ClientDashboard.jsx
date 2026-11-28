import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { listMySessions } from "../../services/scheduling.service";
import { listMyActivities } from "../../services/activities.service";
import { LoadingState, ErrorState, EmptyState } from "../../components/ui/States";
import { SessionStatusBadge } from "../../components/ui/Badge";
import { formatDate, formatShortDate, formatTime } from "../../utils/format";

export default function ClientDashboard() {
  const { user } = useAuth();
  const sessions = useApi(() => listMySessions("booked"), [], { initialData: [] });
  const activities = useApi(() => listMyActivities("pending"), [], { initialData: [] });

  const upcoming = [...(sessions.data || [])].sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  const pending = activities.data || [];

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Hola, {user.fullName}</h1>
          <p>Este es el resumen de tu actividad en BOOST.</p>
        </div>
        <Link to="/professionals" className="ui-btn ui-btn-primary">
          Buscar profesionales
        </Link>
      </div>

      {!user.dataCompleted && (
        <div className="ui-alert ui-alert-warning" role="status">
          Tu perfil está incompleto. <Link to="/register/client?edit=true">Complétalo</Link> para poder agendar citas con comodidad.
        </div>
      )}

      <div className="stat-grid">
        <div className="stat">
          <strong>{sessions.loading ? "–" : upcoming.length}</strong>
          <span>Citas próximas</span>
        </div>
        <div className="stat">
          <strong>{activities.loading ? "–" : pending.length}</strong>
          <span>Actividades pendientes</span>
        </div>
      </div>

      <div className="profile-columns">
        <section className="ui-card" aria-labelledby="prox-citas">
          <h2 id="prox-citas">Próximas citas</h2>
          {sessions.loading ? (
            <LoadingState />
          ) : sessions.error ? (
            <ErrorState message={sessions.error} onRetry={sessions.reload} />
          ) : upcoming.length === 0 ? (
            <EmptyState title="Aún no tienes citas" action={<Link to="/professionals" className="ui-btn ui-btn-secondary">Ver profesionales</Link>}>
              Elige un profesional y reserva tu primera sesión.
            </EmptyState>
          ) : (
            <ul className="ui-list">
              {upcoming.slice(0, 4).map((s) => (
                <li key={s.id} className="ui-list-item">
                  <div>
                    <h3>{s.professional.fullName}</h3>
                    <p className="meta-line">
                      {formatDate(s.date)} · {formatTime(s.startTime)}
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

        <section className="ui-card" aria-labelledby="prox-act">
          <h2 id="prox-act">Actividades pendientes</h2>
          {activities.loading ? (
            <LoadingState />
          ) : activities.error ? (
            <ErrorState message={activities.error} onRetry={activities.reload} />
          ) : pending.length === 0 ? (
            <EmptyState title="Sin actividades pendientes">Tu profesional puede asignarte actividades de seguimiento.</EmptyState>
          ) : (
            <ul className="ui-list">
              {pending.slice(0, 4).map((a) => (
                <li key={a.id} className="ui-list-item">
                  <div>
                    <h3>{a.title}</h3>
                    <p className="meta-line">
                      {a.professional?.fullName}
                      {a.dueDate ? ` · para el ${formatShortDate(a.dueDate)}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {pending.length > 0 && (
            <p style={{ marginBottom: 0 }}>
              <Link to="/actividades">Ver todas mis actividades</Link>
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
