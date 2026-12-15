import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { MENU, LIBELLES_ROLES, peutAcceder } from "../utils/roles.js";
import { MODE_DEMO } from "../api/config.js";
import Notifications from "./Notifications.jsx";

// Structure commune : menu latéral (filtré selon le rôle) + en-tête + contenu.
export default function Layout() {
  const { utilisateur, seDeconnecter } = useAuth();
  const menu = MENU.filter((m) => peutAcceder(utilisateur.role, m.ecran));
  const voitAlertes = peutAcceder(utilisateur.role, "incidents");

  return (
    <div className="appli">
      <aside className="menu-lateral">
        <div className="logo">🛡 Supervision<span>Cyber</span></div>
        <nav>
          {menu.map((m) => (
            <NavLink key={m.chemin} to={m.chemin} end={m.chemin === "/"}>
              <span className="icone" aria-hidden="true">{m.icone}</span> {m.libelle}
            </NavLink>
          ))}
        </nav>
        {MODE_DEMO && <div className="pastille-demo">Mode démo · données simulées</div>}
      </aside>

      <div className="colonne">
        <header className="entete">
          <div />
          <div className="entete-droite">
            {voitAlertes && <Notifications />}
            <div className="profil">
              <strong>{utilisateur.nom}</strong>
              <small>{LIBELLES_ROLES[utilisateur.role]}</small>
            </div>
            <button className="bouton secondaire" onClick={() => seDeconnecter()}>Déconnexion</button>
          </div>
        </header>
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
