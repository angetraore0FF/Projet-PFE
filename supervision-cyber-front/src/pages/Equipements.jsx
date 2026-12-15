import { useState } from "react";
import { getEquipements } from "../api/services.js";
import { useDonnees } from "../utils/useDonnees.js";
import { STATUTS_EQUIPEMENT, TYPES_EQUIPEMENT, formatDate, depuis } from "../utils/format.js";
import BadgeStatut from "../components/BadgeStatut.jsx";
import { Chargement, Erreur } from "../components/Etat.jsx";

// Disponibilité des équipements (cahier des charges 3.2).
// Rafraîchissement toutes les 60 s, comme l'interrogation du SIEM par le back-end.
export default function Equipements() {
  const { donnees, erreur, chargement, derniereReussite, recharger } = useDonnees(getEquipements, [], 60000);
  const [type, setType] = useState("");
  const [statut, setStatut] = useState("");
  const [recherche, setRecherche] = useState("");

  if (chargement && !donnees) return <Chargement />;
  if (!donnees) return <Erreur erreur={erreur} />;

  const liste = donnees.equipements.filter(
    (e) =>
      (!type || e.type === type) &&
      (!statut || e.statut === statut) &&
      (e.nom + e.ip + e.role).toLowerCase().includes(recherche.toLowerCase())
  );
  const compter = (s) => donnees.equipements.filter((e) => e.statut === s).length;

  // Règle 3.2 : si le SIEM ne répond pas, on signale le problème et la date
  // de la dernière mise à jour réussie, sans présenter l'état comme actuel.
  const siemEnPanne = erreur || donnees.siem_disponible === false;

  return (
    <div className="page">
      <div className="titre-page">
        <h1>Disponibilité des équipements</h1>
        <button className="bouton secondaire" onClick={recharger}>↻ Actualiser</button>
      </div>

      {siemEnPanne ? (
        <div className="etat erreur">
          ⚠ Le SIEM est injoignable. Les états affichés datent de la dernière mise à jour réussie :{" "}
          <strong>{formatDate(donnees.derniere_mise_a_jour || derniereReussite)}</strong>.
        </div>
      ) : (
        <p className="discret">Dernière mise à jour depuis le SIEM : {formatDate(donnees.derniere_mise_a_jour)}</p>
      )}

      <section className="grille-tuiles petite">
        {Object.entries(STATUTS_EQUIPEMENT).map(([cle, s]) => (
          <button
            key={cle}
            className={`tuile cliquable ${statut === cle ? "active" : ""}`}
            onClick={() => setStatut(statut === cle ? "" : cle)}
          >
            <span className="tuile-libelle"><span className={`badge-statut ${s.classe}`}>{s.libelle}</span></span>
            <span className="tuile-valeur">{compter(cle)}</span>
          </button>
        ))}
      </section>

      <section className="carte">
        <div className="filtres">
          <label>
            Recherche
            <input value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Nom, IP, rôle…" />
          </label>
          <label>
            Type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Tous</option>
              {Object.entries(TYPES_EQUIPEMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            État
            <select value={statut} onChange={(e) => setStatut(e.target.value)}>
              <option value="">Tous</option>
              {Object.entries(STATUTS_EQUIPEMENT).map(([k, v]) => <option key={k} value={k}>{v.libelle}</option>)}
            </select>
          </label>
        </div>

        <div className="defilement">
          <table className="tableau">
            <thead>
              <tr><th>Nom</th><th>Type</th><th>Rôle</th><th>Adresse IP</th><th>État</th><th>Dernier signal</th><th>Agent</th></tr>
            </thead>
            <tbody>
              {liste.map((e) => (
                <tr key={e.id}>
                  <td><strong>{e.nom}</strong><br /><small className="discret">{e.os}</small></td>
                  <td>{TYPES_EQUIPEMENT[e.type]}</td>
                  <td>{e.role}</td>
                  <td className="mono">{e.ip}</td>
                  <td><BadgeStatut statut={e.statut} /></td>
                  <td title={formatDate(e.dernier_signal)}>{depuis(e.dernier_signal)}</td>
                  <td className="mono">{e.version_agent}</td>
                </tr>
              ))}
              {liste.length === 0 && <tr><td colSpan="7" className="discret">Aucun équipement ne correspond aux filtres.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
