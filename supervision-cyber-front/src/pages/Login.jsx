import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { MODE_DEMO } from "../api/config.js";
import { LIBELLES_ROLES } from "../utils/roles.js";

// Écran de connexion avec le compte de l'annuaire d'entreprise.
// Le mot de passe est envoyé au back-end, qui le vérifie auprès de l'AD.
// Le front ne le stocke jamais.
export default function Login() {
  const { utilisateur, seConnecter, messageSortie } = useAuth();
  const [identifiant, setIdentifiant] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [roleDemo, setRoleDemo] = useState("administrateur");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  if (utilisateur) return <Navigate to="/" replace />;

  const valider = async (e) => {
    e.preventDefault();
    setErreur("");
    setEnvoi(true);
    try {
      await seConnecter(identifiant, motDePasse, MODE_DEMO ? roleDemo : undefined);
    } catch (err) {
      // Message générique : on ne dit pas si c'est l'identifiant ou le mot de passe
      setErreur(err.message);
      setMotDePasse("");
    } finally {
      setEnvoi(false);
    }
  };

  return (
    <div className="page-connexion">
      <form className="carte formulaire-connexion" onSubmit={valider}>
        <div className="logo grand">🛡 Supervision<span>Cyber</span></div>
        <p className="discret">Connectez-vous avec votre compte d'entreprise (annuaire Active Directory).</p>

        {messageSortie && <div className="etat info">{messageSortie}</div>}
        {erreur && <div className="etat erreur" role="alert">{erreur}</div>}

        <label>
          Identifiant
          <input value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} placeholder="prenom.nom" autoComplete="username" required autoFocus />
        </label>
        <label>
          Mot de passe
          <input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} autoComplete="current-password" required />
        </label>

        {MODE_DEMO && (
          <fieldset className="choix-role">
            <legend>Rôle simulé (démo uniquement)</legend>
            {Object.entries(LIBELLES_ROLES).map(([valeur, libelle]) => (
              <label key={valeur} className="radio">
                <input type="radio" name="role" value={valeur} checked={roleDemo === valeur} onChange={() => setRoleDemo(valeur)} />
                {libelle}
              </label>
            ))}
            <small className="discret">
              En production, le rôle est fourni par le groupe AD de l'utilisateur. Ici, tout mot de passe de 4 caractères
              ou plus est accepté ; 5 échecs verrouillent le compte 5 minutes.
            </small>
          </fieldset>
        )}

        <button className="bouton" type="submit" disabled={envoi}>
          {envoi ? "Connexion…" : "Se connecter"}
        </button>
      </form>
    </div>
  );
}
