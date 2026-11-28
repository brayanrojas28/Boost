import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { useToast } from "../../components/feedback/FeedbackProvider";
import ImagePicker from "../../components/forms/ImagePicker";
import { saveClientProfile } from "../../services/auth.service";
import { CITIES, isAdult, localDateString } from "../../utils/format";
import "../../components/forms/ProfileForm.css";

const PHONE_RE = /^[0-9+()\s-]{7,20}$/;

// Registration step 2 for clients, and edition of the client profile (?edit=true).
export default function RegisterClient() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEditMode = searchParams.get("edit") === "true";

  const [form, setForm] = useState({
    phoneNumber: user.phoneNumber || "",
    city: user.city || "",
    address: user.address || "",
    birthDate: user.birthDate || "",
    occupation: user.occupation || "",
    bio: user.bio || "",
  });
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    if (!PHONE_RE.test(form.phoneNumber.trim())) return "El teléfono debe tener entre 7 y 20 dígitos.";
    if (!form.city) return "Selecciona tu ciudad.";
    if (!form.birthDate) return "La fecha de nacimiento es obligatoria.";
    if (!isAdult(form.birthDate)) return "Debes ser mayor de edad (18 años o más) para registrarte.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([key, value]) => data.append(key, value.trim()));
      if (image) data.append("profileImage", image);
      const result = await saveClientProfile(data);
      setUser(result.user);
      toast.success(result.message);
      navigate(isEditMode ? "/client/profile" : "/client/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-form-page">
      <div className={`profile-form-layout ${isEditMode ? "is-edit" : ""}`}>
        {!isEditMode && (
          <aside className="profile-form-aside">
            <h2>Tu perfil</h2>
            <p>
              <strong>{user.fullName}</strong>
            </p>
            <p>{user.email}</p>
            <p>Documento: {user.userName}</p>
            <span className="profile-form-step">Paso 2 de 2 · Completa tus datos para empezar a agendar citas</span>
          </aside>
        )}

        <section className="ui-card profile-form-card">
          <h1>{isEditMode ? "Editar perfil de cliente" : "Datos del cliente"}</h1>

          {error && (
            <div className="ui-alert ui-alert-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="ui-form" noValidate>
            <fieldset>
              <legend>Foto de perfil (opcional)</legend>
              <ImagePicker currentImage={user.profileImage} file={image} onChange={setImage} onError={setError} disabled={loading} />
            </fieldset>

            <fieldset>
              <legend>Datos de contacto</legend>
              <div className="ui-form-row">
                <div className="ui-field">
                  <label htmlFor="phoneNumber">Teléfono *</label>
                  <input id="phoneNumber" name="phoneNumber" type="tel" autoComplete="tel" className="ui-input" value={form.phoneNumber} onChange={handleChange} required disabled={loading} />
                </div>
                <div className="ui-field">
                  <label htmlFor="city">Ciudad *</label>
                  <select id="city" name="city" className="ui-input" value={form.city} onChange={handleChange} required disabled={loading}>
                    <option value="">Selecciona tu ciudad</option>
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="ui-form-row">
                <div className="ui-field">
                  <label htmlFor="birthDate">Fecha de nacimiento *</label>
                  <input id="birthDate" name="birthDate" type="date" className="ui-input" max={localDateString(-18 * 365)} value={form.birthDate} onChange={handleChange} required disabled={loading} />
                </div>
                <div className="ui-field">
                  <label htmlFor="address">Dirección (opcional)</label>
                  <input id="address" name="address" autoComplete="street-address" className="ui-input" value={form.address} onChange={handleChange} disabled={loading} />
                </div>
              </div>
            </fieldset>

            <fieldset>
              <legend>Sobre ti (opcional)</legend>
              <div className="ui-field">
                <label htmlFor="occupation">Ocupación</label>
                <input id="occupation" name="occupation" className="ui-input" value={form.occupation} onChange={handleChange} disabled={loading} maxLength={120} />
              </div>
              <div className="ui-field">
                <label htmlFor="bio">Cuéntanos sobre ti</label>
                <textarea id="bio" name="bio" className="ui-input" value={form.bio} onChange={handleChange} disabled={loading} maxLength={1000} />
              </div>
            </fieldset>

            <div className="ui-actions">
              <button type="submit" className="ui-btn ui-btn-primary" disabled={loading}>
                {loading ? "Guardando..." : isEditMode ? "Guardar cambios" : "Completar registro"}
              </button>
              {isEditMode && (
                <button type="button" className="ui-btn ui-btn-ghost" onClick={() => navigate("/client/profile")} disabled={loading}>
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
