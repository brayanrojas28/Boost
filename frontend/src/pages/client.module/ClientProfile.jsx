import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth";
import { formatShortDate } from "../../utils/format";
import "./ClientProfile.css";

export default function ClientProfile() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);

  // Refresh from the API so the page never shows stale data.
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
    <div className="client-profile">
      <div className="profile-header">
        <h1>Mi Perfil de Cliente</h1>
        <p className="profile-subtitle">Revisa y gestiona tu información personal</p>
      </div>

      <div className="profile-content">
        <div className="profile-card">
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
              {user.occupation && (
                <div className="profile-item">
                  <span className="profile-label">Ocupación:</span>
                  <span className="profile-value">{user.occupation}</span>
                </div>
              )}
              {user.bio && (
                <div className="profile-item full-width">
                  <span className="profile-label">Biografía:</span>
                  <span className="profile-value">{user.bio}</span>
                </div>
              )}
            </div>
          </div>

          <div className="profile-actions">
            <button className="btn-edit" onClick={() => navigate("/register/client?edit=true")}>
              Editar Perfil
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
