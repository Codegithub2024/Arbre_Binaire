// src/App.tsx
import { useEffect, useState } from "react";
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import TreeCanvas from "./components/TreeCanvas";
import Toast from "./components/Toast";
import { initWasm } from "./wasm/bridge";
import { useArbre } from "./hooks/useArbre";

export default function App() {
  const [wasmReady, setWasmReady] = useState(false);
  const [wasmError, setWasmError] = useState<string | null>(null);

  // Charger le WASM au démarrage
  useEffect(() => {
    initWasm()
      .then(() => setWasmReady(true))
      .catch((e) => setWasmError(e.message));
  }, []);

  // Hook central — toutes les actions et l'état de l'arbre
  const arbreHook = useArbre();

  // ── Loader ────────────────────────────────────────────
  if (wasmError)
    return (
      <div className="flex items-center justify-center h-screen bg-bg">
        <div
          className="text-red text-sm font-mono p-4 border border-red
                      rounded bg-[rgba(255,79,109,0.1)]"
        >
          ✗ Erreur WASM : {wasmError}
          <br />
          <span className="text-text3 text-xs">
            Vérifie que public/wasm/arbre.js est présent et que tu utilises un
            serveur HTTP (pas file://)
          </span>
        </div>
      </div>
    );

  if (!wasmReady)
    return (
      <div className="flex items-center justify-center h-screen bg-bg">
        <div className="text-center">
          <div
            className="text-green2 text-4xl font-bold mb-3 animate-pulse
                        font-sans"
          >
            ASR
          </div>
          <p className="text-text3 text-xs font-mono">
            Chargement du module WebAssembly...
          </p>
        </div>
      </div>
    );

  // ── App principale ────────────────────────────────────
  return (
    <div className="flex flex-col h-screen overflow-hidden bg-bg">
      <Header stats={arbreHook.stats} />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar accordéon */}
        <Sidebar
          stats={arbreHook.stats}
          onInserer={arbreHook.inserer}
          onInsererMulti={arbreHook.insererMultiple}
          onSupprimer={arbreHook.supprimer}
          onRechercher={arbreHook.rechercher}
          onVider={arbreHook.vider}
          onAleatoire={arbreHook.aleatoire}
          onInfixe={arbreHook.infixe}
          onPrefixe={arbreHook.prefixe}
          onPostfixe={arbreHook.postfixe}
          onChemins={arbreHook.tousLesChemins}
          onEquilibrer={arbreHook.equilibrer}
          onVerifierAbr={arbreHook.verifierAbr}
          onSauvegarder={arbreHook.sauvegarder}
          onCharger={arbreHook.charger}
          onImporterListe={arbreHook.importerListe}
        />

        {/* Visualisation */}
        <main className="flex-1 relative overflow-hidden bg-bg">
          <TreeCanvas
            data={arbreHook.treeData}
            surbrillance={arbreHook.surbrillance}
          />
        </main>
      </div>

      {/* Toasts globaux */}
      <Toast />
    </div>
  );
}
