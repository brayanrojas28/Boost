import "./Home.css";
import { useNavigate } from "react-router-dom";
import heroImage from "../../assets/images/imagenFront1.jpg"; 
import img2 from "../../assets/images/imagenFront2.jpg";
import ctaImage from "../../assets/images/imagenFront3.jpg";
export default function Home() {
  const navigate = useNavigate();

  const features = [
    { icon: "🌍", title: "Sesiones en línea", desc: "Conéctate con profesionales desde cualquier lugar" },
    { icon: "⏱️", title: "Flexibilidad de Horarios", desc: "Agenda sesiones que se adapten a tu vida" },
    { icon: "🔒", title: "Tus datos protegidos", desc: "Las contraseñas se guardan cifradas y tu información solo se usa dentro de la plataforma" },
    { icon: "💬", title: "Mensajes directos", desc: "Escribe al profesional o al equipo de BOOST desde la plataforma" },
  ];

  const benefits = [
    {
      icon: "✨",
      title: "Comodidad en tu Espacio",
      desc: "Recibe asesoría desde la comodidad de tu hogar, sin desplazamientos innecesarios. Ahorra tiempo y dinero."
    },
    {
      icon: "🎯",
      title: "Credenciales verificadas",
      desc: "Solo los profesionales cuya credencial fue revisada por el equipo de BOOST pueden recibir citas y publicar recursos."
    },
    {
      icon: "📱",
      title: "Seguridad desde el diseño",
      desc: "Autenticación con sesión segura, validación de datos y contraseñas cifradas."
    },
    {
      icon: "💡",
      title: "Seguimiento con actividades",
      desc: "Tu profesional puede asignarte actividades después de cada sesión para que avances entre citas."
    },
  ];

  return (
    <div className="home">

      {/* HERO CON IMAGEN DE FONDO OSCURECIDA */}
      <section
        className="hero"
        style={{
          backgroundImage: `url(${heroImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Overlay oscuro encima de la imagen */}
        <div className="hero-overlay" />

        <div className="hero-content">
          <h1>Transforma Tu Vida</h1>
          <p>Conecta con profesionales verificados y agenda tus sesiones en línea</p>
        </div>
      </section>

      {/* CARACTERÍSTICAS PRINCIPALES */}
      <section className="features-section">
        <div className="section-container">
          <h2>¿Por qué elegir servicios online?</h2>
          <div className="features-grid">
            {features.map((f, i) => (
              <div key={i} className="feature-card">
                <div className="feature-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* BENEFICIOS CON PANELES */}
      <section
        className="benefits-section"
        style={{
          backgroundImage: `url(${img2})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Overlay oscuro encima de la imagen */}
        <div className="benefits-overlay" />

        <div className="section-container">
          <h2>Servicios Online Funcionales y Efectivos</h2>
          <p className="section-intro">Descubre por qué nuestros servicios online son la mejor opción para tu bienestar</p>

          <div className="benefits-grid">
            {benefits.map((b, i) => (
              <div key={i} className="benefit-panel">
                <div className="panel-top">
                  <span className="panel-icon">{b.icon}</span>
                </div>
                <div className="panel-body">
                  <h3>{b.title}</h3>
                  <p>{b.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IMPACTO / MÉTRICAS */}
      <section className="impact-section">
        <div className="section-container">
          <h2>Así funciona BOOST</h2>

          <div className="impact-grid">
            <div className="impact-card">
              <h3>1</h3>
              <p>Crea tu cuenta como cliente o profesional</p>
            </div>
            <div className="impact-card">
              <h3>2</h3>
              <p>Explora profesionales verificados</p>
            </div>
            <div className="impact-card">
              <h3>3</h3>
              <p>Reserva una sesión en el horario que prefieras</p>
            </div>
            <div className="impact-card">
              <h3>4</h3>
              <p>Recibe actividades de seguimiento y recursos</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA FINAL */}
      <section
        className="final-cta"
        style={{
          backgroundImage: `url(${ctaImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="cta-overlay" />
        <div className="cta-content">
          <h2>¿Listo para comenzar?</h2>
          <p>Únete a nuestra comunidad de bienestar hoy mismo</p>
          <button className="btn-primary-large" onClick={() => navigate("/register")}>
            Registrarse Ahora
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <p>© 2026 BOOST | Transformando vidas, un paso a la vez</p>
      </footer>
    </div>
  );
}
