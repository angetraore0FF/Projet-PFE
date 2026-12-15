import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const heure = (iso) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

// Volume de lignes de journaux par tranche de temps : normales / suspectes.
export default function GraphiqueVolume({ donnees, trancheMinutes }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={donnees} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="#e7e7e7" vertical={false} />
        <XAxis dataKey="debut" tickFormatter={heure} tick={{ fontSize: 12, fill: "#555" }} stroke="#c2c2c2" minTickGap={16} />
        <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#555" }} stroke="#c2c2c2" />
        <Tooltip
          labelFormatter={(d) => `${heure(d)} (tranche de ${trancheMinutes} min)`}
          itemStyle={{ color: "#1f2430" }}
          cursor={{ fill: "rgba(0,0,0,0.04)" }}
        />
        <Legend formatter={(t) => <span style={{ color: "#1f2430" }}>{t}</span>} />
        <Bar dataKey="normaux" name="Lignes normales" stackId="v" fill="#3b6fd8" stroke="#fff" maxBarSize={22} />
        <Bar dataKey="suspects" name="Lignes suspectes" stackId="v" fill="#dc3c3d" stroke="#fff" maxBarSize={22} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
