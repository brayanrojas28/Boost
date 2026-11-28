import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import useApi from "../../hooks/useApi";
import Avatar from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { listResources } from "../../services/marketplace.service";
import { RESOURCE_CATEGORIES, formatPrice } from "../../utils/format";

export default function ResourcesPage() {
  const [params] = useSearchParams();
  const professional = params.get("professional") || "";
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");

  const resources = useApi(() => listResources({ category, q: search, professional }), [category, search, professional], { initialData: [] });

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Recursos</h1>
          <p>Guías, plantillas y materiales publicados por profesionales verificados.</p>
        </div>
      </div>

      <form
        className="page-toolbar"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(query.trim());
        }}
      >
        <div className="ui-field">
          <label htmlFor="r-q">Buscar</label>
          <input id="r-q" className="ui-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Título o descripción" />
        </div>
        <div className="ui-field">
          <label htmlFor="r-cat">Categoría</label>
          <select id="r-cat" className="ui-input" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Todas</option>
            {RESOURCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="ui-btn ui-btn-secondary">
          Buscar
        </button>
        {professional && (
          <Link to="/recursos" className="ui-btn ui-btn-ghost">
            Quitar filtro de profesional
          </Link>
        )}
      </form>

      {resources.loading ? (
        <LoadingState text="Cargando recursos..." />
      ) : resources.error ? (
        <ErrorState message={resources.error} onRetry={resources.reload} />
      ) : (resources.data || []).length === 0 ? (
        <EmptyState title="Aún no hay recursos para mostrar">Cuando los profesionales publiquen materiales los verás aquí.</EmptyState>
      ) : (
        <div className="ui-grid">
          {resources.data.map((r) => (
            <article key={r.id} className="ui-card resource-card">
              <div className="row-actions" style={{ justifyContent: "space-between" }}>
                <Badge tone="info">{r.category}</Badge>
                <span className="resource-price">{formatPrice(r.price)}</span>
              </div>
              <h2 style={{ margin: 0, fontSize: "1.1rem" }}>{r.title}</h2>
              <p>{r.description && r.description.length > 130 ? `${r.description.slice(0, 130)}…` : r.description}</p>
              <div className="person">
                <Avatar name={r.professional.fullName} image={r.professional.profileImage} />
                <div className="person-info">
                  <strong>{r.professional.fullName}</strong>
                </div>
              </div>
              <Link to={`/recursos/${r.id}`} className="ui-btn ui-btn-primary" style={{ marginTop: "auto" }}>
                Ver recurso
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
