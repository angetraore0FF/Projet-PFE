import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getIncident, changerStatutIncident } from "../api/services.js";
import { useDonnees } from "../utils/useDonnees.js";
import { CRITERES, GRAVITE } from "../utils/gravite.js";
import { TYPES_ATTAQUE, STATUTS_INCIDENT, formatDate } from "../utils/format.js";
import BadgeGravite from "../components/BadgeGravite.jsx";
import { Chargement, Erreur } from "../components/Etat.jsx";

// En dessous de ce seuil, la confiance de l'IA est signalée comme faible (3.4).
// (La valeur de référence est réglable par l'administrateur côté back-end.)
const CONFIANCE_MIN = 0.6;

export default function IncidentDetail() {
  const { id } = useParams();
  const { donnees: incident, erreur, chargement, recharger } = useDonnees(() => getIncident(id), [id]);
  const [voirJson, setVoirJson] = useState(false);
  const [majStatut, setMajStatut] = useState(false);

  if (chargement && !incident) return <Chargement />;
  if (!incident) return <div className="page"><Erreur erreur={erreur} /><Link to="/incidents">← Retour au journal</Link></div>;

  const g = GRAVITE[incident.niveau];
  const confianceFaible = incident.ia.confiance !== null && incident.ia.confiance < CONFIANCE_MIN;

  const changerStatut = async (statut) => {
    setMajStatut(true);
    try {
      await changerStatutIncident(incident.id, statut);
      await recharger();
    } finally {
      setMajStatut(false);
    }
  };

  return (
    <div className="page">
      <Link to="/incidents" className="retour">← Journal des incidents</Link>

      <div className="entete-incident" style={{ borderLeftColor: g.couleur }}>
        <div>
          <span className="mono discret">{incident.id}</span>
          <h1>{incident.titre}</h1>
          <p className="discret">Détecté le {formatDate(incident.date)}{incident.delai_detection_s ? ` en ${incident.delai_detection_s} s` : ""} · {incident.nb_evenements} événements regroupés</p>
        </div>
        <div className="actions-incident">
          <BadgeGravite niveau={incident.niveau} score={incident.score} />
          <label>
            Statut
            <select value={incident.statut} disabled={majStatut} onChange={(e) => changerStatut(e.target.value)}>
              {Object.entries(STATUTS_INCIDENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        </div>
      </div>

      <section className="grille-3">
        <div className="carte">
          <h2>Source</h2>
          <dl>
            <dt>Adresse IP</dt><dd className="mono">{incident.source.ip}</dd>
            <dt>Origine</dt><dd>{incident.source.description}</dd>
            {incident.comptes.length > 0 && (<><dt>Compte(s) visé(s)</dt><dd className="mono">{incident.comptes.join(", ")}</dd></>)}
          </dl>
        </div>
        <div className="carte">
          <h2>Cible</h2>
          <dl>
            <dt>Équipement</dt><dd><strong>{incident.cible.nom}</strong> – {incident.cible.role}</dd>
            <dt>Adresse IP</dt><dd className="mono">{incident.cible.ip}</dd>
            <dt>Service</dt><dd>{incident.cible.service}{incident.cible.port ? ` (port ${incident.cible.port})` : ""}</dd>
          </dl>
        </div>
        <div className="carte">
          <h2>Type d'attaque</h2>
          <p className="type-attaque">{TYPES_ATTAQUE[incident.type_attaque]}</p>
          {incident.ia.origine === "ia" ? (
            <>
              <div className="jauge" aria-label={`Confiance ${Math.round(incident.ia.confiance * 100)} %`}>
                <div style={{ width: `${incident.ia.confiance * 100}%`, background: confianceFaible ? "#f18a59" : "#3b6fd8" }} />
              </div>
              <small>Confiance de l'IA : <strong>{Math.round(incident.ia.confiance * 100)} %</strong></small>
              {confianceFaible && (
                <div className="etat avertissement">Confiance faible : à confirmer par l'analyste.</div>
              )}
            </>
          ) : (
            <div className="etat avertissement">Déterminé par la règle de détection (IA indisponible).</div>
          )}
          <p className="discret justification">« {incident.ia.justification} »</p>
        </div>
      </section>

      <section className="grille-2 inverse">
        <div className="carte">
          <h2>Score de gravité</h2>
          <div className="score" style={{ color: g.couleur }}>
            {Number(incident.score).toFixed(1)}<span>/10</span>
          </div>
          <table className="tableau compact">
            <thead><tr><th>Critère (grille inspirée du CVSS)</th><th>Points</th></tr></thead>
            <tbody>
              {CRITERES.map((c) => (
                <tr key={c.cle}>
                  <td>{c.libelle}</td>
                  <td>
                    <div className="mini-jauge"><div style={{ width: `${(incident.criteres[c.cle] / c.max) * 100}%` }} /></div>
                    {incident.criteres[c.cle]} / {c.max}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="carte">
          <h2>Mesures recommandées</h2>
          <div className="recommandations">
            <div>
              <h3 className="reco immediate">Immédiates</h3>
              <ul>{incident.recommandations.immediates.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <div>
              <h3 className="reco corrective">Correctives</h3>
              <ul>{incident.recommandations.correctives.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
            <div>
              <h3 className="reco preventive">Préventives</h3>
              <ul>{incident.recommandations.preventives.map((r) => <li key={r}>{r}</li>)}</ul>
            </div>
          </div>
          <p className="discret">
            Le logiciel n'applique aucune mesure automatiquement : l'administrateur valide et applique les actions.
          </p>
        </div>
      </section>

      <section className="carte">
        <div className="titre-carte">
          <h2>Événements bruts (échantillon)</h2>
          <button className="bouton secondaire" onClick={() => setVoirJson(!voirJson)}>
            {voirJson ? "Vue tableau" : "Vue JSON"}
          </button>
        </div>
        {voirJson ? (
          <pre className="json">{JSON.stringify(incident.evenements, null, 2)}</pre>
        ) : (
          <div className="defilement">
            <table className="tableau compact mono">
              <thead>
                <tr><th>Horodatage</th><th>Source</th><th>Destination</th><th>Proto</th><th>Signature</th><th>Capteur</th></tr>
              </thead>
              <tbody>
                {incident.evenements.map((e, i) => (
                  <tr key={i}>
                    <td>{new Date(e.timestamp).toLocaleTimeString("fr-FR")}</td>
                    <td>{e.src_ip}:{e.src_port}</td>
                    <td>{e.dest_ip}:{e.dest_port}</td>
                    <td>{e.proto}</td>
                    <td>{e.signature}</td>
                    <td>{e.capteur}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
