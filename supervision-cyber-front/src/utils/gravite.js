// Échelle de gravité (cahier des charges 3.5, seuils CVSS v3)
//   0,1 – 3,9  Faible   |  4,0 – 6,9  Moyenne
//   7,0 – 8,9  Élevée   |  9,0 – 10   Critique
export const NIVEAUX = ["faible", "moyenne", "elevee", "critique"];

export const GRAVITE = {
  faible: { libelle: "Faible", couleur: "#0aac23", texte: "#ffffff", icone: "●" },
  moyenne: { libelle: "Moyenne", couleur: "#fbb315", texte: "#0b0b0b", icone: "▲" },
  elevee: { libelle: "Élevée", couleur: "#f18a59", texte: "#0b0b0b", icone: "◆" },
  critique: { libelle: "Critique", couleur: "#dc3c3d", texte: "#ffffff", icone: "✖" },
};

export function niveauDepuisScore(score) {
  if (score >= 9) return "critique";
  if (score >= 7) return "elevee";
  if (score >= 4) return "moyenne";
  return "faible";
}

// Une notification est affichée pour ces niveaux (exigence 2.1)
export function estAlerteImportante(niveau) {
  return niveau === "elevee" || niveau === "critique";
}

// Grille de notation inspirée du CVSS (total sur 10)
export const CRITERES = [
  { cle: "impact", libelle: "Impact de l'attaque", max: 4 },
  { cle: "criticite", libelle: "Criticité de l'équipement", max: 2 },
  { cle: "reussite", libelle: "Réussite de l'attaque", max: 2 },
  { cle: "repetition", libelle: "Répétition de l'attaque", max: 1 },
  { cle: "etendue", libelle: "Étendue de l'attaque", max: 1 },
];
