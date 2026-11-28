import { useEffect, useState } from "react";
import useApi from "../../hooks/useApi";
import { listDays, listSlots } from "../../services/scheduling.service";
import { LoadingState, EmptyState, ErrorState } from "../ui/States";
import { formatDate, formatTime, localDateString } from "../../utils/format";

const todayStr = () => localDateString();

// Lets the user choose a free slot of a professional: first a day, then a time.
export default function SlotPicker({ professionalId, selectedId, onSelect }) {
  const days = useApi(() => listDays(professionalId), [professionalId], { initialData: [] });
  const [date, setDate] = useState("");

  const availableDays = (days.data || []).filter((d) => d.available > 0 && d.date >= todayStr());

  useEffect(() => {
    if (!date && availableDays.length) setDate(availableDays[0].date);
    if (date && availableDays.length && !availableDays.some((d) => d.date === date)) setDate(availableDays[0].date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days.data]);

  const slots = useApi(() => listSlots(professionalId, date), [professionalId, date], { initialData: [], enabled: Boolean(date) });

  if (days.loading) return <LoadingState text="Buscando horarios disponibles..." />;
  if (days.error) return <ErrorState message={days.error} onRetry={days.reload} />;
  if (!availableDays.length) {
    return (
      <EmptyState title="Sin horarios disponibles">
        Este profesional aún no tiene horarios libres. Vuelve a consultar más adelante.
      </EmptyState>
    );
  }

  const free = (slots.data || []).filter((s) => s.status === "available");

  return (
    <div>
      <div className="day-picker" role="group" aria-label="Días disponibles">
        {availableDays.map((d) => (
          <button
            key={d.date}
            type="button"
            className="day-chip"
            aria-pressed={d.date === date}
            onClick={() => {
              setDate(d.date);
              onSelect(null);
            }}
          >
            <small>{formatDate(d.date, { weekday: "short" })}</small>
            <strong>{formatDate(d.date, { day: "numeric", month: "short" })}</strong>
          </button>
        ))}
      </div>

      {slots.loading ? (
        <LoadingState text="Cargando horas..." />
      ) : slots.error ? (
        <ErrorState message={slots.error} onRetry={slots.reload} />
      ) : free.length === 0 ? (
        <p className="ui-muted">No quedan horas libres este día.</p>
      ) : (
        <div className="ui-slots" role="group" aria-label={`Horas disponibles el ${formatDate(date)}`}>
          {free.map((s) => (
            <button key={s.id} type="button" className="ui-slot" aria-pressed={selectedId === s.id} onClick={() => onSelect(s)}>
              {formatTime(s.startTime)} – {formatTime(s.endTime)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
