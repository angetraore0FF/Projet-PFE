import { useNavigate, useSearchParams } from "react-router-dom";
import { getIncidents, getEquipements } from "../api/services.js";
import { RAFRAICHISSEMENT_PAGES_MS } from "../api/config.js";
import { useDonnees } from "../utils/useDonnees.js";
import { GRAVITE, NIVEAUX } from "../utils/gravite.js";
import { TYPES_ATTAQUE, STATUTS_INCIDENT, formatDate } from "../utils/format.js";
import BadgeGravite from "../components/BadgeGravite.jsx";
import { Chargement, Erreur } from "../components/Etat.jsx";

const FILTRES_VIDES = { du: "", au: "", niveau: "", statut: "", type: "", ip_source: "", equipement: "" };

// Journal des incidents, filtrable (date, gravité, type, IP source, équipement).
// Les filtres sont gardés dans l'URL : on peut partager un lien filtré
// et le bouton "Retour" du navigateur les conserve.
export default function Incidents() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filtres = { ...FILTRES_VIDES, ...Object.fromEntries(params) };

  const { donnees, erreur, chargement } = useDonnees(
    () => getIncidents(filtres),
    [params.toString()],
    RAFRAICHISSEMENT_PAGES_MS
  );
  const { donnees: eq } = useDonnees(getEquipements);

  const changer = (cle, valeur) => {
    const suivant = { ...filtres, [cle]: valeur };
    setParams(Object.fromEntries(Object.entries(suivant).filter(([, v]) => v)));
  };

  return (
    <div className="page">
      <h1>Journal des incidents</h1>

      <section className="carte">
        <div className="filtres">
          <label>Du<input type="date" value={filtres.du} onChange={(e) => changer("du", e.target.value)} /></label>
          <label>Au<input type="date" value={filtres.au} onChange={(e) => changer("au", e.target.value)} /></label>
          <label>
            Gravité
            <select value={filtres.niveau} onChange={(e) => changer("niveau", e.target.value)}>
              <option value="">Toutes</option>
              {NIVEAUX.map((n) => <option key={n} value={n}>{GRAVITE[n].libelle}</option>)}
            </select>
          </label>
          <label>
            Statut
            <select value={filtres.statut} onChange={(e) => changer("statut", e.target.value)}>
              <option value="">Tous</option>
              <option value="actifs">Actifs (non résolus)</option>
              {Object.entries(STATUTS_INCIDENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            Type d'attaque
            <select value={filtres.type} onChange={(e) => changer("type", e.target.value)}>
              <option value="">Tous</option>
              {Object.entries(TYPES_ATTAQUE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            IP source
            <input value={filtres.ip_source} onChange={(e) => changer("ip_source", e.target.value)} placeholder="ex. 203.0.113" />
          </label>
          <label>
            Équipement visé
            <select value={filtres.equipement} onChange={(e) => changer("equipement", e.target.value)}>
              <option value="">Tous</option>
              {eq?.equipements.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
            </select>
          </label>
          <button className="bouton secondaire" onClick={() => setParams({})}>Réinitialiser</button>
        </div>

        <Erreur erreur={erreur} />
        {chargement && !donnees ? (
          <Chargement />
        ) : (
          donnees && (
            <>
              <p className="discret">{donnees.total} incident(s) · cliquez sur une ligne pour ouvrir le détail</p>
              <div className="defilement">
                <table className="tableau">
                  <thead>
                    <tr><th>Référence</th><th>Date</th><th>Gravité</th><th>Type d'attaque</th><th>IP source</th><th>Équipement visé</th><th>Événements</th><th>Statut</th></tr>
                  </thead>
                  <tbody>
                    {donnees.incidents.map((i) => (
                      <tr key={i.id} className="cliquable" onClick={() => navigate(`/incidents/${i.id}`)}>
                        <td className="mono">{i.id}</td>
                        <td>{formatDate(i.date)}</td>
                        <td><BadgeGravite niveau={i.niveau} score={i.score} /></td>
                        <td>{TYPES_ATTAQUE[i.type_attaque]}</td>
                        <td className="mono">{i.source.ip}</td>
                        <td>{i.cible.nom}</td>
                        <td>{i.nb_evenements}</td>
                        <td><span className={`statut-incident ${i.statut}`}>{STATUTS_INCIDENT[i.statut]}</span></td>
                      </tr>
                    ))}
                    {donnees.incidents.length === 0 && <tr><td colSpan="8" className="discret">Aucun incident ne correspond aux filtres.</td></tr>}
                  </tbody>
                </table>
              </div>
            </>
          )
        )}
      </section>
    </div>
  );
}
