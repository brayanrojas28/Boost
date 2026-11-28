import { useState } from "react";
import { Link } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { useConfirm, useToast } from "../../components/feedback/FeedbackProvider";
import Modal from "../../components/ui/Modal";
import { Badge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { createResource, deleteResource, listMyResources, updateResource } from "../../services/marketplace.service";
import { RESOURCE_CATEGORIES, formatPrice } from "../../utils/format";

function ResourceForm({ resource, onClose, onDone }) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: resource?.title || "",
    description: resource?.description || "",
    url: resource?.url || "",
    category: resource?.category || RESOURCE_CATEGORIES[0],
    price: resource ? String(resource.price) : "0",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = { ...form, price: Number(form.price) || 0 };
      const res = resource ? await updateResource(resource.id, payload) : await createResource(payload);
      toast.success(res.message);
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={resource ? "Editar recurso" : "Publicar recurso"} onClose={onClose}>
      <form className="ui-form" onSubmit={submit}>
        {error && (
          <div className="ui-alert ui-alert-error" role="alert">
            {error}
          </div>
        )}
        <div className="ui-field">
          <label htmlFor="rf-title">Título</label>
          <input id="rf-title" name="title" className="ui-input" value={form.title} onChange={change} maxLength={150} required />
        </div>
        <div className="ui-field">
          <label htmlFor="rf-desc">Descripción</label>
          <textarea id="rf-desc" name="description" className="ui-input" value={form.description} onChange={change} minLength={10} maxLength={2000} required />
        </div>
        <div className="ui-field">
          <label htmlFor="rf-url">Enlace del recurso</label>
          <input id="rf-url" name="url" type="url" className="ui-input" value={form.url} onChange={change} placeholder="https://..." required />
          <span className="ui-hint">Solo se muestra a quienes obtengan el recurso.</span>
        </div>
        <div className="ui-form-row">
          <div className="ui-field">
            <label htmlFor="rf-cat">Categoría</label>
            <select id="rf-cat" name="category" className="ui-input" value={form.category} onChange={change}>
              {RESOURCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="ui-field">
            <label htmlFor="rf-price">Precio en COP (0 = gratis)</label>
            <input id="rf-price" name="price" type="number" min="0" step="1000" className="ui-input" value={form.price} onChange={change} />
          </div>
        </div>
        <div className="ui-actions">
          <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="ui-btn ui-btn-primary" disabled={saving}>
            {saving ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function MyResourcesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const [formState, setFormState] = useState(null);
  const resources = useApi(() => listMyResources(), [], { initialData: [] });
  const verified = user.verificationStatus === "verified";

  const remove = async (r) => {
    const ok = await confirm({ title: "Eliminar recurso", message: `¿Eliminar «${r.title}»? Si algún cliente ya lo obtuvo no se podrá eliminar; en ese caso puedes editarlo.`, confirmText: "Eliminar", danger: true });
    if (!ok) return;
    try {
      await deleteResource(r.id);
      toast.success("Recurso eliminado.");
      resources.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Mis recursos</h1>
          <p>Publica materiales gratuitos o de pago para los clientes de BOOST.</p>
        </div>
        {verified && (
          <button type="button" className="ui-btn ui-btn-primary" onClick={() => setFormState({})}>
            Publicar recurso
          </button>
        )}
      </div>

      {!verified && (
        <div className="ui-alert ui-alert-warning" role="status">
          Solo los profesionales con credencial verificada pueden publicar recursos. Revisa el estado en el <Link to="/professional/dashboard">inicio</Link>.
        </div>
      )}

      {resources.loading ? (
        <LoadingState />
      ) : resources.error ? (
        <ErrorState message={resources.error} onRetry={resources.reload} />
      ) : (resources.data || []).length === 0 ? (
        <EmptyState title="Aún no has publicado recursos" />
      ) : (
        <ul className="ui-list">
          {resources.data.map((r) => (
            <li key={r.id} className="ui-list-item">
              <div>
                <h3>{r.title}</h3>
                <p className="meta-line">
                  <Badge tone="info">{r.category}</Badge> {formatPrice(r.price)}
                </p>
              </div>
              <div className="row-actions">
                <Link to={`/recursos/${r.id}`} className="ui-btn ui-btn-ghost ui-btn-sm">
                  Ver
                </Link>
                <button type="button" className="ui-btn ui-btn-secondary ui-btn-sm" onClick={() => setFormState({ resource: r })}>
                  Editar
                </button>
                <button type="button" className="ui-btn ui-btn-danger ui-btn-sm" onClick={() => remove(r)}>
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {formState && (
        <ResourceForm
          resource={formState.resource}
          onClose={() => setFormState(null)}
          onDone={() => {
            setFormState(null);
            resources.reload();
          }}
        />
      )}
    </div>
  );
}
