import { useEffect, useState } from "react";
import {
  getParametres, majParametres, getJournalAudit,
  getUtilisateurs, ajouterUtilisateur, modifierUtilisateur, retirerUtilisateur,
} from "../api/services.js";
import { useDonnees } from "../utils/useDonnees.js";
import { GRAVITE } from "../utils/gravite.js";
import { LIBELLES_ROLES } from "../utils/roles.js";
import { formatDate } from "../utils/format.js";
import { Chargement, Erreur } from "../components/Etat.jsx";

const ONGLETS = {
  seuils: "Seuils d'alerte",
  destinataires: "Destinataires des notifications",
  utilisateurs: "Accès utilisateurs",
  audit: "Journal d'audit",
};

// Écran réservé à l'administrateur.
export default function Administration() {
  const [onglet, setOnglet] = useState("seuils");
  return (
    <div className="page">
      <h1>Administration</h1>
      <div className="onglets" role="tablist">
        {Object.entries(ONGLETS).map(([cle, libelle]) => (
          <button key={cle} role="tab" aria-selected={onglet === cle} className={onglet === cle ? "actif" : ""} onClick={() => setOnglet(cle)}>
            {libelle}
          </button>
        ))}
      </div>
      {onglet === "seuils" && <Seuils />}
      {onglet === "destinataires" && <Destinataires />}
      {onglet === "utilisateurs" && <Utilisateurs />}
      {onglet === "audit" && <Audit />}
    </div>
  );
}

// ------------------------------------------------------------ Seuils d'alerte
const CHAMPS_SEUILS = [
  { cle: "force_brute_tentatives", libelle: "Force brute : nombre d'échecs de connexion", unite: "tentatives" },
  { cle: "force_brute_fenetre_s", libelle: "Force brute : fenêtre de temps", unite: "secondes" },
  { cle: "scan_ports", libelle: "Scan réseau : nombre de ports différents", unite: "ports" },
  { cle: "scan_fenetre_s", libelle: "Scan réseau : fenêtre de temps", unite: "secondes" },
  { cle: "acces_refuses", libelle: "Accès non autorisé : refus d'accès répétés", unite: "refus" },
  { cle: "deconnexion_delai_min", libelle: "Délai avant alerte d'indisponibilité d'un équipement", unite: "minutes" },
  { cle: "confiance_ia_min", libelle: "Confiance minimale de l'IA (en dessous : signalée faible)", unite: "0 à 1", pas: 0.05 },
];

function Seuils() {
  const { donnees, erreur, chargement } = useDonnees(getParametres);
  const [seuils, setSeuils] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (donnees) setSeuils(donnees.seuils);
  }, [donnees]);

  if (chargement || !seuils) return <Chargement />;

  const enregistrer = async (e) => {
    e.preventDefault();
    await majParametres({ seuils });
    setMessage("Seuils enregistrés. La modification est tracée dans le journal d'audit.");
  };

  return (
    <form className="carte" onSubmit={enregistrer}>
      <Erreur erreur={erreur} />
      <p className="discret">Ajustez les seuils pour limiter les faux positifs (exigence 3.3.5). Exemple : plus de 5 échecs en 60 s = possible force brute.</p>
      <div className="grille-formulaire">
        {CHAMPS_SEUILS.map((c) => (
          <label key={c.cle}>
            {c.libelle}
            <span className="avec-unite">
              <input
                type="number"
                min="0"
                step={c.pas || 1}
                value={seuils[c.cle]}
                onChange={(e) => setSeuils({ ...seuils, [c.cle]: Number(e.target.value) })}
              />
              <small>{c.unite}</small>
            </span>
          </label>
        ))}
      </div>
      {message && <div className="etat succes">{message}</div>}
      <button className="bouton" type="submit">Enregistrer</button>
    </form>
  );
}

// ------------------------------------------------- Destinataires des e-mails
function Destinataires() {
  const { donnees, chargement, recharger } = useDonnees(getParametres);
  const [email, setEmail] = useState("");
  const [niveau, setNiveau] = useState("elevee");

  if (chargement || !donnees) return <Chargement />;
  const liste = donnees.destinataires;

  const sauver = async (nouvelleListe) => {
    await majParametres({ destinataires: nouvelleListe });
    recharger();
  };
  const ajouter = async (e) => {
    e.preventDefault();
    if (liste.some((d) => d.email === email)) return;
    await sauver([...liste, { email, niveau_min: niveau }]);
    setEmail("");
  };

  return (
    <div className="carte">
      <p className="discret">Un e-mail est envoyé par le back-end pour les incidents de gravité élevée ou critique (cahier des charges 3.5).</p>
      <table className="tableau">
        <thead><tr><th>Adresse e-mail</th><th>Notifié à partir de</th><th /></tr></thead>
        <tbody>
          {liste.map((d) => (
            <tr key={d.email}>
              <td>{d.email}</td>
              <td>
                <select value={d.niveau_min} onChange={(e) => sauver(liste.map((x) => (x.email === d.email ? { ...x, niveau_min: e.target.value } : x)))}>
                  <option value="elevee">{GRAVITE.elevee.libelle}</option>
                  <option value="critique">{GRAVITE.critique.libelle} uniquement</option>
                </select>
              </td>
              <td><button className="lien danger" onClick={() => sauver(liste.filter((x) => x.email !== d.email))}>Retirer</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <form className="filtres" onSubmit={ajouter}>
        <label>Nouvelle adresse<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nom@entreprise.local" /></label>
        <label>
          À partir de
          <select value={niveau} onChange={(e) => setNiveau(e.target.value)}>
            <option value="elevee">{GRAVITE.elevee.libelle}</option>
            <option value="critique">{GRAVITE.critique.libelle}</option>
          </select>
        </label>
        <button className="bouton" type="submit">Ajouter</button>
      </form>
    </div>
  );
}

// --------------------------------------- Accès des utilisateurs de l'annuaire
function Utilisateurs() {
  const { donnees, erreur, chargement, recharger } = useDonnees(getUtilisateurs);
  const [nouveau, setNouveau] = useState({ identifiant: "", nom: "", role: "analyste" });
  const [erreurAjout, setErreurAjout] = useState("");
  const [aConfirmer, setAConfirmer] = useState(null);

  if (chargement || !donnees) return <Chargement />;

  const ajouter = async (e) => {
    e.preventDefault();
    setErreurAjout("");
    try {
      await ajouterUtilisateur(nouveau);
      setNouveau({ identifiant: "", nom: "", role: "analyste" });
      recharger();
    } catch (err) {
      setErreurAjout(err.message);
    }
  };

  return (
    <div className="carte">
      <Erreur erreur={erreur} />
      <p className="discret">
        Les comptes sont créés et supprimés dans l'annuaire d'entreprise (Active Directory). Ici, on accorde, modifie ou
        retire seulement l'accès au logiciel. Chaque profil correspond à un groupe AD.
      </p>
      <div className="defilement">
        <table className="tableau">
          <thead><tr><th>Identifiant AD</th><th>Nom</th><th>Profil</th><th>Groupe AD</th><th /></tr></thead>
          <tbody>
            {donnees.utilisateurs.map((u) => (
              <tr key={u.identifiant}>
                <td className="mono">{u.identifiant}</td>
                <td>{u.nom}</td>
                <td>
                  <select value={u.role} onChange={async (e) => { await modifierUtilisateur(u.identifiant, e.target.value); recharger(); }}>
                    {Object.entries(LIBELLES_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="mono discret">{u.groupe_ad}</td>
                <td>
                  {/* Confirmation en deux temps avant de retirer un accès */}
                  {aConfirmer === u.identifiant ? (
                    <span>
                      Confirmer ?{" "}
                      <button className="lien danger" onClick={async () => { await retirerUtilisateur(u.identifiant); setAConfirmer(null); recharger(); }}>Oui</button>{" "}
                      <button className="lien" onClick={() => setAConfirmer(null)}>Non</button>
                    </span>
                  ) : (
                    <button className="lien danger" onClick={() => setAConfirmer(u.identifiant)}>Retirer l'accès</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Autoriser un compte de l'annuaire</h3>
      {erreurAjout && <div className="etat erreur">{erreurAjout}</div>}
      <form className="filtres" onSubmit={ajouter}>
        <label>Identifiant AD<input required value={nouveau.identifiant} onChange={(e) => setNouveau({ ...nouveau, identifiant: e.target.value.trim().toLowerCase() })} placeholder="prenom.nom" /></label>
        <label>Nom affiché<input value={nouveau.nom} onChange={(e) => setNouveau({ ...nouveau, nom: e.target.value })} /></label>
        <label>
          Profil
          <select value={nouveau.role} onChange={(e) => setNouveau({ ...nouveau, role: e.target.value })}>
            {Object.entries(LIBELLES_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button className="bouton" type="submit">Accorder l'accès</button>
      </form>
    </div>
  );
}

// ----------------------------------------------------------- Journal d'audit
function Audit() {
  const { donnees, chargement, recharger } = useDonnees(getJournalAudit);
  const [filtre, setFiltre] = useState("");
  if (chargement || !donnees) return <Chargement />;
  const entrees = donnees.entrees.filter((e) => (e.utilisateur + e.action).toLowerCase().includes(filtre.toLowerCase()));

  return (
    <div className="carte">
      <div className="filtres">
        <label>Rechercher<input value={filtre} onChange={(e) => setFiltre(e.target.value)} placeholder="utilisateur, action…" /></label>
        <button className="bouton secondaire" onClick={recharger}>↻ Actualiser</button>
      </div>
      <div className="defilement">
        <table className="tableau">
          <thead><tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Adresse IP</th><th>Résultat</th></tr></thead>
          <tbody>
            {entrees.map((e, i) => (
              <tr key={i}>
                <td>{formatDate(e.date)}</td>
                <td className="mono">{e.utilisateur}</td>
                <td>{e.action}</td>
                <td className="mono">{e.ip}</td>
                <td><span className={`badge-statut ${e.resultat === "succès" ? "ok" : "ko"}`}>{e.resultat}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
