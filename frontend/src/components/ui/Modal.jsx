import { useEffect, useRef } from "react";

// Accessible modal dialog: Escape closes it, focus moves inside and returns on close.
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    const first = ref.current?.querySelector("input, select, textarea, button:not(.ui-icon-btn)");
    (first || ref.current)?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="ui-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ui-modal" role="dialog" aria-modal="true" aria-labelledby="ui-modal-title" ref={ref} tabIndex={-1}>
        <div className="ui-modal-header">
          <h2 id="ui-modal-title">{title}</h2>
          <button type="button" className="ui-icon-btn" aria-label="Cerrar" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
