import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import { Badge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { listAcquiredResources, listMyPayments } from "../../services/marketplace.service";
import { formatDateTime, formatPrice } from "../../utils/format";

export default function LibraryPage() {
  const resources = useApi(() => listAcquiredResources(), [], { initialData: [] });
  const payments = useApi(() => listMyPayments(), [], { initialData: [] });

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Mi biblioteca</h1>
          <p>Los recursos que obtuviste en BOOST.</p>
        </div>
        <Link to="/recursos" className="ui-btn ui-btn-primary">
          Explorar recursos
        </Link>
      </div>

      {resources.loading ? (
        <LoadingState />
      ) : resources.error ? (
        <ErrorState message={resources.error} onRetry={resources.reload} />
      ) : (resources.data || []).length === 0 ? (
        <EmptyState title="Tu biblioteca está vacía">Obtén un recurso gratuito o simula una compra para verlo aquí.</EmptyState>
      ) : (
        <ul className="ui-list">
          {resources.data.map((r) => (
            <li key={r.id} className="ui-list-item">
              <div>
                <h3>{r.title}</h3>
                <p className="meta-line">
                  {r.category} · por {r.professional.fullName}
                </p>
              </div>
              <div className="row-actions">
                <Link to={`/recursos/${r.id}`} className="ui-btn ui-btn-ghost ui-btn-sm">
                  Ver detalle
                </Link>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="ui-btn ui-btn-primary ui-btn-sm">
                  Abrir
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className="section-title">Mis pagos simulados</h2>
      <p className="ui-hint">BOOST funciona en modo demostración: ninguno de estos pagos implicó un cobro real.</p>
      {payments.loading ? (
        <LoadingState />
      ) : payments.error ? (
        <ErrorState message={payments.error} onRetry={payments.reload} />
      ) : (payments.data || []).length === 0 ? (
        <p className="ui-muted">Todavía no tienes pagos simulados.</p>
      ) : (
        <ul className="ui-list">
          {payments.data.map((p) => (
            <li key={p.id} className="ui-list-item">
              <div>
                <h3>{p.resource?.title || "Recurso"}</h3>
                <p className="meta-line">
                  Ref. {p.reference} · {formatDateTime(p.createdAt)}
                </p>
              </div>
              <div className="row-actions">
                <strong>{formatPrice(p.amount)}</strong>
                <Badge tone="warning">Demostración</Badge>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
