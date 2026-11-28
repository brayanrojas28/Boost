import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <main className="centered-page">
      <div className="ui-card centered-card" style={{ textAlign: "center" }}>
        <h1>Página no encontrada</h1>
        <p>La página que buscas no existe o fue movida.</p>
        <Link to="/" className="ui-btn ui-btn-primary">
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
