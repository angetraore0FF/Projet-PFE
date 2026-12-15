// ------------------------------------------------------------------
//  FAUX SERVEUR (mode démo)
//  Reçoit les mêmes requêtes que le vrai back-end (méthode + chemin + corps)
//  et répond avec les mêmes formats JSON. Il imite aussi les contrôles
//  que le back-end devra faire : jeton de session, droits par rôle,
//  verrouillage après plusieurs échecs, journal d'audit.
//  À supprimer quand le vrai back-end sera prêt.
// ------------------------------------------------------------------
import { equipements, genererHistorique, creerIncident, choisir } from "./donnees.js";
import { genererJournaux, lignesIncident, statistiques } from "./journaux.js";

const incidents = genererHistorique();
const journaux = genererJournaux(incidents);
const sessions = {}; // jeton -> utilisateur
const echecs = {}; // identifiant -> { nb, jusqua }
let dernierIncidentSimule = Date.now();

const parametres = {
  seuils: {
    force_brute_tentatives: 5,
    force_brute_fenetre_s: 60,
    scan_ports: 20,
    scan_fenetre_s: 120,
    acces_refuses: 3,
    deconnexion_delai_min: 5,
    confiance_ia_min: 0.6,
  },
  destinataires: [
    { email: "soc@entreprise.local", niveau_min: "elevee" },
    { email: "rssi@entreprise.local", niveau_min: "critique" },
  ],
};

// Comptes de l'annuaire autorisés dans le logiciel (gestion des accès, 3.1.2)
let utilisateurs = [
  { identifiant: "a.traore", nom: "Ange Traoré", role: "administrateur", groupe_ad: "GG_Supervision_Admins" },
  { identifiant: "b.guehi", nom: "Betty Guehi", role: "analyste", groupe_ad: "GG_Supervision_Analystes" },
  { identifiant: "m.alliligali", nom: "Mahmoudath Alli Ligali", role: "analyste", groupe_ad: "GG_Supervision_Analystes" },
  { identifiant: "s.dziengue", nom: "Splendide Dziengue", role: "administrateur", groupe_ad: "GG_Supervision_Admins" },
  { identifiant: "direction", nom: "Compte direction", role: "utilisateur", groupe_ad: "GG_Supervision_Lecteurs" },
];

// Chaque rôle correspond à un groupe de l'annuaire (partie AD)
const GROUPES_AD = {
  administrateur: "GG_Supervision_Admins",
  analyste: "GG_Supervision_Analystes",
  utilisateur: "GG_Supervision_Lecteurs",
};

const audit = [];
function journaliser(utilisateur, action, resultat = "succès") {
  audit.unshift({ date: new Date().toISOString(), utilisateur, action, ip: "192.168.30.42", resultat });
}
journaliser("a.traore", "Connexion", "succès");
journaliser("inconnu", "Connexion", "échec");
journaliser("a.traore", "Modification des seuils d'alerte", "succès");

const DROITS = {
  "/api/equipements": ["administrateur", "analyste"],
  "/api/incidents": ["administrateur", "analyste"],
  "/api/alertes": ["administrateur", "analyste"],
  "/api/journaux": ["administrateur", "analyste"],
  "/api/admin": ["administrateur"],
};

const pause = () => new Promise((r) => setTimeout(r, 150 + Math.random() * 250));
const ok = (data, status = 200) => ({ status, data });
const erreur = (status, message) => ({ status, data: { message } });
const resume = ({ evenements, recommandations, criteres, ...reste }) => reste;

export async function mockRequest(methode, chemin, corps, jeton) {
  await pause();
  const url = new URL(chemin, "http://mock");
  const p = url.pathname;
  const q = Object.fromEntries(url.searchParams);

  // ----------------------------------------------------- Authentification
  if (methode === "POST" && p === "/api/auth/login") {
    const id = (corps?.identifiant || "").trim().toLowerCase();
    const e = echecs[id];
    if (e && e.jusqua > Date.now()) {
      journaliser(id, "Connexion (compte verrouillé)", "échec");
      return erreur(423, "Trop de tentatives. Réessayez dans quelques minutes.");
    }
    // Démo : tout mot de passe de 4 caractères ou plus est accepté.
    // Le vrai back-end vérifiera l'identité auprès de l'annuaire (LDAP/AD).
    if (!id || (corps?.mot_de_passe || "").length < 4) {
      const nb = (e?.nb || 0) + 1;
      echecs[id] = { nb, jusqua: nb >= 5 ? Date.now() + 5 * 60000 : 0 };
      journaliser(id || "inconnu", "Connexion", "échec");
      return erreur(401, "Identifiants invalides ou accès non autorisé.");
    }
    delete echecs[id];
    const connu = utilisateurs.find((u) => u.identifiant === id);
    const utilisateur = {
      identifiant: id,
      nom: connu?.nom || id,
      role: corps.role_demo || connu?.role || "utilisateur",
    };
    const nouveauJeton = "demo-" + Math.random().toString(36).slice(2);
    sessions[nouveauJeton] = utilisateur;
    journaliser(id, "Connexion");
    return ok({ jeton: nouveauJeton, utilisateur, expire_dans_s: 900 });
  }

  const moi = sessions[jeton];
  if (!moi) return erreur(401, "Session expirée.");

  if (methode === "POST" && p === "/api/auth/logout") {
    journaliser(moi.identifiant, "Déconnexion");
    delete sessions[jeton];
    return ok(null, 204);
  }

  // ------------------------------------------- Contrôle des droits par rôle
  const regle = Object.keys(DROITS).find((prefixe) => p.startsWith(prefixe));
  if (regle && !DROITS[regle].includes(moi.role)) {
    journaliser(moi.identifiant, `Accès refusé à ${p}`, "échec");
    return erreur(403, "Accès refusé.");
  }

  // ------------------------------------------------------- Tableau de bord
  if (methode === "GET" && p === "/api/dashboard") {
    const actifs = incidents.filter((i) => i.statut !== "resolu");
    const par = { faible: 0, moyenne: 0, elevee: 0, critique: 0 };
    actifs.forEach((i) => par[i.niveau]++);

    // Évolution : 24 tranches d'une heure, ou 7 tranches d'un jour
    const sur24h = q.periode === "24h";
    const pas = sur24h ? 3600000 : 86400000;
    const nb = sur24h ? 24 : 7;
    const fin = new Date();
    if (sur24h) fin.setMinutes(60, 0, 0); else { fin.setHours(24, 0, 0, 0); }
    const evolution = Array.from({ length: nb }, (_, k) => {
      const debut = new Date(fin.getTime() - (nb - k) * pas);
      const ligne = { debut: debut.toISOString(), faible: 0, moyenne: 0, elevee: 0, critique: 0 };
      incidents
        .filter((i) => new Date(i.date) >= debut && new Date(i.date) < new Date(debut.getTime() + pas))
        .forEach((i) => ligne[i.niveau]++);
      return ligne;
    });

    const recents = incidents.filter((i) => Date.now() - new Date(i.date) < 7 * 86400000);
    const delai = recents.reduce((t, i) => t + i.delai_detection_s, 0) / (recents.length || 1);
    const parType = {};
    incidents.forEach((i) => (parType[i.type_attaque] = (parType[i.type_attaque] || 0) + 1));
    const ilYa = (s) => new Date(Date.now() - s * 1000).toISOString();

    return ok({
      incidents_actifs_par_gravite: par,
      incidents_par_type: parType,
      equipements: {
        en_ligne: equipements.filter((e) => e.statut === "actif").length,
        hors_ligne: equipements.filter((e) => e.statut !== "actif").length,
        total: equipements.length,
      },
      delai_moyen_detection_s: Math.round(delai * 10) / 10,
      collecte: [
        { nom: "IDS Suricata", statut: "actif", derniere_reception: ilYa(3) },
        { nom: "SIEM Wazuh", statut: "actif", derniere_reception: ilYa(8) },
      ],
      derniers_incidents: incidents.slice(0, 8).map(resume),
      evolution,
    });
  }

  // ------------------------------------------------------------ Équipements
  if (methode === "GET" && p === "/api/equipements") {
    return ok({ siem_disponible: true, derniere_mise_a_jour: new Date().toISOString(), equipements });
  }

  // -------------------------------------------------------------- Incidents
  if (methode === "GET" && p === "/api/incidents") {
    let liste = incidents;
    if (q.du) liste = liste.filter((i) => i.date >= new Date(q.du).toISOString());
    if (q.au) liste = liste.filter((i) => i.date <= new Date(q.au + "T23:59:59").toISOString());
    if (q.niveau) liste = liste.filter((i) => i.niveau === q.niveau);
    if (q.statut === "actifs") liste = liste.filter((i) => i.statut !== "resolu");
    else if (q.statut) liste = liste.filter((i) => i.statut === q.statut);
    if (q.type) liste = liste.filter((i) => i.type_attaque === q.type);
    if (q.ip_source) liste = liste.filter((i) => i.source.ip.includes(q.ip_source));
    if (q.equipement) liste = liste.filter((i) => i.cible.equipement_id === q.equipement);
    return ok({ total: liste.length, incidents: liste.map(resume) });
  }

  const matchIncident = p.match(/^\/api\/incidents\/([^/]+)$/);
  if (matchIncident) {
    const incident = incidents.find((i) => i.id === decodeURIComponent(matchIncident[1]));
    if (!incident) return erreur(404, "Incident introuvable.");
    if (methode === "GET") return ok(incident);
    if (methode === "PATCH") {
      incident.statut = corps.statut;
      journaliser(moi.identifiant, `Statut de ${incident.id} → ${corps.statut}`);
      return ok(incident);
    }
  }

  // --------------------------------------------------------------- Journaux
  if (methode === "GET" && p === "/api/journaux") {
    const heures = Number(q.periode) || 24;
    const depuis = new Date(Date.now() - heures * 3600000).toISOString();
    const periode = journaux.filter((l) => l.date >= depuis);
    // Les statistiques portent sur toute la période ; la liste suit tous les filtres
    let liste = periode;
    if (q.source) liste = liste.filter((l) => l.source === q.source);
    if (q.niveau) liste = liste.filter((l) => l.niveau === q.niveau);
    if (q.equipement) liste = liste.filter((l) => l.equipement.id === q.equipement);
    if (q.suspects === "true") liste = liste.filter((l) => l.suspect);
    if (q.recherche) {
      const r = q.recherche.toLowerCase();
      liste = liste.filter((l) => (l.message + l.brut + (l.ip_source || "") + (l.utilisateur || "")).toLowerCase().includes(r));
    }
    const limite = Number(q.limite) || 100;
    return ok({ statistiques: statistiques(periode, heures), total: liste.length, entrees: liste.slice(0, limite) });
  }

  // ---------------------------------------------------------------- Alertes
  // Pour la démo, un nouvel incident est "détecté" toutes les ~40 secondes.
  if (methode === "GET" && p === "/api/alertes") {
    if (Date.now() - dernierIncidentSimule > 40000) {
      dernierIncidentSimule = Date.now();
      const nouveau = creerIncident(choisir(["force_brute", "scan_reseau", "acces_non_autorise"]), new Date().toISOString());
      if (nouveau.score < 7) {
        // on force une gravité élevée une fois sur deux pour montrer les notifications
        if (Math.random() < 0.5) { nouveau.criteres.impact = 4; nouveau.criteres.criticite = 2; nouveau.criteres.repetition = 1; }
        nouveau.score = Object.values(nouveau.criteres).reduce((a, b) => a + b, 0);
        nouveau.niveau = nouveau.score >= 9 ? "critique" : nouveau.score >= 7 ? "elevee" : nouveau.score >= 4 ? "moyenne" : "faible";
      }
      incidents.unshift(nouveau);
      journaux.unshift(...lignesIncident(nouveau).reverse());
    }
    const depuis = q.depuis || new Date(0).toISOString();
    const alertes = incidents
      .filter((i) => i.date > depuis && (i.niveau === "elevee" || i.niveau === "critique"))
      .map(resume);
    return ok({ alertes });
  }

  // --------------------------------------------------------- Administration
  if (p === "/api/admin/parametres") {
    if (methode === "GET") return ok(parametres);
    if (methode === "PUT") {
      Object.assign(parametres, corps);
      journaliser(moi.identifiant, "Modification des paramètres d'alerte");
      return ok(parametres);
    }
  }
  if (methode === "GET" && p === "/api/admin/audit") return ok({ entrees: audit });

  if (p === "/api/admin/utilisateurs") {
    if (methode === "GET") return ok({ utilisateurs });
    if (methode === "POST") {
      if (utilisateurs.some((u) => u.identifiant === corps.identifiant)) return erreur(409, "Cet utilisateur a déjà un accès.");
      const u = { identifiant: corps.identifiant, nom: corps.nom || corps.identifiant, role: corps.role, groupe_ad: GROUPES_AD[corps.role] };
      utilisateurs = [...utilisateurs, u];
      journaliser(moi.identifiant, `Accès accordé à ${u.identifiant} (${u.role})`);
      return ok(u, 201);
    }
  }
  const matchUser = p.match(/^\/api\/admin\/utilisateurs\/([^/]+)$/);
  if (matchUser) {
    const id = decodeURIComponent(matchUser[1]);
    if (methode === "PUT") {
      utilisateurs = utilisateurs.map((u) => (u.identifiant === id ? { ...u, role: corps.role, groupe_ad: GROUPES_AD[corps.role] } : u));
      journaliser(moi.identifiant, `Profil de ${id} modifié → ${corps.role}`);
      return ok(utilisateurs.find((u) => u.identifiant === id));
    }
    if (methode === "DELETE") {
      utilisateurs = utilisateurs.filter((u) => u.identifiant !== id);
      journaliser(moi.identifiant, `Accès retiré à ${id}`);
      return ok(null, 204);
    }
  }

  return erreur(404, "Route inconnue : " + methode + " " + p);
}
