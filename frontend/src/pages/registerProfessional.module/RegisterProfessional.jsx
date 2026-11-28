import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { useToast } from "../../components/feedback/FeedbackProvider";
import ImagePicker from "../../components/forms/ImagePicker";
import { saveProfessionalProfile } from "../../services/auth.service";
import { CITIES, LANGUAGES, PROFESSIONS, SOFT_SKILLS, isAdult, localDateString } from "../../utils/format";
import "../../components/forms/ProfileForm.css";

const PHONE_RE = /^[0-9+()\s-]{7,20}$/;

// Registration step 2 for professionals, and edition of the professional profile (?edit=true).
export default function RegisterProfessional() {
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
    bio: user.bio || "",
    profession: user.profession || "",
    experience: user.experience ?? "",
    professionalLicense: user.professionalLicense || "",
    languages: user.languages || [],
    softSkills: user.softSkills || [],
  });
  const [image, setImage] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggle = (field, value) =>
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(value) ? prev[field].filter((v) => v !== value) : [...prev[field], value],
    }));

  const validate = () => {
    if (!PHONE_RE.test(form.phoneNumber.trim())) return "El teléfono debe tener entre 7 y 20 dígitos.";
    if (!form.city) return "Selecciona tu ciudad.";
    if (!form.birthDate) return "La fecha de nacimiento es obligatoria.";
    if (!isAdult(form.birthDate)) return "Debes ser mayor de edad (18 años o más) para registrarte.";
    if (!form.profession) return "Selecciona tu profesión.";
    if (form.experience === "" || Number(form.experience) < 0) return "Indica tus años de experiencia.";
    if (form.professionalLicense.trim().length < 3) return "La tarjeta profesional o licencia es obligatoria.";
    if (form.bio.trim().length < 20) return "El perfil profesional debe tener al menos 20 caracteres.";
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
      ["phoneNumber", "city", "address", "birthDate", "bio", "profession", "professionalLicense"].forEach((key) =>
        data.append(key, String(form[key]).trim())
      );
      data.append("experience", String(form.experience));
      data.append("languages", JSON.stringify(form.languages));
      data.append("softSkills", JSON.stringify(form.softSkills));
      if (image) data.append("profileImage", image);
      const result = await saveProfessionalProfile(data);
      setUser(result.user);
      toast.success(result.message);
      navigate(isEditMode ? "/professional/profile" : "/professional/dashboard");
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
            <h2>Datos profesionales</h2>
            <p>
              <strong>{user.fullName}</strong>
            </p>
            <p>{user.email}</p>
            <span className="profile-form-step">
              Paso 2 de 2 · Un administrador revisará tu credencial antes de que los clientes puedan reservar contigo.
            </span>
          </aside>
        )}

        <section className="ui-card profile-form-card">
          <h1>{isEditMode ? "Editar perfil profesional" : "Información profesional"}</h1>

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
              <legend>Credencial y experiencia</legend>
              {isEditMode && (
                <p className="ui-hint">
                  Si cambias la profesión, la licencia o la experiencia, tu perfil volverá a revisión del administrador.
                </p>
              )}
              <div className="ui-form-row">
                <div className="ui-field">
                  <label htmlFor="profession">Profesión *</label>
                  <select id="profession" name="profession" className="ui-input" value={form.profession} onChange={handleChange} required disabled={loading}>
                    <option value="">Selecciona tu profesión</option>
                    {PROFESSIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ui-field">
                  <label htmlFor="experience">Años de experiencia *</label>
                  <input id="experience" name="experience" type="number" min="0" max="60" className="ui-input" value={form.experience} onChange={handleChange} required disabled={loading} />
                </div>
              </div>
              <div className="ui-field">
                <label htmlFor="professionalLicense">Tarjeta profesional o licencia *</label>
                <input id="professionalLicense" name="professionalLicense" className="ui-input" value={form.professionalLicense} onChange={handleChange} required disabled={loading} maxLength={60} />
              </div>
              <div className="ui-field">
                <label htmlFor="bio">Perfil profesional *</label>
                <textarea
                  id="bio"
                  name="bio"
                  className="ui-input"
                  placeholder="Cuéntanos sobre ti, tu experiencia y tus especialidades (mínimo 20 caracteres)"
                  value={form.bio}
                  onChange={handleChange}
                  required
                  disabled={loading}
                  maxLength={2000}
                />
              </div>
            </fieldset>

            <fieldset>
              <legend>Idiomas (opcional)</legend>
              <div className="profile-form-checks">
                {LANGUAGES.map((lang) => (
                  <label key={lang}>
                    <input type="checkbox" checked={form.languages.includes(lang)} onChange={() => toggle("languages", lang)} disabled={loading} />
                    {lang}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset>
              <legend>Habilidades (opcional)</legend>
              <div className="profile-form-checks">
                {SOFT_SKILLS.map((skill) => (
                  <label key={skill}>
                    <input type="checkbox" checked={form.softSkills.includes(skill)} onChange={() => toggle("softSkills", skill)} disabled={loading} />
                    {skill}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="ui-actions">
              <button type="submit" className="ui-btn ui-btn-primary" disabled={loading}>
                {loading ? "Guardando..." : isEditMode ? "Guardar cambios" : "Completar registro"}
              </button>
              {isEditMode && (
                <button type="button" className="ui-btn ui-btn-ghost" onClick={() => navigate("/professional/profile")} disabled={loading}>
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
