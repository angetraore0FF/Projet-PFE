// Données simulées réalistes pour la démo (aucune donnée réelle).
// Les adresses externes utilisées sont des plages de documentation (RFC 5737).

// Générateur pseudo-aléatoire "à graine" : les mêmes données à chaque lancement.
let graine = 42;
export function hasard() {
  graine = (graine * 16807) % 2147483647;
  return (graine - 1) / 2147483646;
}
export const choisir = (liste) => liste[Math.floor(hasard() * liste.length)];
export const entre = (min, max) => min + Math.floor(hasard() * (max - min + 1));

const minutes = (n) => new Date(Date.now() - n * 60000).toISOString();

// ---------------------------------------------------------------- Équipements
// criticite : 0 (poste), 1 (serveur standard), 2 (serveur sensible / DC)
export const equipements = [
  { id: "eq-01", nom: "SRV-AD01", type: "serveur", ip: "192.168.10.10", os: "Windows Server 2022", role: "Contrôleur de domaine", criticite: 2, statut: "actif", dernier_signal: minutes(0.5), version_agent: "4.9.2" },
  { id: "eq-02", nom: "SRV-AD02", type: "serveur", ip: "192.168.10.11", os: "Windows Server 2022", role: "Contrôleur de domaine secondaire", criticite: 2, statut: "actif", dernier_signal: minutes(1), version_agent: "4.9.2" },
  { id: "eq-03", nom: "SRV-WEB01", type: "serveur", ip: "192.168.20.15", os: "Debian 12", role: "Serveur web (intranet)", criticite: 1, statut: "actif", dernier_signal: minutes(0.3), version_agent: "4.9.2" },
  { id: "eq-04", nom: "SRV-FICHIERS", type: "serveur", ip: "192.168.10.20", os: "Windows Server 2019", role: "Serveur de fichiers", criticite: 2, statut: "actif", dernier_signal: minutes(0.8), version_agent: "4.9.1" },
  { id: "eq-05", nom: "SRV-MAIL", type: "serveur", ip: "192.168.20.25", os: "Ubuntu 24.04", role: "Messagerie", criticite: 1, statut: "deconnecte", dernier_signal: minutes(47), version_agent: "4.8.0" },
  { id: "eq-06", nom: "SRV-BDD", type: "serveur", ip: "192.168.10.30", os: "Rocky Linux 9", role: "Base de données", criticite: 2, statut: "actif", dernier_signal: minutes(0.2), version_agent: "4.9.2" },
  { id: "eq-07", nom: "PC-COMPTA-01", type: "poste", ip: "192.168.30.101", os: "Windows 11", role: "Poste comptabilité", criticite: 0, statut: "actif", dernier_signal: minutes(2), version_agent: "4.9.2" },
  { id: "eq-08", nom: "PC-COMPTA-02", type: "poste", ip: "192.168.30.102", os: "Windows 11", role: "Poste comptabilité", criticite: 0, statut: "deconnecte", dernier_signal: minutes(260), version_agent: "4.9.2" },
  { id: "eq-09", nom: "PC-RH-01", type: "poste", ip: "192.168.30.110", os: "Windows 11", role: "Poste ressources humaines", criticite: 0, statut: "actif", dernier_signal: minutes(1.5), version_agent: "4.9.2" },
  { id: "eq-10", nom: "PC-DIR-01", type: "poste", ip: "192.168.30.120", os: "Windows 11", role: "Poste direction", criticite: 1, statut: "actif", dernier_signal: minutes(3), version_agent: "4.9.2" },
  { id: "eq-11", nom: "PC-STAGIAIRE", type: "poste", ip: "192.168.30.150", os: "Windows 10", role: "Poste stagiaire", criticite: 0, statut: "en_attente", dernier_signal: minutes(12), version_agent: "4.7.5" },
  { id: "eq-12", nom: "PC-ACCUEIL", type: "poste", ip: "192.168.30.160", os: "Windows 11", role: "Poste accueil", criticite: 0, statut: "jamais_connecte", dernier_signal: null, version_agent: "4.9.2" },
  { id: "eq-13", nom: "SW-CORE-01", type: "reseau", ip: "192.168.1.2", os: "Cisco IOS", role: "Commutateur principal", criticite: 2, statut: "actif", dernier_signal: minutes(0.4), version_agent: "syslog" },
  { id: "eq-14", nom: "RT-EDGE-01", type: "reseau", ip: "192.168.1.1", os: "Cisco IOS XE", role: "Routeur d'accès Internet", criticite: 2, statut: "actif", dernier_signal: minutes(0.6), version_agent: "syslog" },
  { id: "eq-15", nom: "FW-01", type: "reseau", ip: "192.168.1.254", os: "pfSense 2.7", role: "Pare-feu périmétrique", criticite: 2, statut: "actif", dernier_signal: minutes(0.2), version_agent: "syslog" },
  { id: "eq-16", nom: "AP-WIFI-02", type: "reseau", ip: "192.168.1.32", os: "UniFi", role: "Borne Wi-Fi étage 2", criticite: 0, statut: "deconnecte", dernier_signal: minutes(95), version_agent: "syslog" },
];

// --------------------------------------------------------- Recommandations (3.6)
// {ip}, {compte}, {equipement} sont remplacés par le contexte de l'incident.
export const baseRecommandations = {
  force_brute: {
    immediates: ["Bloquer l'adresse IP source {ip} au pare-feu.", "Verrouiller ou placer sous surveillance le compte ciblé « {compte} »."],
    correctives: ["Réinitialiser le mot de passe du compte « {compte} » s'il y a un doute.", "Limiter le nombre de tentatives de connexion sur {equipement}."],
    preventives: ["Activer l'authentification multifacteur.", "Imposer des mots de passe robustes (stratégie de mots de passe AD).", "Restreindre l'accès au service par adresse IP."],
  },
  scan_reseau: {
    immediates: ["Bloquer l'adresse IP source {ip}.", "Vérifier les ports ouverts exposés sur {equipement}."],
    correctives: ["Fermer les services inutiles détectés pendant le scan.", "Renforcer les règles du pare-feu."],
    preventives: ["Segmenter le réseau (VLAN par usage).", "Planifier des audits réguliers des ports exposés."],
  },
  acces_non_autorise: {
    immediates: ["Désactiver ou isoler le compte « {compte} ».", "Contacter l'utilisateur pour vérification."],
    correctives: ["Revoir les droits d'accès du compte (principe du moindre privilège).", "Vérifier les journaux d'accès récents de {equipement}."],
    preventives: ["Sensibiliser les utilisateurs aux bonnes pratiques.", "Surveiller les connexions inhabituelles (horaires, provenance)."],
  },
  autre: {
    immediates: ["Analyser manuellement les événements bruts de l'incident.", "Vérifier l'état de {equipement}."],
    correctives: ["Qualifier l'incident et corriger la cause identifiée."],
    preventives: ["Ajouter une règle de détection si le comportement se répète."],
  },
};

// ------------------------------------------------------------ Scénarios d'attaque
const IP_EXTERNES = ["203.0.113.45", "198.51.100.23", "203.0.113.178", "198.51.100.77", "192.0.2.14"];
const IP_INTERNES = ["192.168.30.150", "192.168.30.102", "192.168.30.110"];
const COMPTES = ["administrateur", "j.martin", "svc_backup", "s.dupont", "admin.local", "compta01"];

const SCENARIOS = {
  force_brute: () => {
    const cible = choisir(equipements.filter((e) => e.type === "serveur"));
    const service = choisir([{ port: 22, nom: "SSH" }, { port: 3389, nom: "RDP" }, { port: 443, nom: "Interface web (HTTPS)" }]);
    const nb = entre(8, 120);
    return {
      titre: `Possible force brute ${service.nom}`,
      source: { ip: choisir(IP_EXTERNES), description: "Machine extérieure non identifiée" },
      cible, port: service.port, service: service.nom, nb, comptes: [choisir(COMPTES)],
      signature: `ET SCAN Potential ${service.nom} Brute Force`,
      justification: `${nb} échecs de connexion ${service.nom} depuis la même adresse en moins de 60 secondes`,
    };
  },
  scan_reseau: () => {
    const cible = choisir(equipements.filter((e) => e.type !== "poste"));
    const nb = entre(40, 900);
    return {
      titre: "Scan de ports détecté",
      source: { ip: choisir(IP_EXTERNES), description: "Machine extérieure non identifiée" },
      cible, port: null, service: "Multiples ports", nb, comptes: [],
      signature: "ET SCAN Nmap Scripting Engine / SYN scan",
      justification: `${nb} connexions vers des ports différents depuis la même source en 2 minutes`,
    };
  },
  acces_non_autorise: () => {
    const cible = choisir(equipements.filter((e) => e.criticite === 2 && e.type === "serveur"));
    const nb = entre(3, 25);
    return {
      titre: "Tentative d'accès à une ressource non autorisée",
      source: { ip: choisir(IP_INTERNES), description: "Poste interne" },
      cible, port: 445, service: "SMB (partage réseau)", nb, comptes: [choisir(COMPTES)],
      signature: "AD 4625/5145 – Accès refusé répété",
      justification: `${nb} refus d'accès sur un partage protégé avec un compte non habilité`,
    };
  },
  autre: () => {
    const cible = choisir(equipements);
    return {
      titre: "Comportement inhabituel non classé",
      source: { ip: choisir([...IP_EXTERNES, ...IP_INTERNES]), description: "Origine à confirmer" },
      cible, port: entre(1024, 65000), service: "Inconnu", nb: entre(2, 15), comptes: [],
      signature: "ET POLICY Unusual outbound traffic",
      justification: "Les événements ne correspondent clairement à aucun type connu",
    };
  },
};

// Grille de gravité inspirée du CVSS (3.5)
function noter(type, s) {
  const impactBase = { force_brute: 2, scan_reseau: 1, acces_non_autorise: 3, autre: 1 }[type];
  const reussite = hasard() < 0.12 ? 2 : hasard() < 0.25 ? 1 : 0;
  const criteres = {
    impact: Math.min(4, impactBase + (reussite ? 1 : 0) + (hasard() < 0.3 ? 1 : 0)),
    criticite: s.cible.criticite,
    reussite,
    repetition: s.nb > 20 ? 1 : s.nb > 5 ? 0.5 : 0,
    etendue: s.comptes.length > 1 || s.nb > 300 ? 1 : hasard() < 0.3 ? 0.5 : 0,
  };
  const score = Math.round(Object.values(criteres).reduce((a, b) => a + b, 0) * 10) / 10;
  return { criteres, score };
}

function niveau(score) {
  if (score >= 9) return "critique";
  if (score >= 7) return "elevee";
  if (score >= 4) return "moyenne";
  return "faible";
}

function evenementsBruts(s, date) {
  const debut = new Date(date).getTime();
  const nb = Math.min(s.nb, 8); // on n'en montre qu'un échantillon
  let t = debut - nb * 5000;
  return Array.from({ length: nb }, (_, i) => ({
    timestamp: new Date((t += entre(1, 5) * 1000)).toISOString(),
    src_ip: s.source.ip,
    src_port: entre(40000, 65000),
    dest_ip: s.cible.ip,
    dest_port: s.port ?? entre(1, 1024),
    proto: "TCP",
    signature: s.signature,
    capteur: i % 2 ? "SIEM-auth" : "IDS-01",
  }));
}

function remplir(texte, s) {
  return texte
    .replaceAll("{ip}", s.source.ip)
    .replaceAll("{compte}", s.comptes[0] || "concerné")
    .replaceAll("{equipement}", s.cible.nom);
}

let compteur = 0;
export function creerIncident(type, date, statut = "nouveau") {
  const s = SCENARIOS[type]();
  const { criteres, score } = noter(type, s);
  compteur += 1;
  // Repli sur la règle de détection si l'IA est "indisponible" (3.4)
  const iaIndisponible = hasard() < 0.08;
  const confiance = type === "autre" ? 0.35 + hasard() * 0.2 : 0.62 + hasard() * 0.36;
  const reco = baseRecommandations[type];
  return {
    id: `INC-2026-${String(compteur).padStart(4, "0")}`,
    date,
    titre: s.titre,
    type_attaque: type,
    statut,
    score,
    niveau: niveau(score),
    criteres,
    source: s.source,
    cible: { equipement_id: s.cible.id, nom: s.cible.nom, ip: s.cible.ip, role: s.cible.role, port: s.port, service: s.service },
    comptes: s.comptes,
    nb_evenements: s.nb,
    delai_detection_s: entre(4, 19), // temps entre le 1er événement et la création de l'incident
    ia: iaIndisponible
      ? { type_attaque: type, confiance: null, justification: "Service d'IA indisponible : type déterminé par la règle de détection.", origine: "regle" }
      : { type_attaque: type, confiance: Math.round(confiance * 100) / 100, justification: s.justification, origine: "ia" },
    evenements: evenementsBruts(s, date),
    recommandations: {
      immediates: reco.immediates.map((t) => remplir(t, s)),
      correctives: reco.correctives.map((t) => remplir(t, s)),
      preventives: reco.preventives.map((t) => remplir(t, s)),
    },
  };
}

// Historique : ~45 incidents sur les 14 derniers jours
export function genererHistorique() {
  const liste = [];
  const types = ["force_brute", "force_brute", "scan_reseau", "scan_reseau", "scan_reseau", "acces_non_autorise", "acces_non_autorise", "autre"];
  for (let i = 0; i < 45; i++) {
    const ageMin = Math.floor(hasard() * 14 * 24 * 60);
    const statut = ageMin > 3 * 24 * 60 ? choisir(["resolu", "resolu", "en_cours"]) : choisir(["nouveau", "en_cours"]);
    liste.push(creerIncident(choisir(types), minutes(ageMin), statut));
  }
  // Incident "déconnexion simultanée" (3.2) : à surveiller
  const multi = creerIncident("autre", minutes(50), "nouveau");
  multi.titre = "Déconnexion simultanée de plusieurs équipements";
  multi.ia.justification = "SRV-MAIL et AP-WIFI-02 déconnectés dans la même minute : panne réseau ou attaque possible";
  liste.push(multi);
  return liste.sort((a, b) => b.date.localeCompare(a.date));
}
