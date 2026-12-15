import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, MemoryRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./auth/AuthContext.jsx";
import "./styles.css";

// HashRouter : les adresses sont du type /#/incidents (aucune config serveur).
// MemoryRouter n'est utilisé que pour l'aperçu en ligne (VITE_APERCU=1).
const Routeur = import.meta.env.VITE_APERCU ? MemoryRouter : HashRouter;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Routeur>
      <AuthProvider>
        <App />
      </AuthProvider>
    </Routeur>
  </React.StrictMode>
);
