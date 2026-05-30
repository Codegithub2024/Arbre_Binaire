// src/hooks/useArbre.ts
// Hook central — gère tout l'état de l'arbre
// Tous les composants l'utilisent pour lire et modifier l'arbre

// Hook central — gère tout l'état de l'arbre
// Tous les composants l'utilisent pour lire et modifier l'arbre

import { useState, useCallback } from "react";
import { arbre } from "../wasm/bridge";
import type { TreeNodeDatum, StatsArbre } from "../wasm/bridge";

export interface ArbreState {
  treeData: TreeNodeDatum | null;
  stats: StatsArbre;
  // Nœuds à mettre en surbrillance { valeur → classe CSS }
  surbrillance: Map<number, "recherche" | "chemin" | "surligne">;
}

export interface ArbreState {
  treeData: TreeNodeDatum | null;
  stats: StatsArbre;
  // Nœuds à mettre en surbrillance { valeur → classe CSS }
  surbrillance: Map<number, "recherche" | "chemin" | "surligne">;
}

const STATS_VIDES: StatsArbre = {
  taille: 0,
  hauteur: -1,
  nbFeuilles: 0,
  estEquilibre: true,
  min: null,
  max: null,
};

export function useArbre() {
  const [state, setState] = useState<ArbreState>({
    treeData: null,
    stats: STATS_VIDES,
    surbrillance: new Map(),
  });

  // Rafraîchit treeData + stats depuis le WASM
  const rafraichir = useCallback(
    (
      surbrillance: Map<
        number,
        "recherche" | "chemin" | "surligne"
      > = new Map(),
    ) => {
      setState({
        treeData: arbre.versTreeData(),
        stats: arbre.stats(),
        surbrillance,
      });
    },
    [],
  );

  // ── Actions ──────────────────────────────────────────

  const inserer = useCallback(
    (v: number) => {
      const res = arbre.inserer(v);
      rafraichir();
      return res;
    },
    [rafraichir],
  );

  const insererMultiple = useCallback(
    (vals: number[]) => {
      const res = arbre.insererMultiple(vals);
      rafraichir();
      return res;
    },
    [rafraichir],
  );

  const supprimer = useCallback(
    (v: number) => {
      const res = arbre.supprimer(v);
      rafraichir();
      return res;
    },
    [rafraichir],
  );

  const rechercher = useCallback(
    (v: number) => {
      const res = arbre.rechercher(v);
      const prof = arbre.profondeur(v);
      const ch = arbre.cheminVers(v);

      if (res.ok) {
        // Animer le chemin : ajouter les nœuds un par un
        const chemin = ch.chemin;
        chemin.forEach((val, i) => {
          setTimeout(() => {
            setState((prev) => {
              const s = new Map(prev.surbrillance);
              s.set(val, "chemin");
              return { ...prev, surbrillance: s };
            });
          }, i * 400);
        });
        // Terminer sur le nœud trouvé en amber
        setTimeout(
          () => {
            const s = new Map<number, "recherche" | "chemin" | "surligne">();
            s.set(v, "recherche");
            setState((prev) => ({ ...prev, surbrillance: s }));
          },
          chemin.length * 400 + 300,
        );
      } else {
        rafraichir();
      }

      return { res, prof, chemin: ch };
    },
    [rafraichir],
  );

  const vider = useCallback(() => {
    arbre.vider();
    rafraichir();
  }, [rafraichir]);

  const aleatoire = useCallback(
    (n: number) => {
      const res = arbre.aleatoire(n);
      rafraichir();
      return res;
    },
    [rafraichir],
  );

  return {
    ...state,
    rafraichir,
    inserer,
    insererMultiple,
    supprimer,
    rechercher,
    vider,
    aleatoire,
    // Fonctions qui ne modifient pas l'arbre — appelées directement
    infixe: () => arbre.infixe(),
    prefixe: () => arbre.prefixe(),
    postfixe: () => arbre.postfixe(),
    tousLesChemins: () => arbre.tousLesChemins(),
    cheminVers: (v: number) => arbre.cheminVers(v),

    equilibrer: useCallback(() => {
      arbre.equilibrer();
      rafraichir();
    }, [rafraichir]),

    verifierAbr: () => arbre.verifierAbr(),

    sauvegarder: () => arbre.sauvegarder(),

    charger: useCallback(
      (octets: Uint8Array) => {
        const ok = arbre.charger(octets);
        if (ok) rafraichir();
        return ok;
      },
      [rafraichir],
    ),

    importerListe: useCallback(
      (texte: string) => {
        const n = arbre.importerListe(texte);
        if (n > 0) rafraichir();
        return n;
      },
      [rafraichir],
    ),
  };
}
