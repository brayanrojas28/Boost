import { useEffect, useRef, useState } from "react";
import { uploadUrl } from "../../services/api";

const MAX_SIZE = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

// Profile photo selector with preview. Calls onChange(file) or onError(message).
export default function ImagePicker({ currentImage, file, onChange, onError, disabled }) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFile = (e) => {
    const selected = e.target.files?.[0];
    e.target.value = "";
    if (!selected) return;
    if (!TYPES.includes(selected.type)) {
      onError?.("Solo se permiten imágenes JPG, PNG o WEBP.");
      return;
    }
    if (selected.size > MAX_SIZE) {
      onError?.("La imagen no debe superar 5 MB.");
      return;
    }
    onChange(selected);
  };

  const src = preview || uploadUrl(currentImage);

  return (
    <div className="image-picker">
      {src ? (
        <img src={src} alt="Vista previa de la foto de perfil" className="image-picker-preview" />
      ) : (
        <div className="image-picker-placeholder" aria-hidden="true">
          👤
        </div>
      )}
      <input
        ref={inputRef}
        id="profileImage"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        disabled={disabled}
        className="ui-sr-only"
      />
      <div className="ui-actions">
        <button type="button" className="ui-btn ui-btn-secondary ui-btn-sm" onClick={() => inputRef.current?.click()} disabled={disabled}>
          {src ? "Cambiar foto" : "Subir foto"}
        </button>
        {file && (
          <button type="button" className="ui-btn ui-btn-ghost ui-btn-sm" onClick={() => onChange(null)} disabled={disabled}>
            Quitar foto nueva
          </button>
        )}
      </div>
      <span className="ui-hint">JPG, PNG o WEBP. Máximo 5 MB.</span>
    </div>
  );
}
