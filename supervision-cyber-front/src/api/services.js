// Toutes les routes de l'API utilisées par le front-end.
// Le contrat détaillé (formats JSON) est décrit dans le README.
import { requete } from "./client.js";

const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => {
    if (v !== "" && v !== undefined && v !== null) p.append(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : "";
};

// --- Authentification (annuaire d'entreprise, vérifiée par le back-end)
export const connexion = (identifiant, motDePasse, roleDemo) =>
  requete("POST", "/api/auth/login", { identifiant, mot_de_passe: motDePasse, role_demo: roleDemo });
export const deconnexion = () => requete("POST", "/api/auth/logout");

// --- Tableau de bord
export const getTableauDeBord = (periode = "7j") => requete("GET", "/api/dashboard" + qs({ periode }));

// --- Équipements (état remonté par le SIEM)
export const getEquipements = () => requete("GET", "/api/equipements");

// --- Incidents
export const getIncidents = (filtres) => requete("GET", "/api/incidents" + qs(filtres));
export const getIncident = (id) => requete("GET", `/api/incidents/${encodeURIComponent(id)}`);
export const changerStatutIncident = (id, statut) =>
  requete("PATCH", `/api/incidents/${encodeURIComponent(id)}`, { statut });

// --- Journaux (logs collectés par le SIEM : IDS, Windows, Linux, pare-feu, réseau, AD)
export const getJournaux = (filtres) => requete("GET", "/api/journaux" + qs(filtres));

// --- Alertes (nouveaux incidents élevés / critiques depuis une date)
export const getAlertes = (depuis) => requete("GET", "/api/alertes" + qs({ depuis }));

// --- Administration (rôle administrateur uniquement)
export const getParametres = () => requete("GET", "/api/admin/parametres");
export const majParametres = (parametres) => requete("PUT", "/api/admin/parametres", parametres);
export const getJournalAudit = () => requete("GET", "/api/admin/audit");
export const getUtilisateurs = () => requete("GET", "/api/admin/utilisateurs");
export const ajouterUtilisateur = (u) => requete("POST", "/api/admin/utilisateurs", u);
export const modifierUtilisateur = (identifiant, role) =>
  requete("PUT", `/api/admin/utilisateurs/${encodeURIComponent(identifiant)}`, { role });
export const retirerUtilisateur = (identifiant) =>
  requete("DELETE", `/api/admin/utilisateurs/${encodeURIComponent(identifiant)}`);
