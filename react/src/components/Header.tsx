import type { StatsArbre } from "../wasm/bridge";
import StatsPanel from "./StatsPanel";

type HeaderType = {
  stats: StatsArbre;
};

export default function Header({ stats }: HeaderType) {
  return (
    <header
      className="flex items-center justify-between h-fit
                       border-b border-border bg-bg2 shrink-0"
    >
      <div className="flex items-center flex-1 h-full">
        <div className="max-w-75 h-full w-full px-4 flex gap-2 border-r border-border items-center">
          <svg
            className="w-6 h-6 text-green2"
            viewBox="0 0 32 32"
            fill="none"
            stroke="currentColor"
          >
            <circle cx="16" cy="6" r="4.5" strokeWidth="1.6" />
            <circle cx="7" cy="25" r="3.5" strokeWidth="1.6" />
            <circle cx="25" cy="25" r="3.5" strokeWidth="1.6" />
            <line x1="16" y1="10.5" x2="7" y2="21.5" strokeWidth="1.4" />
            <line x1="16" y1="10.5" x2="25" y2="21.5" strokeWidth="1.4" />
          </svg>
          <span className="font-sans font-bold text-lg  tracking-widest">
            A<span className="text-green2">and</span>B
          </span>
        </div>
        <StatsPanel stats={stats} />
      </div>
      <div className="flex items-center gap-4 text-xs text-text3 p-2">
        <span className="hidden sm:block text-white text-shadow-white text-shadow-[0_0_12px]">
          ABEME Clara &amp; BITIE Carol
        </span>
        <span className="hidden sm:block text-border">·</span>
        <span className="hidden sm:block">2025-2026</span>
      </div>
    </header>
  );
}
