// ---------------------------------------------------------------
//  SEUL ENDROIT À MODIFIER POUR BRANCHER LE VRAI BACK-END
// ---------------------------------------------------------------
// L'URL est lue dans le fichier .env (VITE_API_URL=...).
// Si elle est vide, l'application utilise les données simulées
// du dossier api/mock (mode démo).
export const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export const MODE_DEMO = API_URL === "";

// Fréquences de rafraîchissement (quasi temps réel, cf. 2.1)
export const RAFRAICHISSEMENT_ALERTES_MS = 15000;
export const RAFRAICHISSEMENT_PAGES_MS = 30000;

// Déconnexion automatique après inactivité (règle 3.1.4)
export const INACTIVITE_MAX_MS = 15 * 60 * 1000;
