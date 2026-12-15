import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import RequireRole from "./auth/RequireRole.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Equipements from "./pages/Equipements.jsx";
import Incidents from "./pages/Incidents.jsx";
import IncidentDetail from "./pages/IncidentDetail.jsx";
import Journaux from "./pages/Journaux.jsx";
import Administration from "./pages/Administration.jsx";
import NotFound from "./pages/NotFound.jsx";

// Chaque route protégée indique l'écran correspondant (voir utils/roles.js).
// RequireRole redirige vers /login si personne n'est connecté,
// ou affiche "Accès refusé" si le rôle ne permet pas l'écran.
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<RequireRole ecran="dashboard"><Layout /></RequireRole>}>
        <Route index element={<Dashboard />} />
        <Route path="equipements" element={<RequireRole ecran="equipements"><Equipements /></RequireRole>} />
        <Route path="incidents" element={<RequireRole ecran="incidents"><Incidents /></RequireRole>} />
        <Route path="incidents/:id" element={<RequireRole ecran="incidents"><IncidentDetail /></RequireRole>} />
        <Route path="journaux" element={<RequireRole ecran="journaux"><Journaux /></RequireRole>} />
        <Route path="administration" element={<RequireRole ecran="administration"><Administration /></RequireRole>} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
