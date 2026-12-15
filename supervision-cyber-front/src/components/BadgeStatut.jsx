import { STATUTS_EQUIPEMENT } from "../utils/format.js";

export default function BadgeStatut({ statut }) {
  const s = STATUTS_EQUIPEMENT[statut] || { libelle: statut, classe: "" };
  return <span className={`badge-statut ${s.classe}`}>{s.libelle}</span>;
}
