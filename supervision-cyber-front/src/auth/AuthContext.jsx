import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { connexion, deconnexion } from "../api/services.js";
import { definirJeton } from "../api/client.js";
import { INACTIVITE_MAX_MS } from "../api/config.js";

// Contexte partagé : qui est connecté et avec quel rôle.
const AuthContext = createContext(null);
const CLE = "session-supervision";

// sessionStorage : la session disparaît à la fermeture de l'onglet.
// Aucun mot de passe n'est jamais stocké (règle 3.1.4).
function lireSession() {
  try {
    return JSON.parse(sessionStorage.getItem(CLE));
  } catch {
    return null;
  }
}
function ecrireSession(session) {
  try {
    if (session) sessionStorage.setItem(CLE, JSON.stringify(session));
    else sessionStorage.removeItem(CLE);
  } catch {
    /* stockage indisponible : la session reste en mémoire */
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    const s = lireSession();
    if (s) definirJeton(s.jeton);
    return s;
  });
  const [messageSortie, setMessageSortie] = useState("");

  const seConnecter = async (identifiant, motDePasse, roleDemo) => {
    const rep = await connexion(identifiant, motDePasse, roleDemo);
    const nouvelle = { jeton: rep.jeton, utilisateur: rep.utilisateur };
    definirJeton(rep.jeton);
    ecrireSession(nouvelle);
    setSession(nouvelle);
    setMessageSortie("");
  };

  const seDeconnecter = useCallback(async (message = "") => {
    try {
      await deconnexion();
    } catch {
      /* déjà déconnecté côté serveur */
    }
    definirJeton(null);
    ecrireSession(null);
    setSession(null);
    setMessageSortie(message);
  }, []);

  // Le serveur a répondu 401 (jeton expiré) -> retour à la connexion
  useEffect(() => {
    const surExpiration = () => {
      definirJeton(null);
      ecrireSession(null);
      setSession(null);
      setMessageSortie("Votre session a expiré. Merci de vous reconnecter.");
    };
    window.addEventListener("session-expiree", surExpiration);
    return () => window.removeEventListener("session-expiree", surExpiration);
  }, []);

  // Déconnexion automatique après une période d'inactivité
  useEffect(() => {
    if (!session) return;
    let minuteur;
    const relancer = () => {
      clearTimeout(minuteur);
      minuteur = setTimeout(
        () => seDeconnecter("Vous avez été déconnecté après une période d'inactivité."),
        INACTIVITE_MAX_MS
      );
    };
    const evenements = ["mousemove", "keydown", "click", "scroll"];
    evenements.forEach((e) => window.addEventListener(e, relancer));
    relancer();
    return () => {
      clearTimeout(minuteur);
      evenements.forEach((e) => window.removeEventListener(e, relancer));
    };
  }, [session, seDeconnecter]);

  return (
    <AuthContext.Provider
      value={{ utilisateur: session?.utilisateur || null, seConnecter, seDeconnecter, messageSortie }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
