// src/accordion.ts
// Version corrigée — 3 bugs résolus :
//   1. Position du menu fixe grâce à \x1b[s / \x1b[u (save/restore cursor)
//   2. Saisie readline isolée du mode raw
//   3. La Promise ne se résout plus accidentellement après Entrée

import * as readline from "readline";
import pc from "picocolors";
import {
  VIOLET,
  VIOLET_PALE,
  GRIS,
  ROUGE_SOMBRE,
  BLEU_SOMBRE,
  ligne,
  LARGEUR,
  texteVisible,
} from "./layout";

// ─────────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────────

export interface Option {
  label: string;
  aide: string;
  action: () => Promise<string | void>;
}

export interface Section {
  titre: string;
  icone: string;
  options: Option[];
}

interface EtatMenu {
  sectionOuverte: number;
  optionCurseur: number;
  message: string;
  typeMessage: "succes" | "erreur" | "info" | "aucun";
}

// ─────────────────────────────────────────────────────
// CODES ANSI — centralisés ici pour clarté
// ─────────────────────────────────────────────────────

const ANSI = {
  // Sauvegarder la position du curseur (DEC private — fonctionne sur
  // Windows Terminal, xterm, et la plupart des émulateurs modernes)
  saveCursor: "\x1b[s",

  // Restaurer la position sauvegardée
  restoreCursor: "\x1b[u",

  // Effacer du curseur jusqu'en bas de l'écran
  clearDown: "\x1b[J",

  // Cacher le curseur pendant le rendu (évite le clignotement)
  hideCursor: "\x1b[?25l",

  // Réafficher le curseur
  showCursor: "\x1b[?25h",
};

// ─────────────────────────────────────────────────────
// RENDU DU MENU
// ─────────────────────────────────────────────────────

// Cette variable globale au module retient la position
// exacte où le menu commence — juste après le header.
// Elle est initialisée UNE SEULE FOIS au premier rendu.
let positionMenuSauvegardee = false;

export function reinitialiserPosition(): void {
  positionMenuSauvegardee = false;
}

// accordion.ts — remplacer renderMenu() entièrement

// accordion.ts — remplacer renderMenu() entièrement

function renderMenu(sections: Section[], etat: EtatMenu): void {
  // ── Dimensions des deux colonnes ───────────────────
  // Colonne gauche : menu accordéon (62% de LARGEUR)
  // Colonne droite : messages + aide (38% de LARGEUR)
  const COL_G = Math.floor(LARGEUR * 0.62); // ~46 chars
  const COL_D = LARGEUR - COL_G - 1; // -1 pour le séparateur │

  // ─────────────────────────────────────────────────
  // COLONNE GAUCHE — menu accordéon
  // ─────────────────────────────────────────────────
  const colG: string[] = [];

  // Titre de section avec navigation
  colG.push(
    VIOLET("◈") +
      " " +
      GRIS("←") +
      " " +
      VIOLET_PALE(pc.bold(sections[etat.sectionOuverte]?.titre ?? "")) +
      " " +
      GRIS("→") +
      " ".repeat(5) +
      GRIS(`(${etat.sectionOuverte + 1}/${sections.length})`),
  );
  colG.push(ligne("·", COL_G));

  // Options de la section ouverte
  const section = sections[etat.sectionOuverte];
  if (section) {
    for (let j = 0; j < section.options.length; j++) {
      const opt = section.options[j];
      const estSelecte = etat.optionCurseur === j;
      const ligneOpt = estSelecte
        ? VIOLET("›") + "  " + pc.bold(VIOLET_PALE(opt.label))
        : "   " + GRIS(opt.label);

      // Tronquer si trop long pour la colonne
      const visible = texteVisible(ligneOpt);
      colG.push(
        visible <= COL_G - 2 ? "  " + ligneOpt : "  " + ligneOpt, // on laisse dépasser légèrement si nécessaire
      );
    }
  }

  // Remplir jusqu'à une hauteur fixe pour stabiliser le layout
  // Sans ça, quand on change de section avec un nombre d'options
  // différent, les lignes de droite "sautent"
  const HAUTEUR_FIXE = 8; // max options attendues + marge
  while (colG.length < HAUTEUR_FIXE) colG.push("");

  // Séparation basse de la colonne gauche
  colG.push(ligne("─", COL_G));

  // ─────────────────────────────────────────────────
  // COLONNE DROITE — messages + aide
  // ─────────────────────────────────────────────────
  const colD: string[] = [];

  // En-tête de la colonne droite
  colD.push(VIOLET("◉") + " " + pc.bold(GRIS("Retour")));
  colD.push(ligne("·", COL_D));

  // Message de retour (succès / erreur / info)
  if (etat.typeMessage !== "aucun") {
    const point =
      etat.typeMessage === "succes"
        ? VIOLET("●")
        : etat.typeMessage === "erreur"
          ? ROUGE_SOMBRE("●")
          : BLEU_SOMBRE("●");

    // Découper en lignes sur les \n D'ABORD
    // puis couper les lignes trop longues
    const toutesLignes: string[] = [];

    for (const segment of etat.message.split("\n")) {
      // Pour chaque segment, couper si trop long pour la colonne
      const mots = segment.split(" ");
      let courante = "";
      for (const mot of mots) {
        if (courante && texteVisible(courante + " " + mot) > COL_D - 4) {
          toutesLignes.push(courante);
          courante = mot;
        } else {
          courante = courante ? courante + " " + mot : mot;
        }
      }
      if (courante) toutesLignes.push(courante);
    }

    // Première ligne avec le point coloré
    colD.push(`${point}  ${GRIS(toutesLignes[0] ?? "")}`);
    // Lignes suivantes indentées
    for (let i = 1; i < toutesLignes.length; i++) {
      colD.push(`   ${GRIS(toutesLignes[i])}`);
    }
  } else {
    colD.push("");
  }

  // Remplir jusqu'à la même hauteur que colG (hors séparateur bas)
  while (colD.length < HAUTEUR_FIXE) colD.push("");
  colD.push(ligne("─", COL_D));

  // ─────────────────────────────────────────────────
  // ZONE D — aide contextuelle (pleine largeur en bas)
  // ─────────────────────────────────────────────────
  const optActive = section?.options[etat.optionCurseur];
  const texteAide = optActive
    ? optActive.aide
    : "←→ changer de section  ·  ↑↓ naviguer  ·  Entrée sélectionner  ·  Ctrl+C quitter";

  // ─────────────────────────────────────────────────
  // FUSION LIGNE PAR LIGNE
  // ─────────────────────────────────────────────────
  const nbLignes = Math.max(colG.length, colD.length);
  const lignes: string[] = [];

  for (let i = 0; i < nbLignes; i++) {
    // Padding de la colonne gauche à largeur fixe
    // texteVisible() mesure sans les codes ANSI
    const g = colG[i] ?? "";
    const d = colD[i] ?? "";
    const visibleG = texteVisible(g);
    const padding = Math.max(0, COL_G - visibleG);

    // Le │ est le séparateur vertical entre les deux colonnes
    lignes.push(g + " ".repeat(padding) + VIOLET("│") + " " + d);
  }

  // Aide en bas — pleine largeur
  lignes.push("");
  lignes.push(ligne("─"));
  lignes.push("  " + BLEU_SOMBRE("?") + "  " + GRIS(texteAide));
  lignes.push(ligne("═"));

  // ─────────────────────────────────────────────────
  // ÉCRITURE DANS LE TERMINAL
  // ─────────────────────────────────────────────────
  process.stdout.write("\x1b[?25l"); // cacher curseur

  if (!positionMenuSauvegardee) {
    process.stdout.write("\x1b[s");
    positionMenuSauvegardee = true;
  } else {
    process.stdout.write("\x1b[u");
    process.stdout.write("\x1b[J");
  }

  process.stdout.write(lignes.join("\n") + "\n");
  process.stdout.write("\x1b[?25h"); // réafficher curseur
}

// ─────────────────────────────────────────────────────
// SAISIE INTERACTIVE — complètement isolée du mode raw
// ─────────────────────────────────────────────────────

// C'est ici que Bug 2 était — le mode raw restait actif.
// Solution : on quitte le mode raw AVANT de créer readline,
// et on le remet APRÈS que readline ait fermé.

export function saisir(question: string): Promise<string> {
  // S'assurer que le mode raw est désactivé
  // (sinon readline ne voit pas les caractères correctement)
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(false);
  }

  // Réafficher le curseur (il était caché pendant le rendu)
  process.stdout.write(ANSI.showCursor);

  // Afficher la question manuellement avant readline
  // pour avoir le style voulu
  process.stdout.write("\n  " + VIOLET("›") + "  " + GRIS(question) + " ");

  return new Promise((resolve) => {
    // On crée readline avec terminal: false.
    // Pourquoi ? Avec terminal: true (défaut), readline gère lui-même
    // l'affichage des caractères tapés — ce qui entre en conflit
    // avec notre mode raw qu'on vient de désactiver.
    // Avec terminal: false, readline lit juste les données brutes
    // et laisse le terminal gérer l'écho normalement.
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: false, // ← LE CORRECTIF PRINCIPAL pour Bug 2
    });

    // once() au lieu de on() — écouter UNE SEULE ligne puis arrêter.
    // on() resterait actif et lirait les lignes suivantes aussi.
    rl.once("line", (reponse) => {
      rl.close();

      // IMPORTANT : après rl.close(), stdin est en pause.
      // Il faut le reprendre ET remettre le mode raw
      // pour que le menu puisse à nouveau écouter le clavier.
      process.stdin.resume();
      if (process.stdin.isTTY) {
        process.stdin.setRawMode(true);
      }

      // Réinitialiser la position du menu car on a écrit
      // des lignes supplémentaires (la question + la réponse)
      positionMenuSauvegardee = false;

      resolve(reponse.trim());
    });
  });
}

export async function saisirEntier(question: string): Promise<number | null> {
  const rep = await saisir(question);
  const n = parseInt(rep, 10);
  return isNaN(n) ? null : n;
}

// ─────────────────────────────────────────────────────
// CONTRÔLEUR DU MENU
// ─────────────────────────────────────────────────────

export async function lancerMenu(sections: Section[]): Promise<void> {
  // Activer l'émission des événements keypress sur stdin
  readline.emitKeypressEvents(process.stdin);

  // Passer en mode raw : chaque touche est reçue immédiatement,
  // sans attendre Entrée, et sans écho automatique.
  if (process.stdin.isTTY) {
    process.stdin.setRawMode(true);
  }

  const etat: EtatMenu = {
    sectionOuverte: 0,
    optionCurseur: 0,
    message: "",
    typeMessage: "aucun",
  };

  // Premier rendu — sauvegarde la position ici
  renderMenu(sections, etat);

  // On utilise un flag pour éviter les appuis simultanés.
  // Sans ça, si l'utilisateur appuie sur Entrée deux fois vite,
  // deux actions se lancent en parallèle → comportement imprévisible.
  let actionEnCours = false;

  return new Promise((resolve) => {
    const gestionnaire = async (_str: string, key: readline.Key) => {
      // Ctrl+C : sortie propre
      if (key?.ctrl && key.name === "c") {
        process.stdin.setRawMode(false);
        process.stdin.pause();
        process.stdin.removeListener("keypress", gestionnaire);
        resolve();
        return;
      }

      // Bloquer si une action est en cours (anti double-appui)
      if (actionEnCours) return;

      const section = sections[etat.sectionOuverte];

      switch (key?.name) {
        case "up":
          // Remonter dans les options — Math.max empêche d'aller sous 0
          etat.optionCurseur = Math.max(0, etat.optionCurseur - 1);
          renderMenu(sections, etat);
          break;

        case "down":
          // Descendre dans les options
          if (section) {
            etat.optionCurseur = Math.min(
              section.options.length - 1,
              etat.optionCurseur + 1,
            );
          }
          renderMenu(sections, etat);
          break;

        // case "tab": {
        //   // Tab = section suivante, Shift+Tab = section précédente
        //   const direction = key.shift ? -1 : 1;
        //   etat.sectionOuverte =
        //     (etat.sectionOuverte + direction + sections.length) %
        //     sections.length;
        //   etat.optionCurseur = 0;
        //   renderMenu(sections, etat);
        //   break;
        // }

        case "left": {
          // Flèche gauche = section précédente
          etat.sectionOuverte =
            (etat.sectionOuverte - 1 + sections.length) % sections.length;
          etat.optionCurseur = 0;
          renderMenu(sections, etat);
          break;
        }

        case "right": {
          // Flèche droite = section suivante
          etat.sectionOuverte = (etat.sectionOuverte + 1) % sections.length;
          etat.optionCurseur = 0;
          renderMenu(sections, etat);
          break;
        }

        case "return": {
          // Entrée = exécuter l'action de l'option courante
          if (!section) break;
          const option = section.options[etat.optionCurseur];
          if (!option) break;

          // Lever le flag AVANT l'await pour bloquer les autres appuis
          actionEnCours = true;

          try {
            // Exécuter l'action (peut demander une saisie, modifier l'arbre...)
            const resultat = await option.action();

            // Si l'action retourne un string, l'afficher comme message
            if (typeof resultat === "string" && resultat.length > 0) {
              etat.message = resultat;
              etat.typeMessage = "succes";
            }
            // Sinon on garde le message précédent ou on n'en affiche pas
          } catch (err: unknown) {
            // Toute erreur lancée par l'action → message d'erreur rouge
            etat.message = err instanceof Error ? err.message : String(err);
            etat.typeMessage = "erreur";
          } finally {
            // TOUJOURS remettre le flag à false, même en cas d'erreur.
            // finally s'exécute que l'action réussisse ou échoue.
            actionEnCours = false;
          }

          // Redessiner le menu après l'action
          // positionMenuSauvegardee a peut-être été remis à false
          // par saisir() — renderMenu() re-sauvegarde correctement
          renderMenu(sections, etat);
          break;
        }

        case "escape":
          // Échap : fermer la section ouverte
          etat.sectionOuverte = -1;
          renderMenu(sections, etat);
          break;
      }
    };

    // Écouter les keypresses — on garde une référence (gestionnaire)
    // pour pouvoir la retirer proprement avec removeListener()
    process.stdin.on("keypress", gestionnaire);
  });
}
