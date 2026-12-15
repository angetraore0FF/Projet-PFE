import { GRAVITE } from "../utils/gravite.js";

// Badge coloré + icône + texte : la couleur n'est jamais la seule information.
export default function BadgeGravite({ niveau, score }) {
  const g = GRAVITE[niveau];
  if (!g) return null;
  return (
    <span className="badge-gravite" style={{ background: g.couleur, color: g.texte }}>
      <span aria-hidden="true">{g.icone}</span> {g.libelle}
      {score !== undefined && <strong> · {Number(score).toFixed(1)}/10</strong>}
    </span>
  );
}
