// src/components/StatsPanel.tsx
import React from "react";
import type { StatsArbre } from "../wasm/bridge";

interface Props {
  stats: StatsArbre;
}

export default function StatsPanel({ stats }: Props) {
  const lignes: [string, React.ReactNode][] = [
    ["taille", <span className="text-green2 font-bold">{stats.taille}</span>],
    ["hauteur", <span className="text-green2 font-bold">{stats.hauteur}</span>],
    [
      "feuilles",
      <span className="text-green2 font-bold">{stats.nbFeuilles}</span>,
    ],
    [
      "équilibré",
      stats.estEquilibre ? (
        <span className="text-green2 font-bold">✓ oui</span>
      ) : (
        <span className="text-red   font-bold">✗ non</span>
      ),
    ],
    [
      "minimum",
      <span className="text-green2 font-bold">
        {stats.min !== null ? stats.min : "—"}
      </span>,
    ],
    [
      "maximum",
      <span className="text-green2 font-bold">
        {stats.max !== null ? stats.max : "—"}
      </span>,
    ],
  ];

  return (
    <div className="flex divide-x divide-border bg-bg3 border border-border">
      {lignes.map(([label, val]) => (
        <div
          key={label}
          className="flex justify-between items-center flex-col px-2 py-1"
        >
          <span className="text-[xs] font-mono">{val}</span>
          <span className="text-text3 text-[9px] uppercase tracking-widest">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
}
