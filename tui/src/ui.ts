// src/ui.ts
// Ce fichier ne fait plus que deux choses :
// 1. Formater les messages retour (succès/erreur/info)
// 2. Mettre à jour les stats (appelé depuis main après chaque action)

import { VIOLET, VIOLET_PALE, GRIS, ROUGE_SOMBRE, BLEU_SOMBRE } from "./layout";
import type { ResultatOperation, ResultatParcours, StatsArbre } from "./types";

// Retourne une string formatée pour un résultat d'opération.
// Note : on retourne la string, on ne la console.log pas ici.
// C'est main.ts qui décide quand l'afficher.
export function formaterResultat(res: ResultatOperation): {
  texte: string;
  type: "succes" | "erreur";
} {
  return {
    texte: res.message,
    type: res.ok ? "succes" : "erreur",
  };
}

// Formate un parcours pour l'affichage dans la zone C
export function formaterParcours(res: ResultatParcours): string {
  if (res.valeurs.length === 0) return "arbre vide";
  // join() concatène les éléments avec le séparateur donné
  return res.valeurs.join(GRIS(" → "));
}

// Formate les chemins reçus du C (tableau de strings)
export function formaterChemins(chemins: string[]): string {
  if (chemins.length === 0) return "aucun chemin (arbre vide)";
  return chemins
    .map((c, i) => `  ${GRIS(`${i + 1}.`)} ${VIOLET_PALE(c)}`)
    .join("\n");
}
