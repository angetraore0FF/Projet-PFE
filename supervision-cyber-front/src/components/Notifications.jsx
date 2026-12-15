import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getAlertes } from "../api/services.js";
import { RAFRAICHISSEMENT_ALERTES_MS } from "../api/config.js";
import { GRAVITE } from "../utils/gravite.js";
import { TYPES_ATTAQUE, formatDate } from "../utils/format.js";
import BadgeGravite from "./BadgeGravite.jsx";

/**
 * Interroge régulièrement /api/alertes pour récupérer les nouveaux incidents
 * de gravité élevée ou critique, et les affiche :
 *   - en "toast" (encadré en haut à droite),
 *   - dans la cloche de l'en-tête (liste des alertes non lues).
 */
export default function Notifications() {
  const [alertes, setAlertes] = useState([]); // non lues
  const [toasts, setToasts] = useState([]);
  const [ouvert, setOuvert] = useState(false);
  const depuis = useRef(new Date().toISOString());

  useEffect(() => {
    const verifier = async () => {
      try {
        const { alertes: nouvelles } = await getAlertes(depuis.current);
        if (nouvelles.length === 0) return;
        depuis.current = nouvelles[0].date;
        setAlertes((a) => [...nouvelles, ...a]);
        setToasts((t) => [...nouvelles, ...t].slice(0, 3));
      } catch {
        /* on réessaiera au prochain passage */
      }
    };
    const id = setInterval(verifier, RAFRAICHISSEMENT_ALERTES_MS);
    return () => clearInterval(id);
  }, []);

  // Les toasts disparaissent seuls après 12 secondes
  useEffect(() => {
    if (toasts.length === 0) return;
    const id = setTimeout(() => setToasts((t) => t.slice(0, -1)), 12000);
    return () => clearTimeout(id);
  }, [toasts]);

  const fermerToast = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  return (
    <>
      <div className="cloche">
        <button
          className="bouton-cloche"
          onClick={() => setOuvert(!ouvert)}
          aria-label={`${alertes.length} alerte(s) non lue(s)`}
        >
          🔔 {alertes.length > 0 && <span className="compteur">{alertes.length}</span>}
        </button>
        {ouvert && (
          <div className="menu-alertes">
            <div className="menu-alertes-titre">
              <strong>Alertes élevées et critiques</strong>
              {alertes.length > 0 && <button className="lien" onClick={() => setAlertes([])}>Tout marquer comme lu</button>}
            </div>
            {alertes.length === 0 && <p className="discret">Aucune nouvelle alerte depuis votre connexion.</p>}
            {alertes.map((a) => (
              <Link key={a.id} to={`/incidents/${a.id}`} className="ligne-alerte" onClick={() => setOuvert(false)}>
                <BadgeGravite niveau={a.niveau} />
                <span>{a.titre} – {a.cible.nom}</span>
                <small className="discret">{formatDate(a.date)}</small>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="zone-toasts" role="status" aria-live="assertive">
        {toasts.map((a) => (
          <div key={a.id} className="toast" style={{ borderLeftColor: GRAVITE[a.niveau].couleur }}>
            <div className="toast-entete">
              <BadgeGravite niveau={a.niveau} score={a.score} />
              <button className="lien" onClick={() => fermerToast(a.id)} aria-label="Fermer">✕</button>
            </div>
            <strong>{TYPES_ATTAQUE[a.type_attaque]} sur {a.cible.nom}</strong>
            <p>Source {a.source.ip} · {a.id}</p>
            <Link to={`/incidents/${a.id}`} onClick={() => fermerToast(a.id)}>Voir le détail →</Link>
          </div>
        ))}
      </div>
    </>
  );
}
