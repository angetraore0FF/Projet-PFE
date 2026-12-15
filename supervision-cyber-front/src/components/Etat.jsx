// Petits composants d'état réutilisés sur toutes les pages
export function Chargement() {
  return <div className="etat">Chargement…</div>;
}

export function Erreur({ erreur }) {
  if (!erreur) return null;
  return <div className="etat erreur">⚠ {erreur.message}</div>;
}
