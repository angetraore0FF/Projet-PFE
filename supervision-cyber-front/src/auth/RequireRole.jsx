import { Navigate } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";
import { peutAcceder } from "../utils/roles.js";

// Protège un écran : connexion obligatoire + rôle autorisé.
// (Confort d'affichage seulement : le back-end refait toujours la vérification.)
export default function RequireRole({ ecran, children }) {
  const { utilisateur } = useAuth();
  if (!utilisateur) return <Navigate to="/login" replace />;
  if (!peutAcceder(utilisateur.role, ecran)) {
    return (
      <div className="page">
        <div className="carte vide">
          <h2>Accès refusé</h2>
          <p>Votre profil ne permet pas d'afficher cet écran.</p>
        </div>
      </div>
    );
  }
  return children;
}
