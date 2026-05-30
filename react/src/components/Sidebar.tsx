// src/components/Sidebar.tsx
import React, { useState, useRef } from "react";
import StatsPanel from "./StatsPanel";
import { toast } from "./Toast";
import type { StatsArbre } from "../wasm/bridge";
import {
  BoxesIcon,
  FileTextIcon,
  FolderClosed,
  Search,
  Sparkles,
  TreePalmIcon,
} from "lucide-react";

// Type des actions passées par le parent (App.tsx)
interface SidebarProps {
  stats: StatsArbre;
  onInserer: (v: number) => void;
  onInsererMulti: (vals: number[]) => void;
  onSupprimer: (v: number) => void;
  onRechercher: (v: number) => void;
  onVider: () => void;
  onAleatoire: (n: number) => void;
  onInfixe: () => number[];
  onPrefixe: () => number[];
  onPostfixe: () => number[];
  onChemins: () => string[];
  onEquilibrer: () => void;
  onVerifierAbr: () => boolean;
  onSauvegarder: () => void;
  onCharger: (octets: Uint8Array) => boolean;
  onImporterListe: (texte: string) => number;
}

// ── Composant accordéon réutilisable ─────────────────
function Section({
  titre,
  icone,
  couleur,
  children,
  defaultOpen = false,
}: {
  titre: string;
  icone: React.ReactNode;
  couleur: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-border">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center gap-2 px-3 py-2.5 text-xs
                    text-left transition-colors relative
                    ${open ? "bg-bg3 text-text1" : "text-text2 hover:bg-bg3 hover:text-text1"}`}
      >
        {/* Barre colorée gauche quand ouvert */}
        {open && (
          <span
            className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r"
            style={{ background: couleur }}
          />
        )}
        <span style={{ color: open ? couleur : undefined }}>{icone}</span>
        <span className="flex-1 font-semibold font-sans tracking-wide">
          {titre}
        </span>
        <span
          className="text-text3 text-xs transition-transform duration-200"
          style={{ transform: open ? "rotate(90deg)" : undefined }}
        >
          ▶
        </span>
      </button>
      {/* Transition max-height pour l'animation d'ouverture */}
      <div
        style={{
          maxHeight: open ? 1000 : 0,
          overflow: "hidden",
          transition: "max-height 0.28s cubic-bezier(0.4,0,0.2,1)",
        }}
      >
        <div className="px-3 py-3 flex flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}

// ── Champ + bouton réutilisable ───────────────────────
function Field({
  placeholder,
  btnLabel,
  btnClass = "btn-green",
  onSubmit,
  type = "number",
}: {
  placeholder: string;
  btnLabel: React.ReactNode;
  btnClass?: string;
  type?: string;
  onSubmit: (val: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const go = () => {
    if (!ref.current?.value) return;
    onSubmit(ref.current.value);
    ref.current.value = "";
    ref.current.focus();
  };
  return (
    <div className="flex gap-1.5">
      <input
        ref={ref}
        type={type}
        placeholder={placeholder}
        onKeyDown={(e) => e.key === "Enter" && go()}
        className="flex-1 min-w-0 bg-bg3 border border-border rounded
                        px-2.5 py-1.5 text-xs text-text1 font-mono
                        focus:outline-none focus:border-[#333d58]
                        placeholder:text-text3"
      />
      <button
        onClick={go}
        className={`px-2.5 py-1.5 text-xs font-semibold rounded
                          border transition-all ${btnClass}`}
      >
        {btnLabel}
      </button>
    </div>
  );
}

// ── Résultat parcours / chemins ───────────────────────
function ResultBox({ content }: { content: React.ReactNode }) {
  return (
    <div
      className="bg-bg3 border border-border rounded p-2
                    max-h-40 overflow-y-auto text-xs font-mono"
    >
      {content}
    </div>
  );
}

// ── Sidebar principale ────────────────────────────────
export default function Sidebar({
  stats,
  onInserer,
  onInsererMulti,
  onSupprimer,
  onRechercher,
  onVider,
  onAleatoire,
  onInfixe,
  onPrefixe,
  onPostfixe,
  onChemins,
  onEquilibrer,
  onVerifierAbr,
  onSauvegarder,
  onCharger,
  onImporterListe,
}: SidebarProps) {
  const [parcoursResult, setParcoursResult] = useState<string | null>(null);
  const [cheminsResult, setCheminsResult] = useState<string[] | null>(null);

  return (
    <aside
      className="flex flex-col h-full overflow-hidden"
      style={{
        width: "300px",
        background: "#10131a",
        borderRight: "1px solid #1e2436",
      }}
    >
      {/* Scroll */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* ── SECTION 1 : Insérer / Supprimer ── */}
        <Section
          titre="Modifications"
          icone={<BoxesIcon size={18} />}
          couleur="#2ecc8a"
          defaultOpen
        >
          <Field
            placeholder="Valeur..."
            btnLabel="Insérer"
            btnClass="bg-green text-bg font-bold border-green
                           hover:brightness-110"
            onSubmit={(v) => {
              const n = parseInt(v, 10);
              if (isNaN(n)) {
                toast("Entier requis", "warn");
                return;
              }
              const res = { ok: true, message: "" };
              onInserer(n);
              toast(`${n} inséré`, "ok");
            }}
          />

          <div>
            <p className="text-text3 text-xs mb-1">Plusieurs valeurs</p>
            <Field
              placeholder="10 20 30 40"
              type="text"
              btnLabel="Tout insérer"
              btnClass="bg-[rgba(46,204,138,0.13)] text-green2
                             border-[rgba(46,204,138,0.3)]
                             hover:bg-[rgba(46,204,138,0.22)]"
              onSubmit={(v) => {
                const vals = v
                  .split(/[\s,;]+/)
                  .map(Number)
                  .filter((n) => !isNaN(n));
                if (!vals.length) {
                  toast("Aucun entier valide", "warn");
                  return;
                }
                onInsererMulti(vals);
                toast(`${vals.length} valeurs insérées`, "ok");
              }}
            />
          </div>

          <Field
            placeholder="Valeur à supprimer..."
            btnLabel="✕"
            btnClass="bg-[rgba(255,79,109,0.13)] text-red
                           border-[rgba(255,79,109,0.3)]
                           hover:bg-[rgba(255,79,109,0.22)]"
            onSubmit={(v) => {
              const n = parseInt(v, 10);
              if (isNaN(n)) {
                toast("Entier requis", "warn");
                return;
              }
              onSupprimer(n);
              toast(`${n} supprimé`, "ok");
            }}
          />

          <button
            onClick={() => {
              if (!confirm("Vider l'arbre ?")) return;
              onVider();
              toast("Arbre vidé", "info");
              setParcoursResult(null);
              setCheminsResult(null);
            }}
            className="w-full py-1.5 text-xs text-text3
                             border border-border rounded
                             hover:text-red hover:border-[rgba(255,79,109,0.35)]
                             transition-colors"
          >
            Réinitialiser
          </button>
        </Section>

        {/* ── SECTION 2 : Recherche ── */}
        <Section
          titre="Recherche & Chemins"
          icone={<Search size={18} />}
          couleur="#ffba3d"
        >
          <Field
            placeholder="Rechercher..."
            btnLabel="Chercher"
            btnClass="bg-[rgba(255,186,61,0.13)] text-amber
                           border-[rgba(255,186,61,0.3)]
                           hover:bg-[rgba(255,186,61,0.22)]"
            onSubmit={(v) => {
              const n = parseInt(v, 10);
              if (isNaN(n)) {
                toast("Entier requis", "warn");
                return;
              }
              onRechercher(n);
            }}
          />

          <button
            onClick={() => {
              const ch = onChemins();
              if (!ch.length) {
                toast("Arbre vide", "warn");
                return;
              }
              setCheminsResult(ch);
            }}
            className="w-full py-1.5 px-2 text-xs text-left
                             bg-bg3 border border-border rounded
                             text-text1 hover:border-[#333d58]
                             transition-colors flex items-center gap-2"
          >
            <span className="text-text3">🌿</span> Afficher les chemins
          </button>

          {cheminsResult && (
            <ResultBox
              content={
                <div className="space-y-1">
                  {cheminsResult.map((c, i) => (
                    <div key={i}>
                      <span className="text-purple">{i + 1}.</span>{" "}
                      <span className="text-teal">{c}</span>
                    </div>
                  ))}
                </div>
              }
            />
          )}
        </Section>

        {/* ── SECTION 3 : Parcours ── */}
        <Section
          titre="Parcours"
          icone={<TreePalmIcon size={18} />}
          couleur="#ffba3d"
        >
          {(["infixe", "prefixe", "postfixe"] as const).map((type) => (
            <button
              key={type}
              onClick={() => {
                const vals =
                  type === "infixe"
                    ? onInfixe()
                    : type === "prefixe"
                      ? onPrefixe()
                      : onPostfixe();
                if (!vals.length) {
                  toast("Arbre vide", "warn");
                  return;
                }
                setParcoursResult(`${type} : ${vals.join(" → ")}`);
                toast(`Parcours ${type}`, "info");
              }}
              className="w-full py-2 px-2.5 text-xs text-left
                               bg-bg3 border border-border rounded
                               hover:border-amber transition-colors
                               flex items-center gap-2"
            >
              <span className="text-text3 text-xs w-16 capitalize">{type}</span>
              <span className="text-text3 text-xs">
                {type === "infixe"
                  ? "(G → P → D)"
                  : type === "prefixe"
                    ? "(P → G → D)"
                    : "(G → D → P)"}
              </span>
            </button>
          ))}

          {parcoursResult && (
            <ResultBox
              content={
                <span className="text-green2 break-all">{parcoursResult}</span>
              }
            />
          )}
        </Section>

        {/* ── SECTION 4 : Avancé ── */}
        <Section
          titre="Avancé"
          icone={<Sparkles size={18} />}
          couleur="#b07aff"
        >
          <div>
            <p className="text-text3 text-xs mb-1">
              Insérer des valeurs aléatoires
            </p>
            <Field
              placeholder="Nb valeurs aléatoires..."
              btnLabel="🎲"
              btnClass="bg-[rgba(176,122,255,0.13)] text-purple
                           border-[rgba(176,122,255,0.3)]
                           hover:bg-[rgba(176,122,255,0.22)]"
              onSubmit={(v) => {
                const n = parseInt(v, 10);
                if (isNaN(n) || n <= 0) {
                  toast("Entrez un nombre positif", "warn");
                  return;
                }
                onAleatoire(n);
                toast(`${n} valeurs aléatoires insérées`, "ok");
              }}
            />
          </div>
          <p className="text-text2 text-xs leading-relaxed">
            Equilibrer l'arbre consiste à reconstruire l'arbre en plaçant la
            médiane à chaque racine. Hauteur minimale garantie.
          </p>

          {/* Équilibrer */}
          <button
            onClick={() => {
              onEquilibrer();
              toast("Arbre équilibré ✓", "ok");
            }}
            className="w-full flex items-center justify-center gap-2
               py-2 text-xs font-semibold rounded border
               bg-bg3 border-border text-text1
               hover:border-[#ff6b9d] hover:text-[#ff6b9d]
               transition-colors"
          >
            <span>⟳</span> Équilibrer l'arbre
          </button>

          {/* Vérifier validité ABR */}
          <button
            onClick={() => {
              const valide = onVerifierAbr();
              toast(
                valide
                  ? "✓ L'arbre est un ABR valide"
                  : "✗ Propriété ABR violée",
                valide ? "ok" : "err",
              );
            }}
            className="w-full flex items-center justify-center gap-2
               py-2 text-xs font-semibold rounded border
               bg-bg3 border-border text-text1
               hover:border-[#2ecc8a] hover:text-green2
               transition-colors"
          >
            <span>✓</span> Vérifier validité ABR
          </button>
        </Section>
        <Section
          titre="Fichier"
          icone={<FileTextIcon size={18} />}
          couleur="#ff6b9d"
        >
          {/* Sauvegarder */}
          <div>
            <p className="text-text3 text-xs uppercase tracking-widest mb-2">
              Sauvegarder
            </p>
            <button
              onClick={() => {
                const ok = onSauvegarder();
                // onSauvegarder() retourne void — le toast est dans bridge.ts
                toast("Arbre sauvegardé (.dat)", "ok");
              }}
              className="w-full flex items-center justify-center gap-2
                 py-2 text-xs font-semibold rounded border
                 bg-green text-bg border-green hover:brightness-110
                 transition-all"
            >
              <span>💾</span> Sauvegarder (.txt)
            </button>
          </div>

          {/* Charger un fichier .dat */}
          <div>
            <p className="text-text3 text-xs uppercase tracking-widest mb-2">
              Charger un arbre sauvegardé
            </p>
            <label
              className="w-full flex items-center justify-center gap-2
                 py-2 text-xs font-semibold rounded border cursor-pointer
                 bg-bg3 border-border text-text1
                 hover:border-[#333d58] transition-colors"
            >
              <span>📂</span> Charger un fichier
              {/* Input caché — déclenche le sélecteur de fichier */}
              <input
                type="file"
                accept=".dat,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  // FileReader lit le fichier en ArrayBuffer
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    const octets = new Uint8Array(
                      ev.target?.result as ArrayBuffer,
                    );
                    const ok = onCharger(octets);
                    toast(
                      ok ? "Arbre chargé ✓" : "Erreur de lecture",
                      ok ? "ok" : "err",
                    );
                  };
                  reader.readAsArrayBuffer(file);
                  // Reset pour permettre de recharger le même fichier
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          {/* Importer une liste de valeurs */}
          <div>
            <p className="text-text3 text-xs uppercase tracking-widest mb-2">
              Importer une liste de valeurs
            </p>
            <label
              className="w-full flex items-center justify-center gap-2
                 py-2 text-xs font-semibold rounded border cursor-pointer
                 bg-[rgba(255,186,61,0.1)] border-[rgba(255,186,61,0.3)]
                 text-amber hover:bg-[rgba(255,186,61,0.18)]
                 transition-colors"
            >
              <span>⬆</span> Importer une liste
              {/* Fichier texte avec des nombres — un par ligne ou séparés par espaces */}
              <input
                type="file"
                accept=".txt,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    const texte = ev.target?.result as string;
                    const n = onImporterListe(texte);
                    toast(
                      n > 0
                        ? `${n} valeur(s) insérée(s)`
                        : "Aucune valeur valide",
                      n > 0 ? "ok" : "warn",
                    );
                  };
                  reader.readAsText(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </Section>
      </div>
    </aside>
  );
}
