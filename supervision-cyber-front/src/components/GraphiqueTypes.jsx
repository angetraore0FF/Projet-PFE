import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import { TYPES_ATTAQUE } from "../utils/format.js";

// Répartition des incidents par type d'attaque identifié par l'IA.
export default function GraphiqueTypes({ donnees }) {
  const lignes = Object.entries(TYPES_ATTAQUE).map(([cle, libelle]) => ({ libelle, nombre: donnees[cle] || 0 }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={lignes} layout="vertical" margin={{ top: 4, right: 32, left: 8, bottom: 4 }}>
        <XAxis type="number" hide allowDecimals={false} />
        <YAxis type="category" dataKey="libelle" width={130} tick={{ fontSize: 12, fill: "#333" }} stroke="#c2c2c2" />
        <Tooltip cursor={{ fill: "rgba(0,0,0,0.04)" }} formatter={(v) => [v, "Incidents"]} />
        <Bar dataKey="nombre" fill="#3b6fd8" radius={[0, 4, 4, 0]} maxBarSize={22}>
          <LabelList dataKey="nombre" position="right" fontSize={12} fill="#333" />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
