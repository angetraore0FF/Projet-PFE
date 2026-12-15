import { API_URL, MODE_DEMO } from "./config.js";
import { mockRequest } from "./mock/mockServer.js";

// Le jeton de session est conservé ici après la connexion.
let jeton = null;
export function definirJeton(nouveauJeton) {
  jeton = nouveauJeton;
}

// Erreur enrichie avec le code HTTP (401, 403, 404…)
export class ErreurApi extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Envoie une requête REST/JSON au back-end.
 * En mode démo, la même requête est traitée par le faux serveur (mockServer.js),
 * qui répond avec les mêmes formats JSON que le vrai back-end.
 */
export async function requete(methode, chemin, corps) {
  if (MODE_DEMO) {
    const { status, data } = await mockRequest(methode, chemin, corps, jeton);
    return traiterReponse(status, data);
  }

  const reponse = await fetch(API_URL + chemin, {
    method: methode,
    headers: {
      "Content-Type": "application/json",
      ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
    },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  const data = reponse.status === 204 ? null : await reponse.json().catch(() => null);
  return traiterReponse(reponse.status, data);
}

function traiterReponse(status, data) {
  if (status >= 200 && status < 300) return data;
  if (status === 401) {
    // Session expirée ou invalide : l'application revient à l'écran de connexion
    window.dispatchEvent(new Event("session-expiree"));
  }
  throw new ErreurApi(status, data?.message || "Erreur de communication avec le serveur.");
}
