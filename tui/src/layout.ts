// src/layout.ts
// Ajout : réinitialisation de la position menu après affichage du header

import chalk from "chalk";
import type { StatsArbre } from "./types";

export const VIOLET = (s: string) => chalk.hex("#7C3AED")(s);
export const VIOLET_PALE = (s: string) => chalk.hex("#A78BFA")(s);
export const GRIS = (s: string) => chalk.hex("#6B7280")(s);
export const ROUGE_SOMBRE = (s: string) => chalk.hex("#991B1B")(s);
export const BLEU_SOMBRE = (s: string) => chalk.hex("#1E3A5F")(s);

export const LARGEUR = 75;

export function ligne(car = "─", largeur = LARGEUR): string {
  return chalk.hex("#3D2B6B")(car.repeat(largeur));
}

export function texteVisible(s: string): number {
  return s.replace(/\u001b\[[0-9;]*m/g, "").length;
}

export function centrer(texte: string, largeur = LARGEUR): string {
  const net = texteVisible(texte);
  const paddingGauche = Math.max(0, Math.floor((largeur - net) / 2));
  const paddingDroite = Math.max(0, largeur - net - paddingGauche);
  return " ".repeat(paddingGauche) + texte + " ".repeat(paddingDroite);
}

export function aligner(
  gauche: string,
  droite: string,
  largeur = LARGEUR,
): string {
  const lg = texteVisible(gauche);
  const ld = texteVisible(droite);
  const espaces = Math.max(1, largeur - lg - ld);
  return gauche + " ".repeat(espaces) + droite;
}

export function afficherEnTete(stats: StatsArbre): void {
  // Effacer tout l'écran et replacer le curseur en haut
  process.stdout.write("\x1b[2J\x1b[H");

  console.log(ligne("═"));
  console.log();

  const LARGEUR_GAUCHE = 42;
  const LARGEUR_DROITE = LARGEUR - LARGEUR_GAUCHE;

  const logo = [
    VIOLET("  ██████╗ ███████╗██████╗  "),
    VIOLET(" ██╔══██╗██╔════╝██╔══██╗ "),
    VIOLET(" ███████║███████╗██████╔╝  "),
    VIOLET(" ██╔══██║╚════██║██╔══██╗  "),
    VIOLET(" ██║  ██║███████║██║  ██║  "),
    VIOLET(" ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝  "),
  ];

  const colGauche = [
    ...logo.map((l) => centrer(l, LARGEUR_GAUCHE)),
    centrer(VIOLET_PALE("Arbre Binaire de Recherche"), LARGEUR_GAUCHE),
    centrer(GRIS("Projet C · Bun FFI · TS"), LARGEUR_GAUCHE),
    " ".repeat(LARGEUR_GAUCHE),
    aligner(
      GRIS("  Développé par"),
      VIOLET_PALE("Dupont & Martin  "),
      LARGEUR_GAUCHE,
    ),
    aligner(
      GRIS("  Université"),
      VIOLET_PALE("ESTIN · 24-25  "),
      LARGEUR_GAUCHE,
    ),
  ];

  const eq = stats.estEquilibre ? VIOLET_PALE("✓ oui") : ROUGE_SOMBRE("✗ non");
  const minVal =
    stats.min !== null ? VIOLET_PALE(String(stats.min)) : GRIS("—");
  const maxVal =
    stats.max !== null ? VIOLET_PALE(String(stats.max)) : GRIS("—");

  const colDroite = [
    VIOLET("◈") + " " + chalk.bold("Statistiques de l'arbre"),
    ligne("·", LARGEUR_DROITE - 2),
    aligner(
      GRIS("taille"),
      VIOLET_PALE(String(stats.taille)),
      LARGEUR_DROITE - 2,
    ),
    aligner(
      GRIS("hauteur"),
      VIOLET_PALE(String(stats.hauteur)),
      LARGEUR_DROITE - 2,
    ),
    aligner(
      GRIS("feuilles"),
      VIOLET_PALE(String(stats.nbFeuilles)),
      LARGEUR_DROITE - 2,
    ),
    aligner(GRIS("équilibré"), eq, LARGEUR_DROITE - 2),
    aligner(GRIS("minimum"), minVal, LARGEUR_DROITE - 2),
    aligner(GRIS("maximum"), maxVal, LARGEUR_DROITE - 2),
  ];

  const nbLignes = Math.max(colGauche.length, colDroite.length);
  for (let i = 0; i < nbLignes; i++) {
    const g = colGauche[i] ?? " ".repeat(LARGEUR_GAUCHE);
    const d = colDroite[i] ?? " ".repeat(LARGEUR_DROITE);
    console.log(g + d);
  }

  console.log();
  console.log(ligne("─"));
  console.log(); // ligne vide finale avant le menu

  // ── POINT CLÉ ──────────────────────────────────────
  // Le header vient d'être redessiné entièrement.
  // La position sauvegardée dans accordion.ts est périmée.
  // On la réinitialise via cette fonction importée.
  reinitialiserPositionMenu();
}

// Importée et appelée par afficherEnTete()
// Déclarée ici, implémentée dans accordion.ts via injection.
// On utilise une variable de fonction pour éviter la dépendance circulaire
// (layout.ts importe accordion.ts ET accordion.ts importe layout.ts
//  → boucle d'import → erreur au runtime).
let _reinitCallback: (() => void) | null = null;

export function enregistrerReinitCallback(fn: () => void): void {
  _reinitCallback = fn;
}

function reinitialiserPositionMenu(): void {
  if (_reinitCallback) _reinitCallback();
}
