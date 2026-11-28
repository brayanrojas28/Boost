import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { useToast } from "../../components/feedback/FeedbackProvider";
import Modal from "../../components/ui/Modal";
import Avatar from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { LoadingState, ErrorState } from "../../components/ui/States";
import { acquireResource, checkout, getResource } from "../../services/marketplace.service";
import { formatPrice } from "../../utils/format";

// Simulated payment: no card data is requested or stored.
function DemoCheckout({ resource, onClose, onPaid }) {
  const toast = useToast();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  const pay = async () => {
    setError("");
    setPaying(true);
    try {
      const res = await checkout(resource.id);
      toast.success(res.message);
      onPaid();
    } catch (err) {
      setError(err.message);
    } finally {
      setPaying(false);
    }
  };

  return (
    <Modal title="Confirmar compra" onClose={onClose}>
      <div className="demo-notice" role="note">
        <strong>Modo demostración.</strong> Este pago es simulado: no se te cobrará dinero y no debes ingresar datos de tarjeta ni bancarios.
      </div>
      {error && (
        <div className="ui-alert ui-alert-error" role="alert" style={{ marginTop: "1rem" }}>
          {error}
        </div>
      )}
      <p>
        Recurso: <strong>{resource.title}</strong>
        <br />
        Valor: <strong>{formatPrice(resource.price)}</strong>
      </p>
      <div className="ui-actions">
        <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="ui-btn ui-btn-primary" onClick={pay} disabled={paying}>
          {paying ? "Procesando..." : "Simular pago"}
        </button>
      </div>
    </Modal>
  );
}

export default function ResourceDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const resource = useApi(() => getResource(id), [id, user?.id]);
  const [paying, setPaying] = useState(false);
  const [acquiring, setAcquiring] = useState(false);

  if (resource.loading) return <div className="ui-page"><LoadingState /></div>;
  if (resource.error) return <div className="ui-page"><ErrorState message={resource.error} onRetry={resource.reload} /></div>;
  const r = resource.data;
  if (!r) return null;

  const isClient = user?.role === "client";
  const hasAccess = Boolean(r.url);

  const getFree = async () => {
    setAcquiring(true);
    try {
      const res = await acquireResource(r.id);
      toast.success(res.message);
      resource.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAcquiring(false);
    }
  };

  return (
    <div className="ui-page">
      <p>
        <Link to="/recursos">← Volver a recursos</Link>
      </p>
      <article className="ui-card">
        <div className="row-actions" style={{ justifyContent: "space-between" }}>
          <Badge tone="info">{r.category}</Badge>
          <span className="resource-price">{formatPrice(r.price)}</span>
        </div>
        <h1 style={{ color: "#030347" }}>{r.title}</h1>
        <p style={{ color: "#475569", lineHeight: 1.6, whiteSpace: "pre-line" }}>{r.description}</p>
        <div className="person" style={{ margin: "1rem 0" }}>
          <Avatar name={r.professional.fullName} image={r.professional.profileImage} />
          <div className="person-info">
            <Link to={`/professional/public/${r.professional.id}`}>
              <strong>{r.professional.fullName}</strong>
            </Link>
          </div>
        </div>

        {hasAccess ? (
          <div className="stack">
            <div className="ui-alert ui-alert-success">{r.isOwner ? "Este es tu recurso." : "Ya tienes acceso a este recurso."}</div>
            <a className="ui-btn ui-btn-primary" href={r.url} target="_blank" rel="noopener noreferrer">
              Abrir recurso
            </a>
          </div>
        ) : !user ? (
          <div className="ui-alert ui-alert-info">
            <Link to="/login" state={{ from: `/recursos/${r.id}` }}>Inicia sesión</Link> como cliente para obtener este recurso.
          </div>
        ) : !isClient ? (
          <div className="ui-alert ui-alert-info">Solo las cuentas de cliente pueden obtener recursos.</div>
        ) : r.isFree ? (
          <button type="button" className="ui-btn ui-btn-primary" onClick={getFree} disabled={acquiring}>
            {acquiring ? "Obteniendo..." : "Obtener gratis"}
          </button>
        ) : (
          <button type="button" className="ui-btn ui-btn-primary" onClick={() => setPaying(true)}>
            Comprar ({formatPrice(r.price)})
          </button>
        )}
      </article>

      {paying && (
        <DemoCheckout
          resource={r}
          onClose={() => setPaying(false)}
          onPaid={() => {
            setPaying(false);
            resource.reload();
          }}
        />
      )}
    </div>
  );
}
