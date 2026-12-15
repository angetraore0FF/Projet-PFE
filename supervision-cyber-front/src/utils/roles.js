// Rôles fournis par l'annuaire d'entreprise (AD), cf. cahier des charges 3.1.3
export const ROLES = {
  ADMIN: "administrateur",
  ANALYSTE: "analyste",
  UTILISATEUR: "utilisateur",
};

export const LIBELLES_ROLES = {
  administrateur: "Administrateur",
  analyste: "Analyste",
  utilisateur: "Utilisateur autorisé",
};

// Quels rôles peuvent ouvrir quel écran (tableau 2.1 du cahier des charges).
// ATTENTION : c'est uniquement de l'affichage. Le back-end doit refaire
// la même vérification à chaque requête (règle 3.1.4).
export const ACCES_ECRANS = {
  dashboard: [ROLES.ADMIN, ROLES.ANALYSTE, ROLES.UTILISATEUR],
  equipements: [ROLES.ADMIN, ROLES.ANALYSTE],
  incidents: [ROLES.ADMIN, ROLES.ANALYSTE],
  journaux: [ROLES.ADMIN, ROLES.ANALYSTE],
  administration: [ROLES.ADMIN],
};

export function peutAcceder(role, ecran) {
  return (ACCES_ECRANS[ecran] || []).includes(role);
}

// Éléments du menu latéral : on n'affiche que ceux autorisés pour le rôle.
export const MENU = [
  { ecran: "dashboard", chemin: "/", libelle: "Tableau de bord", icone: "▦" },
  { ecran: "equipements", chemin: "/equipements", libelle: "Équipements", icone: "🖧" },
  { ecran: "incidents", chemin: "/incidents", libelle: "Journal des incidents", icone: "⚠" },
  { ecran: "journaux", chemin: "/journaux", libelle: "Analyse des journaux", icone: "☰" },
  { ecran: "administration", chemin: "/administration", libelle: "Administration", icone: "⚙" },
];
