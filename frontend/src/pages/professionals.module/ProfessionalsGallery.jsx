import { useState } from "react";
import { Link } from "react-router-dom";
import useApi from "../../hooks/useApi";
import Avatar from "../../components/ui/Avatar";
import { VerificationBadge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { listProfessionals } from "../../services/professionals.service";
import { PROFESSIONS, professionLabel } from "../../utils/format";

export default function ProfessionalsGallery() {
  const [profession, setProfession] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [onlyVerified, setOnlyVerified] = useState(true);

  const pros = useApi(
    () => listProfessionals({ profession, q: search, verified: onlyVerified ? "true" : "" }),
    [profession, search, onlyVerified],
    { initialData: [] }
  );

  const onSubmit = (e) => {
    e.preventDefault();
    setSearch(query.trim());
  };

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Profesionales</h1>
          <p>Encuentra al profesional indicado y agenda una sesión.</p>
        </div>
      </div>

      <form className="page-toolbar" onSubmit={onSubmit} role="search">
        <div className="ui-field">
          <label htmlFor="g-q">Buscar por nombre</label>
          <input id="g-q" className="ui-input" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Ej. Laura" />
        </div>
        <div className="ui-field">
          <label htmlFor="g-prof">Especialidad</label>
          <select id="g-prof" className="ui-input" value={profession} onChange={(e) => setProfession(e.target.value)}>
            <option value="">Todas</option>
            {PROFESSIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <label className="row-actions" style={{ paddingBottom: "0.65rem" }}>
          <input type="checkbox" checked={onlyVerified} onChange={(e) => setOnlyVerified(e.target.checked)} />
          Solo verificados
        </label>
        <button type="submit" className="ui-btn ui-btn-secondary">
          Buscar
        </button>
      </form>

      {pros.loading ? (
        <LoadingState text="Buscando profesionales..." />
      ) : pros.error ? (
        <ErrorState message={pros.error} onRetry={pros.reload} />
      ) : (pros.data || []).length === 0 ? (
        <EmptyState title="No encontramos profesionales">Prueba con otra especialidad o quita el filtro de verificados.</EmptyState>
      ) : (
        <div className="ui-grid">
          {pros.data.map((p) => (
            <article key={p.idProfessional} className="ui-card pro-card">
              <div className="person">
                <Avatar name={p.fullName} image={p.profileImage} />
                <div className="person-info">
                  <strong>{p.fullName}</strong>
                  <span>
                    {professionLabel(p.profession)}
                    {p.city ? ` · ${p.city}` : ""}
                  </span>
                </div>
              </div>
              <div>
                <VerificationBadge status={p.verificationStatus} showPending={false} />
              </div>
              {p.bio && <p>{p.bio.length > 140 ? `${p.bio.slice(0, 140)}…` : p.bio}</p>}
              {p.experience != null && <p className="ui-hint">{p.experience} años de experiencia</p>}
              <Link to={`/professional/public/${p.id}`} className="ui-btn ui-btn-primary" style={{ marginTop: "auto" }}>
                Ver perfil y agendar
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
