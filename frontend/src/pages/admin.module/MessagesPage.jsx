import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { useToast } from "../../components/feedback/FeedbackProvider";
import { Badge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { listMessages, markMessageRead } from "../../services/contact.service";
import { formatDateTime } from "../../utils/format";

export default function MessagesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const messages = useApi(() => listMessages(), [], { initialData: [] });

  const markRead = async (m) => {
    try {
      await markMessageRead(m.id);
      messages.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Mensajes</h1>
          <p>{user.role === "admin" ? "Mensajes enviados al equipo de BOOST." : "Mensajes que las personas te enviaron desde tu perfil."}</p>
        </div>
      </div>

      {messages.loading ? (
        <LoadingState />
      ) : messages.error ? (
        <ErrorState message={messages.error} onRetry={messages.reload} />
      ) : (messages.data || []).length === 0 ? (
        <EmptyState title="No tienes mensajes" />
      ) : (
        <ul className="ui-list">
          {messages.data.map((m) => (
            <li key={m.id} className={`ui-list-item message-card ${m.status === "unread" || m.status === "new" ? "unread" : ""}`}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <h3>{m.subject || "Sin asunto"}</h3>
                <p className="meta-line">
                  {m.name} · <a href={`mailto:${m.email}`}>{m.email}</a> · {formatDateTime(m.createdAt)}
                </p>
                <p style={{ whiteSpace: "pre-line", margin: "0.5rem 0 0" }}>{m.message}</p>
              </div>
              <div className="row-actions">
                {m.status === "read" ? (
                  <Badge tone="neutral">Leído</Badge>
                ) : (
                  <>
                    <Badge tone="info">Nuevo</Badge>
                    <button type="button" className="ui-btn ui-btn-secondary ui-btn-sm" onClick={() => markRead(m)}>
                      Marcar como leído
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
