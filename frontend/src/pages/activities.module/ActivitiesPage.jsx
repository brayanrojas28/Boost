import { useState } from "react";
import useAuth from "../../hooks/useAuth";
import useApi from "../../hooks/useApi";
import { useConfirm, useToast } from "../../components/feedback/FeedbackProvider";
import Modal from "../../components/ui/Modal";
import { Badge } from "../../components/ui/Badge";
import { LoadingState, EmptyState, ErrorState } from "../../components/ui/States";
import {
  changeActivityStatus,
  createActivity,
  deleteActivity,
  listMyActivities,
  listMyClients,
  updateActivity,
} from "../../services/activities.service";
import { formatShortDate, formatDateTime, localDateString } from "../../utils/format";

function ActivityForm({ activity, clients, onClose, onDone }) {
  const toast = useToast();
  const editing = Boolean(activity);
  const [form, setForm] = useState({
    idUser: "",
    title: activity?.title || "",
    description: activity?.description || "",
    dueDate: activity?.dueDate || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const change = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (editing) {
        await updateActivity(activity.id, { title: form.title, description: form.description, dueDate: form.dueDate });
        toast.success("Actividad actualizada.");
      } else {
        const res = await createActivity({ ...form, idUser: Number(form.idUser) });
        toast.success(res.message);
      }
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? "Editar actividad" : "Asignar actividad"} onClose={onClose}>
      <form className="ui-form" onSubmit={submit}>
        {error && (
          <div className="ui-alert ui-alert-error" role="alert">
            {error}
          </div>
        )}
        {!editing && (
          <div className="ui-field">
            <label htmlFor="act-client">Cliente</label>
            <select id="act-client" name="idUser" className="ui-input" value={form.idUser} onChange={change} required>
              <option value="">Selecciona un cliente</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
            <span className="ui-hint">Solo aparecen clientes que han agendado una cita contigo.</span>
          </div>
        )}
        <div className="ui-field">
          <label htmlFor="act-title">Título</label>
          <input id="act-title" name="title" className="ui-input" value={form.title} onChange={change} maxLength={150} required />
        </div>
        <div className="ui-field">
          <label htmlFor="act-desc">Descripción (opcional)</label>
          <textarea id="act-desc" name="description" className="ui-input" value={form.description} onChange={change} maxLength={2000} />
        </div>
        <div className="ui-field">
          <label htmlFor="act-due">Fecha límite (opcional)</label>
          <input id="act-due" name="dueDate" type="date" className="ui-input" min={localDateString()} value={form.dueDate} onChange={change} />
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

export default function ActivitiesPage() {
  const { user } = useAuth();
  const isPro = user.role === "professional";
  const toast = useToast();
  const confirm = useConfirm();
  const [filter, setFilter] = useState("pending");
  const [formState, setFormState] = useState(null); // null | { activity? }

  const activities = useApi(() => listMyActivities(), [], { initialData: [] });
  const clients = useApi(() => listMyClients(), [], { initialData: [], enabled: isPro });

  const all = activities.data || [];
  const shown = all.filter((a) => (filter === "all" ? true : a.status === filter));

  const toggle = async (a) => {
    try {
      await changeActivityStatus(a.id, a.status === "done" ? "pending" : "done");
      toast.success(a.status === "done" ? "Actividad marcada como pendiente." : "¡Actividad realizada!");
      activities.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (a) => {
    const ok = await confirm({ title: "Eliminar actividad", message: `¿Eliminar «${a.title}»?`, confirmText: "Eliminar", danger: true });
    if (!ok) return;
    try {
      await deleteActivity(a.id);
      toast.success("Actividad eliminada.");
      activities.reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="ui-page">
      <div className="ui-page-header">
        <div>
          <h1>Mis actividades</h1>
          <p>
            {isPro
              ? "Asigna tareas de seguimiento a los clientes que han tenido sesión contigo."
              : "Tareas de seguimiento que tu profesional te asignó."}
          </p>
        </div>
        {isPro && (
          <button type="button" className="ui-btn ui-btn-primary" onClick={() => setFormState({})}>
            Asignar actividad
          </button>
        )}
      </div>

      <div className="ui-tabs" role="group" aria-label="Filtrar actividades">
        {[
          ["pending", "Pendientes"],
          ["done", "Realizadas"],
          ["all", "Todas"],
        ].map(([id, label]) => (
          <button key={id} type="button" className="ui-tab" aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>

      {activities.loading ? (
        <LoadingState />
      ) : activities.error ? (
        <ErrorState message={activities.error} onRetry={activities.reload} />
      ) : shown.length === 0 ? (
        <EmptyState title="No hay actividades en esta lista" />
      ) : (
        <ul className="ui-list">
          {shown.map((a) => (
            <li key={a.id} className="ui-list-item">
              <div>
                <h3>{a.title}</h3>
                {a.description && <p className="meta-line">{a.description}</p>}
                <p className="meta-line">
                  {isPro ? `Cliente: ${a.client?.fullName}` : `Asignada por ${a.professional?.fullName}`}
                  {a.dueDate ? ` · Fecha límite: ${formatShortDate(a.dueDate)}` : ""}
                  {a.status === "done" && a.completedAt ? ` · Realizada el ${formatDateTime(a.completedAt)}` : ""}
                </p>
              </div>
              <div className="row-actions">
                <Badge tone={a.status === "done" ? "success" : "warning"}>{a.status === "done" ? "Realizada" : "Pendiente"}</Badge>
                <button type="button" className="ui-btn ui-btn-secondary ui-btn-sm" onClick={() => toggle(a)}>
                  {a.status === "done" ? "Marcar pendiente" : "Marcar realizada"}
                </button>
                {isPro && (
                  <>
                    <button type="button" className="ui-btn ui-btn-ghost ui-btn-sm" onClick={() => setFormState({ activity: a })}>
                      Editar
                    </button>
                    <button type="button" className="ui-btn ui-btn-danger ui-btn-sm" onClick={() => remove(a)}>
                      Eliminar
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {formState && (
        <ActivityForm
          activity={formState.activity}
          clients={clients.data || []}
          onClose={() => setFormState(null)}
          onDone={() => {
            setFormState(null);
            activities.reload();
          }}
        />
      )}
    </div>
  );
}
