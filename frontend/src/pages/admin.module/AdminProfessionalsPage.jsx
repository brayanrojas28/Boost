import { useState } from "react";
import useApi from "../../hooks/useApi";
import { useConfirm, useToast } from "../../components/feedback/FeedbackProvider";
import Modal from "../../components/ui/Modal";
import { VerificationBadge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import { listAdminProfessionals, rejectProfessional, verifyProfessional } from "../../services/admin.service";
import { formatShortDate, professionLabel } from "../../utils/format";

function RejectModal({ professional, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await rejectProfessional(professional.idProfessional, reason.trim());
      toast.success(res.message);
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={`Rechazar credencial de ${professional.fullName}`} onClose={onClose}>
      <form className="ui-form" onSubmit={submit}>
        {error && (
          <div className="ui-alert ui-alert-error" role="alert">
            {error}
          </div>
        )}
        <div className="ui-field">
          <label htmlFor="rj-reason">Motivo del rechazo</label>
          <textarea id="rj-reason" className="ui-input" value={reason} onChange={(e) => setReason(e.target.value)} minLength={10} maxLength={500} required />
          <span className="ui-hint">El profesional verá este motivo (mínimo 10 caracteres).</span>
        </div>
        <div className="ui-actions">
          <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="ui-btn ui-btn-danger" disabled={saving}>
            {saving ? "Rechazando..." : "Rechazar credencial"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const FILTERS = [
  ["pending", "Pendientes"],
  ["verified", "Verificados"],
  ["rejected", "Rechazados"],
  ["", "Todos"],
];

export default function AdminProfessionalsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const [status, setStatus] = useState("pending");
  const [rejecting, setRejecting] = useState(null);
  const list = useApi(() => listAdminProfessionals(status), [status], { initialData: [] });

  const verify = async (p) => {
    const ok = await confirm({
      title: "Verificar credencial",
      message: `¿Confirmas que revisaste la credencial ${p.professionalLicense} de ${p.fullName}? Podrá publicar horarios y recursos.`,
      confirmText: "Verificar",
    });
    if (!ok) return;
    try {
      const res = await verifyProfessional(p.idProfessional);
      toast.success(res.message);
      list.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Verificación de profesionales</h1>
          <p>Revisa las credenciales antes de que los profesionales puedan recibir citas.</p>
        </div>
      </div>

      <div className="ui-tabs" role="group" aria-label="Filtrar por estado">
        {FILTERS.map(([value, label]) => (
          <button key={label} type="button" className="ui-tab" aria-pressed={status === value} onClick={() => setStatus(value)}>
            {label}
          </button>
        ))}
      </div>

      {list.loading ? (
        <LoadingState />
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : (list.data || []).length === 0 ? (
        <EmptyState title="No hay profesionales en esta lista" />
      ) : (
        <ul className="ui-list">
          {list.data.map((p) => (
            <li key={p.idProfessional} className="ui-list-item">
              <div>
                <h3>{p.fullName}</h3>
                <p className="meta-line">
                  <span>{professionLabel(p.profession)}</span>
                  <span>Credencial: {p.professionalLicense}</span>
                  {p.experience != null && <span>{p.experience} años de experiencia</span>}
                  {p.city && <span>{p.city}</span>}
                </p>
                <p className="meta-line">
                  <span>{p.email}</span>
                  <span>Doc. {p.document}</span>
                  <span>Registrado el {formatShortDate(p.createdAt)}</span>
                </p>
                {p.verificationStatus === "rejected" && p.rejectionReason && <p className="meta-line">Motivo: {p.rejectionReason}</p>}
                {p.verificationStatus === "verified" && p.verifiedByName && <p className="meta-line">Verificado por {p.verifiedByName}.</p>}
              </div>
              <div className="row-actions">
                <VerificationBadge status={p.verificationStatus} />
                {p.verificationStatus !== "verified" && (
                  <button type="button" className="ui-btn ui-btn-primary ui-btn-sm" onClick={() => verify(p)}>
                    Verificar
                  </button>
                )}
                {p.verificationStatus !== "rejected" && (
                  <button type="button" className="ui-btn ui-btn-danger ui-btn-sm" onClick={() => setRejecting(p)}>
                    Rechazar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {rejecting && (
        <RejectModal
          professional={rejecting}
          onClose={() => setRejecting(null)}
          onDone={() => {
            setRejecting(null);
            list.reload();
          }}
        />
      )}
    </div>
  );
}
