// Journaux (logs) simulés sur les dernières 24 h, provenant de plusieurs sources :
// sonde IDS, agents Windows et Linux, pare-feu, équipements réseau, annuaire AD.
// Une partie des lignes est rattachée aux incidents (lignes "suspectes").
import { equipements, hasard, choisir, entre } from "./donnees.js";

export const SOURCES = ["ids", "windows", "linux", "pare_feu", "reseau", "annuaire"];

const eq = (nom) => equipements.find((e) => e.nom === nom);
const WINDOWS = equipements.filter((e) => /Windows/.test(e.os));
const LINUX = equipements.filter((e) => /Debian|Ubuntu|Rocky/.test(e.os));
const RESEAU = [eq("SW-CORE-01"), eq("RT-EDGE-01"), eq("AP-WIFI-02")];
const UTILISATEURS = ["j.martin", "s.dupont", "b.guehi", "a.traore", "compta01", "svc_backup"];
const IP_INTERNES = ["192.168.30.101", "192.168.30.110", "192.168.30.120", "192.168.30.42"];

const heureSyslog = (d) =>
  d.toLocaleString("en-US", { month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).replace(",", "");

// ---------------------------------------------------- Modèles de lignes normales
// Chaque modèle renvoie { source, equipement, niveau, evenement, message, ip_source, utilisateur, brut }
const MODELES = [
  // Windows
  (d) => { const e = choisir(WINDOWS), u = choisir(UTILISATEURS), ip = choisir(IP_INTERNES);
    return { source: "windows", equipement: e, niveau: "info", evenement: "4624 · Ouverture de session réussie", message: `Session ouverte pour ${u}`, ip_source: ip, utilisateur: u,
      brut: `EventID=4624 Computer=${e.nom} TargetUserName=${u} IpAddress=${ip} LogonType=3` }; },
  (d) => { const e = choisir(WINDOWS), u = choisir(UTILISATEURS);
    return { source: "windows", equipement: e, niveau: "info", evenement: "4634 · Fermeture de session", message: `Session fermée pour ${u}`, ip_source: null, utilisateur: u,
      brut: `EventID=4634 Computer=${e.nom} TargetUserName=${u} LogonType=3` }; },
  (d) => { const e = choisir(WINDOWS), u = choisir(UTILISATEURS), ip = choisir(IP_INTERNES);
    return { source: "windows", equipement: e, niveau: "avertissement", evenement: "4625 · Échec d'ouverture de session", message: `Mot de passe incorrect pour ${u} (échec isolé)`, ip_source: ip, utilisateur: u,
      brut: `EventID=4625 Computer=${e.nom} TargetUserName=${u} IpAddress=${ip} LogonType=2 Status=0xC000006A` }; },
  (d) => { const e = choisir(WINDOWS.filter((x) => x.type === "serveur"));
    return { source: "windows", equipement: e, niveau: "info", evenement: "7036 · Changement d'état de service", message: "Le service Windows Update est entré dans l'état : en cours d'exécution", ip_source: null, utilisateur: null,
      brut: `EventID=7036 Computer=${e.nom} param1="Windows Update" param2=running` }; },
  // Linux
  (d) => { const e = choisir(LINUX), ip = choisir(IP_INTERNES);
    return { source: "linux", equipement: e, niveau: "info", evenement: "sshd · Connexion acceptée", message: `Connexion SSH par clé pour admin depuis ${ip}`, ip_source: ip, utilisateur: "admin",
      brut: `${heureSyslog(d)} ${e.nom} sshd[${entre(1000, 9999)}]: Accepted publickey for admin from ${ip} port ${entre(40000, 65000)} ssh2` }; },
  (d) => { const e = choisir(LINUX);
    return { source: "linux", equipement: e, niveau: "info", evenement: "cron · Tâche planifiée", message: "Exécution de la sauvegarde nocturne", ip_source: null, utilisateur: "root",
      brut: `${heureSyslog(d)} ${e.nom} CRON[${entre(1000, 9999)}]: (root) CMD (/usr/local/bin/sauvegarde.sh)` }; },
  (d) => { const e = choisir(LINUX);
    return { source: "linux", equipement: e, niveau: "info", evenement: "sudo · Élévation de privilèges", message: "admin a exécuté une commande avec sudo", ip_source: null, utilisateur: "admin",
      brut: `${heureSyslog(d)} ${e.nom} sudo: admin : TTY=pts/0 ; PWD=/home/admin ; USER=root ; COMMAND=/usr/bin/systemctl restart nginx` }; },
  // Pare-feu
  (d) => { const ip = choisir(IP_INTERNES), port = choisir([443, 80, 53]);
    return { source: "pare_feu", equipement: eq("FW-01"), niveau: "info", evenement: "Flux autorisé", message: `Sortie autorisée ${ip} → Internet (port ${port})`, ip_source: ip, utilisateur: null,
      brut: `filterlog: 5,,,1000000101,em1,match,pass,out,4,0x0,,64,0,0,DF,6,tcp,60,${ip},93.184.216.34,${entre(40000, 65000)},${port},0,S` }; },
  (d) => { const ip = `198.51.100.${entre(2, 250)}`;
    return { source: "pare_feu", equipement: eq("FW-01"), niveau: "avertissement", evenement: "Flux bloqué", message: `Connexion entrante bloquée depuis ${ip} (port 23)`, ip_source: ip, utilisateur: null,
      brut: `filterlog: 5,,,1000000103,em0,match,block,in,4,0x0,,52,0,0,DF,6,tcp,60,${ip},192.168.1.254,${entre(40000, 65000)},23,0,S` }; },
  // Réseau
  (d) => { const e = choisir(RESEAU);
    return { source: "reseau", equipement: e, niveau: "info", evenement: "Connexion d'administration", message: "Connexion administrateur réussie sur la console", ip_source: "192.168.30.42", utilisateur: "netadmin",
      brut: `%SEC_LOGIN-5-LOGIN_SUCCESS: Login Success [user: netadmin] [Source: 192.168.30.42] at ${heureSyslog(d)}` }; },
  (d) => { const e = eq("SW-CORE-01"), port = entre(1, 48);
    return { source: "reseau", equipement: e, niveau: "erreur", evenement: "Interface down", message: `Interface Gi1/0/${port} passée à l'état down`, ip_source: null, utilisateur: null,
      brut: `%LINK-3-UPDOWN: Interface GigabitEthernet1/0/${port}, changed state to down` }; },
  // Annuaire AD
  (d) => { const u = choisir(UTILISATEURS), ip = choisir(IP_INTERNES);
    return { source: "annuaire", equipement: eq("SRV-AD01"), niveau: "info", evenement: "4768 · Ticket Kerberos (TGT) délivré", message: `Ticket Kerberos délivré à ${u}`, ip_source: ip, utilisateur: u,
      brut: `EventID=4768 Computer=SRV-AD01 TargetUserName=${u} IpAddress=::ffff:${ip} Status=0x0` }; },
  (d) => { const u = choisir(UTILISATEURS);
    return { source: "annuaire", equipement: eq("SRV-AD01"), niveau: "avertissement", evenement: "4728 · Membre ajouté à un groupe de sécurité", message: `${u} ajouté au groupe GG_Partage_Compta`, ip_source: null, utilisateur: "a.traore",
      brut: `EventID=4728 Computer=SRV-AD01 MemberName=CN=${u} TargetUserName=GG_Partage_Compta SubjectUserName=a.traore` }; },
];

// ------------------------------------------- Lignes suspectes liées à un incident
const REGLES = {
  force_brute: "Force brute : plus de 5 échecs de connexion depuis la même source en moins de 60 s",
  scan_reseau: "Scan réseau : connexions vers de nombreux ports depuis la même source",
  acces_non_autorise: "Accès non autorisé : refus d'accès répétés sur une ressource protégée",
  autre: "Comportement inhabituel, non classé par les règles",
};

function lignesSuspectes(incident, d, i) {
  const ip = incident.source.ip;
  const c = incident.cible;
  const cible = equipements.find((e) => e.id === c.equipement_id);
  const compte = incident.comptes[0] || "inconnu";
  const commun = { equipement: cible, ip_source: ip, utilisateur: incident.comptes[0] || null };

  if (i % 3 === 0 && incident.type_attaque !== "acces_non_autorise") {
    // une alerte de la sonde IDS sur trois
    return { ...commun, source: "ids", niveau: incident.niveau === "critique" ? "critique" : "avertissement",
      evenement: "Alerte IDS", message: incident.evenements[0]?.signature || "Alerte de la sonde",
      brut: JSON.stringify({ event_type: "alert", src_ip: ip, dest_ip: c.ip, dest_port: c.port ?? entre(1, 1024), proto: "TCP", alert: { signature: incident.evenements[0]?.signature, severity: 2 } }) };
  }
  switch (incident.type_attaque) {
    case "force_brute":
      if (c.service === "SSH")
        return { ...commun, source: "linux", niveau: "avertissement", evenement: "sshd · Échec d'authentification", message: `Mot de passe incorrect pour ${compte} depuis ${ip}`,
          brut: `${heureSyslog(d)} ${c.nom} sshd[${entre(1000, 9999)}]: Failed password for ${compte} from ${ip} port ${entre(40000, 65000)} ssh2` };
      return { ...commun, source: "windows", niveau: "avertissement", evenement: "4625 · Échec d'ouverture de session", message: `Échec de connexion ${c.service} pour ${compte} depuis ${ip}`,
        brut: `EventID=4625 Computer=${c.nom} TargetUserName=${compte} IpAddress=${ip} LogonType=10 Status=0xC000006A` };
    case "scan_reseau":
      return { ...commun, source: "pare_feu", equipement: eq("FW-01"), niveau: "avertissement", evenement: "Flux bloqué", message: `Tentative vers ${c.ip}:${entre(1, 1024)} bloquée`,
        brut: `filterlog: 5,,,1000000103,em0,match,block,in,4,0x0,,52,0,0,DF,6,tcp,44,${ip},${c.ip},${entre(40000, 65000)},${entre(1, 1024)},0,S` };
    case "acces_non_autorise":
      return i % 2
        ? { ...commun, source: "windows", niveau: "avertissement", evenement: "5145 · Accès au partage refusé", message: `${compte} s'est vu refuser l'accès à \\\\${c.nom}\\Direction`,
            brut: `EventID=5145 Computer=${c.nom} SubjectUserName=${compte} IpAddress=${ip} ShareName=\\\\*\\Direction AccessMask=0x1 Result=Refusé` }
        : { ...commun, source: "annuaire", equipement: eq("SRV-AD01"), niveau: "avertissement", evenement: "4771 · Échec de pré-authentification Kerberos", message: `Échec Kerberos pour ${compte}`,
            brut: `EventID=4771 Computer=SRV-AD01 TargetUserName=${compte} IpAddress=::ffff:${ip} Status=0x18` };
    default:
      return { ...commun, source: "reseau", equipement: eq("SW-CORE-01"), niveau: "erreur", evenement: "Trafic inhabituel", message: `Pic de trafic inhabituel depuis ${ip}`,
        brut: `%STORM_CONTROL-3-FILTERED: A packet storm was detected on Gi1/0/${entre(1, 48)}` };
  }
}

// --------------------------------------------------------------- Génération
let n = 0;
function creerLigne(date, ligne, extra = {}) {
  n += 1;
  return {
    id: `LOG-${String(n).padStart(6, "0")}`,
    date: new Date(date).toISOString(),
    ...ligne,
    equipement: { id: ligne.equipement.id, nom: ligne.equipement.nom },
    suspect: false,
    analyse: null,
    ...extra,
  };
}

// Lignes de journaux qui ont mené à la détection d'un incident
export function lignesIncident(inc) {
  const nb = Math.min(inc.nb_evenements, 14);
  return Array.from({ length: nb }, (_, i) => {
    const d = new Date(new Date(inc.date).getTime() - (nb - i) * 4000);
    return creerLigne(d, lignesSuspectes(inc, d, i), {
      suspect: true,
      analyse: { regle: REGLES[inc.type_attaque], type_attaque: inc.type_attaque, incident_id: inc.id, niveau_incident: inc.niveau },
    });
  });
}

export function genererJournaux(incidents) {
  const maintenant = Date.now();
  const lignes = [];

  // Activité normale : plus de lignes pendant les heures de bureau
  for (let h = 0; h < 24; h++) {
    const debut = maintenant - (h + 1) * 3600000;
    const heure = new Date(debut).getHours();
    const nb = heure >= 8 && heure <= 18 ? entre(28, 40) : entre(6, 12);
    for (let k = 0; k < nb; k++) {
      const d = new Date(debut + hasard() * 3600000);
      lignes.push(creerLigne(d, choisir(MODELES)(d)));
    }
  }

  // Lignes rattachées aux incidents des dernières 24 h
  incidents
    .filter((inc) => maintenant - new Date(inc.date).getTime() < 24 * 3600000)
    .forEach((inc) => lignes.push(...lignesIncident(inc)));

  return lignes.sort((a, b) => b.date.localeCompare(a.date));
}

// ------------------------------------------- Statistiques pour l'écran d'analyse
export function statistiques(lignes, heures) {
  const tranche = { 1: 5, 6: 15, 24: 60 }[heures] || 60; // minutes par barre
  const fin = Date.now();
  const debut = fin - heures * 3600000;
  const nbTranches = Math.round((heures * 60) / tranche);
  const parTranche = Array.from({ length: nbTranches }, (_, i) => ({
    debut: new Date(debut + i * tranche * 60000).toISOString(), normaux: 0, suspects: 0,
  }));
  const parSource = Object.fromEntries(SOURCES.map((s) => [s, 0]));
  const parNiveau = { info: 0, avertissement: 0, erreur: 0, critique: 0 };
  const ips = {};
  const evenements = {};

  lignes.forEach((l) => {
    const idx = Math.floor((new Date(l.date).getTime() - debut) / (tranche * 60000));
    if (parTranche[idx]) parTranche[idx][l.suspect ? "suspects" : "normaux"]++;
    parSource[l.source]++;
    parNiveau[l.niveau]++;
    if (l.ip_source && l.niveau !== "info") {
      ips[l.ip_source] = ips[l.ip_source] || { ip: l.ip_source, nombre: 0, suspects: 0 };
      ips[l.ip_source].nombre++;
      if (l.suspect) ips[l.ip_source].suspects++;
    }
    evenements[l.evenement] = (evenements[l.evenement] || 0) + 1;
  });

  return {
    total: lignes.length,
    suspects: lignes.filter((l) => l.suspect).length,
    tranche_minutes: tranche,
    par_tranche: parTranche,
    par_source: parSource,
    par_niveau: parNiveau,
    top_ip_sources: Object.values(ips).sort((a, b) => b.nombre - a.nombre).slice(0, 5),
    top_evenements: Object.entries(evenements).map(([evenement, nombre]) => ({ evenement, nombre })).sort((a, b) => b.nombre - a.nombre).slice(0, 6),
  };
}
