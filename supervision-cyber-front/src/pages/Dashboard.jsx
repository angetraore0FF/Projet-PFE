import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getTableauDeBord } from "../api/services.js";
import { RAFRAICHISSEMENT_PAGES_MS } from "../api/config.js";
import { useDonnees } from "../utils/useDonnees.js";
import { useAuth } from "../auth/AuthContext.jsx";
import { peutAcceder } from "../utils/roles.js";
import { GRAVITE, NIVEAUX } from "../utils/gravite.js";
import { TYPES_ATTAQUE, formatDate, depuis } from "../utils/format.js";
import BadgeGravite from "../components/BadgeGravite.jsx";
import GraphiqueEvolution from "../components/GraphiqueEvolution.jsx";
import GraphiqueTypes from "../components/GraphiqueTypes.jsx";
import { Chargement, Erreur } from "../components/Etat.jsx";

// Objectif affiché sous le délai moyen de détection
const OBJECTIF_DELAI_S = 15;

export default function Dashboard() {
  const { utilisateur } = useAuth();
  const navigate = useNavigate();
  const [periode, setPeriode] = useState("7j");
  const { donnees, erreur, chargement } = useDonnees(() => getTableauDeBord(periode), [periode], RAFRAICHISSEMENT_PAGES_MS);
  // Seuls l'administrateur et l'analyste peuvent ouvrir le détail des incidents
  const voitDetail = peutAcceder(utilisateur.role, "incidents");

  if (chargement && !donnees) return <Chargement />;
  if (!donnees) return <Erreur erreur={erreur} />;

  const {
    incidents_actifs_par_gravite: actifs, equipements, delai_moyen_detection_s: delai,
    collecte, derniers_incidents, evolution, incidents_par_type,
  } = donnees;
  const totalActifs = NIVEAUX.reduce((t, n) => t + actifs[n], 0);

  return (
    <div className="page">
      <div className="titre-page">
        <h1>Tableau de bord</h1>
        {!voitDetail && <span className="pastille-lecture">Lecture seule</span>}
      </div>
      <Erreur erreur={erreur} />

      {/* ---------------- 4 cartes KPI ---------------- */}
      <section className="grille-kpi">
        <div className="tuile">
          <span className="tuile-libelle">Incidents actifs par gravité</span>
          <span className="tuile-valeur">{totalActifs}</span>
          <div className="kpi-gravites">
            {[...NIVEAUX].reverse().map((n) => {
              const contenu = (
                <>
                  <span className="pastille" style={{ background: GRAVITE[n].couleur }} aria-hidden="true" />
                  <strong>{actifs[n]}</strong> {GRAVITE[n].libelle}
                </>
              );
              return voitDetail ? (
                <Link key={n} to={`/incidents?niveau=${n}&statut=actifs`}>{contenu}</Link>
              ) : (
                <span key={n}>{contenu}</span>
              );
            })}
          </div>
        </div>

        <div className="tuile">
          <span className="tuile-libelle">Équipements supervisés</span>
          <span className="tuile-valeur">
            {equipements.en_ligne} <small>en ligne</small> / {equipements.hors_ligne} <small>hors ligne</small>
          </span>
          {peutAcceder(utilisateur.role, "equipements")
            ? <Link to="/equipements">voir la disponibilité →</Link>
            : <span className="discret">{equipements.total} équipements au total</span>}
        </div>

        <div className="tuile">
          <span className="tuile-libelle">Délai moyen de détection</span>
          <span className="tuile-valeur">{delai.toLocaleString("fr-FR")} s</span>
          <span className={delai < OBJECTIF_DELAI_S ? "texte-ok" : "texte-alerte"}>
            {delai < OBJECTIF_DELAI_S ? "✓" : "⚠"} objectif &lt; {OBJECTIF_DELAI_S} s · 7 derniers jours
          </span>
        </div>

        <div className="tuile">
          <span className="tuile-libelle">Statut de la collecte</span>
          {collecte.map((c) => (
            <div key={c.nom} className="ligne-collecte">
              <span>{c.nom}</span>
              <span className={`badge-statut ${c.statut === "actif" ? "ok" : "ko"}`}>
                {c.statut === "actif" ? "● Actif" : "✖ Inactif"}
              </span>
              <small className="discret">reçu {depuis(c.derniere_reception)}</small>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Graphiques ---------------- */}
      <section className="grille-2">
        <div className="carte">
          <div className="titre-carte">
            <h2>Évolution des incidents</h2>
            <div className="groupe-boutons" role="group" aria-label="Période">
              <button className={periode === "24h" ? "actif" : ""} onClick={() => setPeriode("24h")}>24 h</button>
              <button className={periode === "7j" ? "actif" : ""} onClick={() => setPeriode("7j")}>7 jours</button>
            </div>
          </div>
          <GraphiqueEvolution donnees={evolution} periode={periode} />
        </div>
        <div className="carte">
          <h2>Incidents par type d'attaque</h2>
          <GraphiqueTypes donnees={incidents_par_type} />
        </div>
      </section>

      {/* ---------------- Derniers incidents : 1 clic vers le détail ---------------- */}
      <section className="carte">
        <div className="titre-carte">
          <h2>Derniers incidents détectés</h2>
          {voitDetail && <Link to="/incidents">Voir tout le journal →</Link>}
        </div>
        <div className="defilement">
          <table className="tableau">
            <thead>
              <tr>
                <th>Horodatage</th><th>Type identifié par l'IA</th><th>IP source</th><th>Cible</th><th>Score CVSS</th>
                {voitDetail && <th />}
              </tr>
            </thead>
            <tbody>
              {derniers_incidents.map((i) => (
                <tr
                  key={i.id}
                  className={voitDetail ? "cliquable" : ""}
                  onClick={voitDetail ? () => navigate(`/incidents/${i.id}`) : undefined}
                >
                  <td>{formatDate(i.date)}</td>
                  <td>
                    {TYPES_ATTAQUE[i.type_attaque]}
                    <br />
                    <small className="discret">
                      {i.ia.origine === "ia" ? `confiance ${Math.round(i.ia.confiance * 100)} %` : "règle de détection"}
                    </small>
                  </td>
                  <td className="mono">{i.source.ip}</td>
                  <td>{i.cible.nom}</td>
                  <td><BadgeGravite niveau={i.niveau} score={i.score} /></td>
                  {voitDetail && <td><Link to={`/incidents/${i.id}`} onClick={(e) => e.stopPropagation()}>Détail →</Link></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
