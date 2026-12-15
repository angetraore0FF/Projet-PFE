import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="page">
      <div className="carte vide">
        <h2>Page introuvable</h2>
        <Link to="/">Retour au tableau de bord</Link>
      </div>
    </div>
  );
}
