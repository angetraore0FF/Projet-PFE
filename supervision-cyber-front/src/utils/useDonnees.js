import { useCallback, useEffect, useState } from "react";

/**
 * Petit hook réutilisable : appelle une fonction de l'API, garde le résultat,
 * l'erreur éventuelle, et peut rafraîchir automatiquement toutes les X ms.
 *   const { donnees, erreur, chargement, recharger } = useDonnees(getEquipements, [], 60000);
 */
export function useDonnees(appel, dependances = [], intervalleMs = 0) {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [derniereReussite, setDerniereReussite] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const charger = useCallback(appel, dependances);

  const recharger = useCallback(async () => {
    try {
      const resultat = await charger();
      setDonnees(resultat);
      setErreur(null);
      setDerniereReussite(new Date().toISOString());
    } catch (e) {
      setErreur(e); // on garde les anciennes données affichées
    } finally {
      setChargement(false);
    }
  }, [charger]);

  useEffect(() => {
    setChargement(true);
    recharger();
    if (!intervalleMs) return;
    const id = setInterval(recharger, intervalleMs);
    return () => clearInterval(id);
  }, [recharger, intervalleMs]);

  return { donnees, erreur, chargement, recharger, derniereReussite };
}
