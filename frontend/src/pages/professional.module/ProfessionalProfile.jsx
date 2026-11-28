import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { VerificationBadge } from "../../components/ui/Badge";
import { uploadUrl } from "../../services/api";
import { formatShortDate, professionLabel } from "../../utils/format";
import "./ProfessionalProfile.css";

export default function ProfessionalProfile() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    refreshUser()
      .catch(() => {})
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading && !user) {
    return <div className="profile-loading" role="status">Cargando perfil...</div>;
  }

  return (
    <div className="professional-profile">
      <div className="profile-header">
        <h1>Mi Perfil Profesional</h1>
        <p className="profile-subtitle">Revisa y gestiona tu información profesional</p>
      </div>

      <div className="profile-content">
        <div className="profile-card">
          <div className="profile-header-section">
            <div className="profile-image-container">
              {user.profileImage ? (
                <img 
                  src={uploadUrl(user.profileImage)}
                  alt="Foto de perfil" 
                  className="profile-image"
                />
              ) : (
                <div className="profile-placeholder">
                  <span className="profile-icon">👤</span>
                </div>
              )}
            </div>
            <div className="profile-name-section">
              <h1>{user.fullName}</h1>
              <p className="profile-profession">{user.profession ? professionLabel(user.profession) : "Profesional"}</p>
              <p><VerificationBadge status={user.verificationStatus} /></p>
            </div>
          </div>

          <div className="profile-section">
            <h2>Información Personal</h2>
            <div className="profile-grid">
              <div className="profile-item">
                <span className="profile-label">Nombre Completo:</span>
                <span className="profile-value">{user.fullName || "No especificado"}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Correo Electrónico:</span>
                <span className="profile-value">{user.email || "No especificado"}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Teléfono:</span>
                <span className="profile-value">{user.phoneNumber || "No especificado"}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Ciudad:</span>
                <span className="profile-value">{user.city || "No especificada"}</span>
              </div>
              <div className="profile-item">
                <span className="profile-label">Fecha de Nacimiento:</span>
                <span className="profile-value">{user.birthDate ? formatShortDate(user.birthDate) : "No especificada"}</span>
              </div>
              {user.address && (
                <div className="profile-item full-width">
                  <span className="profile-label">Dirección:</span>
                  <span className="profile-value">{user.address}</span>
                </div>
              )}
            </div>
          </div>

          {user.dataCompleted && (
            <>
              <div className="profile-section">
                <h2>Información Profesional</h2>
                <div className="profile-grid">
                  <div className="profile-item">
                    <span className="profile-label">Profesión:</span>
                    <span className="profile-value">{user.profession ? professionLabel(user.profession) : "No especificada"}</span>
                  </div>
                  <div className="profile-item">
                    <span className="profile-label">Experiencia:</span>
                    <span className="profile-value">{user.experience ? `${user.experience} años` : "No especificada"}</span>
                  </div>
                  <div className="profile-item">
                    <span className="profile-label">Licencia Profesional:</span>
                    <span className="profile-value">{user.professionalLicense || "No especificada"}</span>
                  </div>
                  {user.bio && (
                    <div className="profile-item full-width">
                      <span className="profile-label">Biografía:</span>
                      <span className="profile-value">{user.bio}</span>
                    </div>
                  )}
                </div>
              </div>

              {(user.languages && user.languages.length > 0) || (user.softSkills && user.softSkills.length > 0) ? (
                <div className="profile-section">
                  <h2>Habilidades y Competencias</h2>
                  {user.languages && user.languages.length > 0 && (
                    <div className="skills-group">
                      <h3>Idiomas</h3>
                      <div className="skills-list">
                        {user.languages.map((language, index) => (
                          <span key={index} className="skill-tag">{language}</span>
                        ))}
                      </div>
                    </div>
                  )}
                  {user.softSkills && user.softSkills.length > 0 && (
                    <div className="skills-group">
                      <h3>Habilidades Blandas</h3>
                      <div className="skills-list">
                        {user.softSkills.map((skill, index) => (
                          <span key={index} className="skill-tag">{skill}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </>
          )}

          <div className="profile-actions">
            <button className="btn-edit" onClick={() => navigate("/register/professional?edit=true")}>
              Editar Perfil
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
