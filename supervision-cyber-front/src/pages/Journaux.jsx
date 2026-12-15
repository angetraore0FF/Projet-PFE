import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { getJournaux, getEquipements } from "../api/services.js";
import { RAFRAICHISSEMENT_PAGES_MS } from "../api/config.js";
import { useDonnees } from "../utils/useDonnees.js";
import { SOURCES_JOURNAUX, NIVEAUX_JOURNAUX, TYPES_ATTAQUE, formatHeure, formatDate } from "../utils/format.js";
import BadgeGravite from "../components/BadgeGravite.jsx";
import GraphiqueVolume from "../components/GraphiqueVolume.jsx";
import { Chargement, Erreur } from "../components/Etat.jsx";

const PERIODES = { 1: "1 h", 6: "6 h", 24: "24 h" };
const FILTRES_VIDES = { source: "", niveau: "", equipement: "", recherche: "", suspects: "" };

// Analyse des journaux (logs) centralisés par le SIEM, toutes sources confondues.
export default function Journaux() {
  const [periode, setPeriode] = useState(24);
  const [filtres, setFiltres] = useState(FILTRES_VIDES);
  const [limite, setLimite] = useState(100);
  const [ouverte, setOuverte] = useState(null); // ligne dont on affiche le détail

  const { donnees, erreur, chargement, recharger } = useDonnees(
    () => getJournaux({ periode, limite, ...filtres }),
    [periode, limite, JSON.stringify(filtres)],
    RAFRAICHISSEMENT_PAGES_MS
  );
  const { donnees: eq } = useDonnees(getEquipements);

  const changer = (cle, valeur) => {
    setFiltres({ ...filtres, [cle]: valeur });
    setLimite(100);
  };

  if (chargement && !donnees) return <Chargement />;
  if (!donnees) return <Erreur erreur={erreur} />;

  const st = donnees.statistiques;
  const alertes = st.par_niveau.avertissement + st.par_niveau.erreur + st.par_niveau.critique;
  const sourcesActives = Object.values(st.par_source).filter((n) => n > 0).length;
  const maxSource = Math.max(...Object.values(st.par_source), 1);
  const filtreActif = Object.values(filtres).some((v) => v);

  return (
    <div className="page">
      <div className="titre-page">
        <h1>Analyse des journaux</h1>
        <div className="groupe-boutons" role="group" aria-label="Période">
          {Object.entries(PERIODES).map(([h, libelle]) => (
            <button key={h} className={Number(h) === periode ? "actif" : ""} onClick={() => setPeriode(Number(h))}>
              {libelle}
            </button>
          ))}
          <button onClick={recharger} title="Actualiser">↻</button>
        </div>
      </div>
      <Erreur erreur={erreur} />

      {/* Indicateurs */}
      <section className="grille-tuiles petite">
        <div className="tuile">
          <span className="tuile-libelle">Lignes collectées ({PERIODES[periode]})</span>
          <span className="tuile-valeur">{st.total}</span>
        </div>
        <button className={`tuile cliquable ${filtres.suspects ? "active" : ""}`} style={{ borderTopColor: "#dc3c3d" }}
          onClick={() => changer("suspects", filtres.suspects ? "" : "true")}>
          <span className="tuile-libelle">Lignes suspectes</span>
          <span className="tuile-valeur">{st.suspects}</span>
          <span className="discret">{st.total ? ((st.suspects / st.total) * 100).toFixed(1) : 0} % · rattachées à un incident</span>
        </button>
        <div className="tuile" style={{ borderTopColor: "#fbb315" }}>
          <span className="tuile-libelle">Avertissements et erreurs</span>
          <span className="tuile-valeur">{alertes}</span>
          <span className="discret">dont {st.par_niveau.erreur + st.par_niveau.critique} erreurs ou critiques</span>
        </div>
        <div className="tuile" style={{ borderTopColor: "#2b8a3e" }}>
          <span className="tuile-libelle">Sources actives</span>
          <span className="tuile-valeur">{sourcesActives} / {Object.keys(SOURCES_JOURNAUX).length}</span>
        </div>
      </section>

      {/* Volume dans le temps + répartition par source */}
      <section className="grille-2">
        <div className="carte">
          <h2>Volume des journaux</h2>
          <GraphiqueVolume donnees={st.par_tranche} trancheMinutes={st.tranche_minutes} />
        </div>
        <div className="carte">
          <h2>Répartition par source</h2>
          <p className="discret petit">Cliquez sur une source pour filtrer la liste.</p>
          <div className="barres">
            {Object.entries(SOURCES_JOURNAUX).map(([cle, libelle]) => (
              <button key={cle} className={`barre ${filtres.source === cle ? "active" : ""}`}
                onClick={() => changer("source", filtres.source === cle ? "" : cle)}>
                <span className="barre-libelle">{libelle}</span>
                <span className="barre-piste"><span style={{ width: `${(st.par_source[cle] / maxSource) * 100}%` }} /></span>
                <span className="barre-valeur">{st.par_source[cle]}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Ce qui ressort de l'analyse */}
      <section className="grille-2 egal">
        <div className="carte">
          <h2>Adresses IP les plus actives</h2>
          <p className="discret petit">Hors lignes d'information. Cliquez pour voir leurs lignes.</p>
          <table className="tableau compact">
            <thead><tr><th>Adresse IP</th><th>Lignes</th><th>Suspectes</th></tr></thead>
            <tbody>
              {st.top_ip_sources.map((i) => (
                <tr key={i.ip} className="cliquable" onClick={() => changer("recherche", i.ip)}>
                  <td className="mono">{i.ip}</td>
                  <td>{i.nombre}</td>
                  <td>{i.suspects > 0 ? <strong className="texte-alerte">⚠ {i.suspects}</strong> : "0"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="carte">
          <h2>Événements les plus fréquents</h2>
          <table className="tableau compact">
            <thead><tr><th>Événement</th><th>Occurrences</th></tr></thead>
            <tbody>
              {st.top_evenements.map((e) => (
                <tr key={e.evenement}><td>{e.evenement}</td><td>{e.nombre}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Liste des lignes */}
      <section className="carte">
        <h2>Lignes de journaux</h2>
        <div className="filtres">
          <label>
            Recherche
            <input value={filtres.recherche} onChange={(e) => changer("recherche", e.target.value)} placeholder="IP, compte, texte…" />
          </label>
          <label>
            Source
            <select value={filtres.source} onChange={(e) => changer("source", e.target.value)}>
              <option value="">Toutes</option>
              {Object.entries(SOURCES_JOURNAUX).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>
            Niveau
            <select value={filtres.niveau} onChange={(e) => changer("niveau", e.target.value)}>
              <option value="">Tous</option>
              {Object.entries(NIVEAUX_JOURNAUX).map(([k, v]) => <option key={k} value={k}>{v.libelle}</option>)}
            </select>
          </label>
          <label>
            Équipement
            <select value={filtres.equipement} onChange={(e) => changer("equipement", e.target.value)}>
              <option value="">Tous</option>
              {eq?.equipements.map((e) => <option key={e.id} value={e.id}>{e.nom}</option>)}
            </select>
          </label>
          <label className="radio case">
            <input type="checkbox" checked={!!filtres.suspects} onChange={(e) => changer("suspects", e.target.checked ? "true" : "")} />
            Suspectes uniquement
          </label>
          {filtreActif && <button className="bouton secondaire" onClick={() => setFiltres(FILTRES_VIDES)}>Réinitialiser</button>}
        </div>

        <p className="discret">
          {donnees.total} ligne(s) · affichage des {Math.min(limite, donnees.total)} plus récentes · cliquez sur une ligne pour voir le log brut
        </p>
        <div className="defilement">
          <table className="tableau compact">
            <thead>
              <tr><th>Heure</th><th>Source</th><th>Équipement</th><th>Niveau</th><th>Événement</th><th>Message</th><th>Analyse</th></tr>
            </thead>
            <tbody>
              {donnees.entrees.map((l) => (
                <Fragment key={l.id}>
                  <tr className={`cliquable ${l.suspect ? "ligne-suspecte" : ""}`} onClick={() => setOuverte(ouverte === l.id ? null : l.id)}>
                    <td className="mono" title={formatDate(l.date)}>{formatHeure(l.date)}</td>
                    <td>{SOURCES_JOURNAUX[l.source]}</td>
                    <td>{l.equipement.nom}</td>
                    <td><span className={`badge-statut ${NIVEAUX_JOURNAUX[l.niveau].classe}`}>{NIVEAUX_JOURNAUX[l.niveau].libelle}</span></td>
                    <td>{l.evenement}</td>
                    <td>{l.message}</td>
                    <td>{l.suspect ? <strong className="texte-alerte">⚠ Suspect</strong> : <span className="discret">—</span>}</td>
                  </tr>
                  {ouverte === l.id && (
                    <tr className="detail-log">
                      <td colSpan="7">
                        <div className="detail-log-contenu">
                          <div>
                            <strong>Log brut</strong>
                            <pre className="json">{l.brut}</pre>
                            <small className="discret">
                              {l.id} · {formatDate(l.date)}
                              {l.ip_source && <> · IP source <span className="mono">{l.ip_source}</span></>}
                              {l.utilisateur && <> · compte <span className="mono">{l.utilisateur}</span></>}
                            </small>
                          </div>
                          <div>
                            <strong>Analyse</strong>
                            {l.analyse ? (
                              <>
                                <p>Cette ligne a déclenché la règle : <em>{l.analyse.regle}</em>.</p>
                                <p>Type identifié : <strong>{TYPES_ATTAQUE[l.analyse.type_attaque]}</strong>{" "}
                                  <BadgeGravite niveau={l.analyse.niveau_incident} /></p>
                                <Link to={`/incidents/${l.analyse.incident_id}`}>Ouvrir l'incident {l.analyse.incident_id} →</Link>
                              </>
                            ) : (
                              <p className="discret">Aucune règle de détection déclenchée : activité considérée comme normale.</p>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
              {donnees.entrees.length === 0 && <tr><td colSpan="7" className="discret">Aucune ligne ne correspond aux filtres.</td></tr>}
            </tbody>
          </table>
        </div>
        {donnees.total > limite && (
          <button className="bouton secondaire plus" onClick={() => setLimite(limite + 100)}>Afficher 100 lignes de plus</button>
        )}
      </section>
    </div>
  );
}
