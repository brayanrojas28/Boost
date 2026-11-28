// Loading / empty / error states for lists and pages.

export function LoadingState({ text = "Cargando..." }) {
  return (
    <div className="ui-state" role="status" aria-live="polite">
      <div className="ui-spinner" aria-hidden="true" />
      <p>{text}</p>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="ui-state">
      {title && <h3>{title}</h3>}
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="ui-state" role="alert">
      <h3>No pudimos cargar la información</h3>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="ui-btn ui-btn-secondary" onClick={onRetry}>
          Reintentar
        </button>
      )}
    </div>
  );
}
