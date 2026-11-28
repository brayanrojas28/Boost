import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import "./Feedback.css";

// Toast notifications and confirmation dialogs (replace alert() / window.confirm()).

const ToastContext = createContext(null);
const ConfirmContext = createContext(null);

let toastId = 0;

function ConfirmDialog({ options, onClose }) {
  const confirmRef = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    confirmRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fb-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose(false)}>
      <div className="fb-dialog" role="alertdialog" aria-modal="true" aria-labelledby="fb-dialog-title" aria-describedby="fb-dialog-message">
        <h2 id="fb-dialog-title">{options.title || "¿Estás seguro?"}</h2>
        {options.message && <p id="fb-dialog-message">{options.message}</p>}
        <div className="fb-dialog-actions">
          <button type="button" className="ui-btn ui-btn-ghost" onClick={() => onClose(false)}>
            {options.cancelText || "Cancelar"}
          </button>
          <button
            type="button"
            ref={confirmRef}
            className={`ui-btn ${options.danger ? "ui-btn-danger" : "ui-btn-primary"}`}
            onClick={() => onClose(true)}
          >
            {options.confirmText || "Confirmar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const notify = useCallback(
    (message, type = "info") => {
      const id = ++toastId;
      setToasts((list) => [...list, { id, message, type }]);
      setTimeout(() => dismiss(id), type === "error" ? 6000 : 4000);
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (msg) => notify(msg, "success"),
      error: (msg) => notify(msg, "error"),
      info: (msg) => notify(msg, "info"),
    }),
    [notify]
  );

  const confirm = useCallback(
    (options = {}) =>
      new Promise((resolve) => {
        setDialog({ options, resolve });
      }),
    []
  );

  const closeDialog = useCallback(
    (result) => {
      setDialog((current) => {
        current?.resolve(result);
        return null;
      });
    },
    []
  );

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={confirm}>
        {children}
        <div className="fb-toasts" aria-live="polite" aria-atomic="false">
          {toasts.map((t) => (
            <div key={t.id} className={`fb-toast fb-toast-${t.type}`} role={t.type === "error" ? "alert" : "status"}>
              <span>{t.message}</span>
              <button type="button" className="fb-toast-close" aria-label="Cerrar notificación" onClick={() => dismiss(t.id)}>
                ×
              </button>
            </div>
          ))}
        </div>
        {dialog && <ConfirmDialog options={dialog.options} onClose={closeDialog} />}
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
export const useConfirm = () => useContext(ConfirmContext);
