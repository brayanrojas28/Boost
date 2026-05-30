import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import "./PublicProfessionalProfile.css";

export default function PublicProfessionalProfile() {
  const { id } = useParams();
  const [professional, setProfessional] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentUser, setCurrentUser] = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    const localToday = new Date(today.getTime() - (offset * 60 * 1000));
    return localToday.toISOString().split("T")[0];
  });
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [bookingMessage, setBookingMessage] = useState({ type: "", text: "" });

  const availableHours = [
    "08:00", "09:00", "10:00", "11:00", "12:00", 
    "13:00", "14:00", "15:00", "16:00", "17:00"
  ];

  useEffect(() => {
    const rawUser = localStorage.getItem("user");
    if (rawUser) {
      try {
        setCurrentUser(JSON.parse(rawUser));
      } catch (err) {
        console.error("Error al parsear currentUser:", err);
      }
    }
  }, []);

  const fetchProfessional = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/professionals/${id}`);
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Profesional no encontrado");
      }
      
      setProfessional(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointments = async () => {
    if (!id || !selectedDate) return;
    setLoadingAppointments(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:8080/api/appointments?idProfessional=${id}&date=${selectedDate}`, {
        headers: {
          "Authorization": token || ""
        }
      });
      const data = await res.json();
      if (res.ok) {
        setAppointments(data);
      } else {
        console.error("Error al obtener citas:", data.error);
      }
    } catch (err) {
      console.error("Error de conexión al obtener citas:", err);
    } finally {
      setLoadingAppointments(false);
    }
  };

  useEffect(() => {
    fetchProfessional();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    fetchAppointments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, selectedDate]);

  const handleContactProfessional = () => {
    // Aquí podrías implementar una función de contacto
    alert("Función de contacto próximamente disponible");
  };

  const handleBookSlot = async (time) => {
    if (!currentUser) {
      setBookingMessage({ type: "error", text: "Debes iniciar sesión para agendar una cita." });
      return;
    }
    setBookingMessage({ type: "", text: "" });
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:8080/api/appointments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": token || ""
        },
        body: JSON.stringify({
          idProfessional: id,
          date: selectedDate,
          time: time
        })
      });
      const data = await res.json();
      if (res.ok) {
        setBookingMessage({ type: "success", text: "¡Cita reservada correctamente!" });
        fetchAppointments(); // recargar citas
      } else {
        setBookingMessage({ type: "error", text: data.error || "Error al agendar la cita." });
      }
    } catch (err) {
      setBookingMessage({ type: "error", text: "Error de conexión con el servidor." });
    }
  };

  const handleCancelSlot = async (idAppointment) => {
    if (!window.confirm("¿Estás seguro de que deseas cancelar esta cita?")) {
      return;
    }
    setBookingMessage({ type: "", text: "" });
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:8080/api/appointments/${idAppointment}`, {
        method: "DELETE",
        headers: {
          "Authorization": token || ""
        }
      });
      const data = await res.json();
      if (res.ok) {
        setBookingMessage({ type: "success", text: "Cita cancelada con éxito." });
        fetchAppointments(); // recargar citas
      } else {
        setBookingMessage({ type: "error", text: data.error || "Error al cancelar la cita." });
      }
    } catch (err) {
      setBookingMessage({ type: "error", text: "Error de conexión con el servidor." });
    }
  };

  if (loading) {
    return (
      <div className="public-profile">
        <div className="profile-container">
          <div className="loading-container">
            <div className="spinner"></div>
            <p>Cargando perfil del profesional...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="public-profile">
        <div className="profile-container">
          <div className="error-container">
            <h2>Profesional no encontrado</h2>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!professional) {
    return null;
  }

  return (
    <div className="public-profile">
      <div className="profile-container" style={{ paddingTop: "1.5rem" }}>
        <div className="profile-header">
          <div className="profile-image-section">
            {professional.profileImage ? (
              <img 
                src={`http://localhost:8080/uploads/${professional.profileImage}`} 
                alt={`${professional.fullName} - Perfil`}
                className="profile-avatar"
              />
            ) : (
              <div className="profile-placeholder">
                <span>👤</span>
              </div>
            )}
          </div>

          <div className="profile-info-section">
            <h1>{professional.fullName}</h1>
            <div className="profession-badge-large">
              <span>{professional.profession}</span>
            </div>
            <div className="experience-badge">
              <span>{professional.experience} años de experiencia</span>
            </div>
          </div>
        </div>

        <div className="profile-content">
          <div className="profile-main">
            <div className="info-card">
              <h2>Información de Contacto</h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Ciudad:</span>
                  <span className="info-value">{professional.city}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Teléfono:</span>
                  <span className="info-value">{professional.phoneNumber}</span>
                </div>
                {professional.address && (
                  <div className="info-item full-width">
                    <span className="info-label">Dirección:</span>
                    <span className="info-value">{professional.address}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="info-card">
              <h2>Información Profesional</h2>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">Licencia:</span>
                  <span className="info-value">{professional.professionalLicense}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Edad:</span>
                  <span className="info-value">
                    {professional.birthDate ? 
                      `${new Date().getFullYear() - new Date(professional.birthDate).getFullYear()} años` 
                      : "No especificada"}
                  </span>
                </div>
              </div>
            </div>

            {professional.bio && (
              <div className="info-card full-width">
                <h2>Biografía</h2>
                <div className="bio-content">
                  <p>{professional.bio}</p>
                </div>
              </div>
            )}

            {/* Widget de Agendamiento de Citas */}
            <div className="info-card full-width appointment-scheduler-card">
              <h2>Agendar Cita</h2>
              <p className="scheduler-intro">Selecciona un día y un horario disponible para agendar tu cita con este profesional.</p>
              
              <div className="scheduler-control">
                <div className="date-picker-container">
                  <label htmlFor="appt-date" className="date-picker-label">Fecha de la cita:</label>
                  <input 
                    type="date" 
                    id="appt-date" 
                    value={selectedDate} 
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setBookingMessage({ type: "", text: "" });
                    }} 
                    min={(() => {
                      const today = new Date();
                      const offset = today.getTimezoneOffset();
                      const localToday = new Date(today.getTime() - (offset * 60 * 1000));
                      return localToday.toISOString().split("T")[0];
                    })()}
                    className="date-picker-input"
                  />
                </div>
              </div>

              {bookingMessage.text && (
                <div className={`booking-message ${bookingMessage.type === "success" ? "msg-success" : "msg-error"}`}>
                  {bookingMessage.text}
                </div>
              )}

              {loadingAppointments ? (
                <div className="scheduler-loading">
                  <div className="spinner-small"></div>
                  <p>Cargando horarios...</p>
                </div>
              ) : (
                <div className="slots-grid">
                  {availableHours.map((hour) => {
                    const apt = appointments.find(a => a.time === hour);
                    
                    if (apt) {
                      const isCurrentUserClient = currentUser && apt.idClient === currentUser.id;
                      const isCurrentUserProfessional = currentUser && currentUser.id === parseInt(id);
                      
                      if (isCurrentUserClient) {
                        return (
                          <div key={hour} className="slot-item slot-user-booked">
                            <span className="slot-time">{hour}</span>
                            <span className="slot-status">Reservada por ti</span>
                            <button onClick={() => handleCancelSlot(apt.idAppointment)} className="btn-cancel-appt">
                              Cancelar
                            </button>
                          </div>
                        );
                      } else if (isCurrentUserProfessional) {
                        return (
                          <div key={hour} className="slot-item slot-professional-booked">
                            <span className="slot-time">{hour}</span>
                            <span className="slot-status-client">Reservado: {apt.clientName || "Cliente"}</span>
                            <button onClick={() => handleCancelSlot(apt.idAppointment)} className="btn-cancel-appt-prof">
                              Cancelar Cita
                            </button>
                          </div>
                        );
                      } else {
                        return (
                          <div key={hour} className="slot-item slot-booked">
                            <span className="slot-time">{hour}</span>
                            <span className="slot-status">No disponible</span>
                          </div>
                        );
                      }
                    } else {
                      const isCurrentUserProfessional = currentUser && currentUser.id === parseInt(id);
                      
                      return (
                        <div key={hour} className="slot-item slot-available">
                          <span className="slot-time">{hour}</span>
                          {isCurrentUserProfessional ? (
                            <span className="slot-status-avail">Disponible</span>
                          ) : (
                            <button onClick={() => handleBookSlot(hour)} className="btn-book-slot-action">
                              Reservar
                            </button>
                          )}
                        </div>
                      );
                    }
                  })}
                </div>
              )}
            </div>

            <div className="skills-section">
              {professional.languages && professional.languages.length > 0 && (
                <div className="info-card">
                  <h2>Idiomas</h2>
                  <div className="skills-grid">
                    {professional.languages.map((language, index) => (
                      <span key={index} className="skill-tag language-tag">
                        {language}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {professional.softSkills && professional.softSkills.length > 0 && (
                <div className="info-card">
                  <h2>Habilidades y Competencias</h2>
                  <div className="skills-grid">
                    {professional.softSkills.map((skill, index) => (
                      <span key={index} className="skill-tag skill-tag">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="profile-actions">
          <button onClick={handleContactProfessional} className="btn-contact">
            Contactar Profesional
          </button>
        </div>
      </div>
    </div>
  );
}
