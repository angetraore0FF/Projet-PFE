import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { GRAVITE, NIVEAUX } from "../utils/gravite.js";

// Évolution des incidents, barres empilées par gravité.
// periode = "24h" (une barre par heure) ou "7j" (une barre par jour).
export default function GraphiqueEvolution({ donnees, periode }) {
  const etiquette = (iso) =>
    periode === "24h"
      ? new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit" })
      : new Date(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit" });
  const titreBulle = (iso) =>
    periode === "24h"
      ? `${new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} – 1 h`
      : new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={donnees} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid stroke="#e7e7e7" vertical={false} />
          <XAxis dataKey="debut" tickFormatter={etiquette} tick={{ fontSize: 12, fill: "#555" }} stroke="#c2c2c2" minTickGap={8} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#555" }} stroke="#c2c2c2" />
          <Tooltip
            labelFormatter={titreBulle}
            cursor={{ fill: "rgba(0,0,0,0.04)" }}
            itemStyle={{ color: "#1f2430" }}
            itemSorter={(item) => -NIVEAUX.indexOf(item.dataKey)}
          />
          <Legend itemSorter={null} formatter={(texte) => <span style={{ color: "#1f2430" }}>{texte}</span>} />
          {NIVEAUX.map((n, i) => (
            <Bar
              key={n}
              dataKey={n}
              name={GRAVITE[n].libelle}
              stackId="gravite"
              fill={GRAVITE[n].couleur}
              stroke="#ffffff"
              strokeWidth={1}
              maxBarSize={32}
              radius={i === NIVEAUX.length - 1 ? [4, 4, 0, 0] : 0}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>

      {/* Version tableau, pour l'accessibilité et la lecture précise */}
      <details className="donnees-brutes">
        <summary>Voir les données en tableau</summary>
        <table className="tableau compact">
          <thead>
            <tr><th>{periode === "24h" ? "Heure" : "Jour"}</th>{NIVEAUX.map((n) => <th key={n}>{GRAVITE[n].libelle}</th>)}</tr>
          </thead>
          <tbody>
            {donnees.map((l) => (
              <tr key={l.debut}><td>{titreBulle(l.debut)}</td>{NIVEAUX.map((n) => <td key={n}>{l[n]}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
