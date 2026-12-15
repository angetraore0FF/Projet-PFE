export const TYPES_ATTAQUE = {
  force_brute: "Force brute",
  scan_reseau: "Scan réseau",
  acces_non_autorise: "Accès non autorisé",
  autre: "Autre / inconnu",
};

export const STATUTS_INCIDENT = {
  nouveau: "Nouveau",
  en_cours: "En cours de traitement",
  resolu: "Résolu",
};

export const STATUTS_EQUIPEMENT = {
  actif: { libelle: "Actif", classe: "ok" },
  deconnecte: { libelle: "Déconnecté", classe: "ko" },
  en_attente: { libelle: "En attente", classe: "attente" },
  jamais_connecte: { libelle: "Jamais connecté", classe: "jamais" },
};

export const TYPES_EQUIPEMENT = {
  serveur: "Serveur",
  poste: "Poste de travail",
  reseau: "Équipement réseau",
};

// Sources de journaux collectées par le SIEM
export const SOURCES_JOURNAUX = {
  ids: "Sonde IDS",
  windows: "Agents Windows",
  linux: "Agents Linux",
  pare_feu: "Pare-feu",
  reseau: "Équipements réseau",
  annuaire: "Annuaire AD",
};

// Niveaux de journalisation (inspirés de syslog)
export const NIVEAUX_JOURNAUX = {
  info: { libelle: "Info", classe: "jamais" },
  avertissement: { libelle: "Avertissement", classe: "attente" },
  erreur: { libelle: "Erreur", classe: "ko" },
  critique: { libelle: "Critique", classe: "ko" },
};

export function formatHeure(iso) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export function formatDateCourte(iso) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
}

// "il y a 3 min", "il y a 2 h"…
export function depuis(iso) {
  if (!iso) return "jamais";
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return `il y a ${s} s`;
  if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
  return `il y a ${Math.round(s / 86400)} j`;
}
