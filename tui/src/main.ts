// src/main.ts
// Point d'entrée du programme.
// Responsabilités :
//   1. Initialiser l'arbre C via FFI
//   2. Afficher le header (zones A et B)
//   3. Définir les sections du menu accordéon
//   4. Lancer la boucle interactive

import { Arbre } from "./arbre";
import { afficherEnTete } from "./layout";
import { lancerMenu, saisirEntier, saisir } from "./accordion";
import { formaterResultat, formaterParcours, formaterChemins } from "./ui";
import { VIOLET_PALE, GRIS } from "./layout";
import type { Section } from "./accordion";

// ─────────────────────────────────────────────────────
// HELPERS LOCAUX
// ─────────────────────────────────────────────────────

// Affiche le header complet (zones A + B) et redessine les stats.
// Appelée au démarrage ET après chaque opération qui modifie l'arbre.
function rafraichirHeader(arbre: Arbre): void {
  // Un seul appel génère désormais l'affichage côte à côte
  afficherEnTete(arbre.stats());
}

// ─────────────────────────────────────────────────────
// POINT D'ENTRÉE
// ─────────────────────────────────────────────────────

async function main(): Promise<void> {
  // Initialiser l'arbre (appelle arbre_creer() côté C)
  const arbre = new Arbre();

  // Afficher le header au démarrage
  rafraichirHeader(arbre);

  // ── Définir les sections du menu accordéon ──────────
  //
  // Chaque section a un titre, une icône et des options.
  // Chaque option a :
  //   - label  : ce qui s'affiche dans le menu
  //   - aide   : texte d'aide affiché dans la Zone D
  //   - action : fonction async exécutée quand on appuie Entrée
  //
  // Les actions modifient l'arbre via FFI, puis raffraichissent
  // le header pour mettre les stats à jour.

  const sections: Section[] = [
    // ── SECTION 1 : Modifications ───────────────────────
    {
      titre: "Modifications",
      icone: "◈",
      options: [
        {
          label: "Insérer un élément",
          aide: "Entre un entier à ajouter dans l'arbre. Les doublons sont ignorés.",
          action: async () => {
            const val = await saisirEntier("Valeur à insérer :");
            if (val === null) return "Saisie annulée.";
            const res = arbre.inserer(val);
            rafraichirHeader(arbre);
            return res.message; // ← retourner, pas console.log
          },
        },

        {
          label: "Insérer plusieurs éléments",
          aide: "Entre plusieurs entiers séparés par des espaces. Ex: 10 20 30 40",
          action: async () => {
            const rep = await saisir("Valeurs (séparées par des espaces) :");
            const vals = rep
              .split(/\s+/)
              .map(Number)
              .filter((n) => !isNaN(n));
            if (vals.length === 0) return "Aucune valeur valide saisie.";
            const res = arbre.insererMultiple(vals);
            rafraichirHeader(arbre);
            return res.message;
          },
        },

        {
          label: "Supprimer un élément",
          aide: "Supprime un nœud en gérant les 3 cas : feuille, 1 enfant, 2 enfants.",
          action: async () => {
            if (arbre.estVide()) return "L'arbre est vide, rien à supprimer.";
            const val = await saisirEntier("Valeur à supprimer :");
            if (val === null) return "Saisie annulée.";
            const res = arbre.supprimer(val);
            rafraichirHeader(arbre);
            return res.message;
          },
        },

        {
          label: "Vider l'arbre",
          aide: "Supprime tous les nœuds. Libère toute la mémoire allouée côté C.",
          action: async () => {
            const conf = await saisir("Confirmer ? (o/n) :");
            if (conf.toLowerCase() !== "o") return "Opération annulée.";
            arbre.vider();
            rafraichirHeader(arbre);
            return "Arbre vidé avec succès.";
          },
        },
      ],
    },

    // ── SECTION 2 : Consultation ────────────────────────
    {
      titre: "Consultation",
      icone: "◉",
      options: [
        {
          label: "Rechercher un élément",
          aide: "Vérifie si une valeur existe. Affiche sa profondeur et son chemin.",
          action: async () => {
            const val = await saisirEntier("Valeur à rechercher :");
            if (val === null) return "Saisie annulée.";
            const res = arbre.rechercher(val);
            if (!res.ok) return res.message;
            const prof = arbre.profondeur(val);
            const ch = arbre.cheminVers(val);
            // On retourne un message multi-ligne avec \n
            return `${res.message}\nprofondeur : ${prof}\nchemin     : ${ch.chemin.join(" → ")}`;
          },
        },

        {
          label: "Afficher les chemins",
          aide: "Affiche tous les chemins de la racine vers chaque feuille.",
          action: async () => {
            const chemins = arbre.tousLesChemins();
            if (chemins.length === 0) return "Arbre vide — aucun chemin.";
            // Joindre les chemins avec des sauts de ligne
            return chemins.map((c, i) => `${i + 1}. ${c}`).join("\n");
          },
        },

        {
          label: "Profondeur d'un nœud",
          aide: "Distance entre la racine et ce nœud (racine = profondeur 0).",
          action: async () => {
            const val = await saisirEntier("Nœud :");
            if (val === null) return "Saisie annulée.";
            const p = arbre.profondeur(val);
            return p === -1
              ? `${val} est absent de l'arbre.`
              : `Profondeur de ${val} : ${p}`;
          },
        },
      ],
    },

    // ── SECTION 3 : Parcours ────────────────────────────
    {
      titre: "Parcours",
      icone: "◎",
      options: [
        {
          label: "Infixe  (G → Parent → D)",
          aide: "Donne les valeurs dans l'ordre croissant pour un ABR.",
          action: async () => {
            const res = arbre.infixe();
            if (res.valeurs.length === 0) return "Arbre vide.";
            return "Infixe : " + res.valeurs.join(" → ");
          },
        },

        {
          label: "Préfixe  (Parent → G → D)",
          aide: "Utile pour sérialiser et reconstruire l'arbre.",
          action: async () => {
            const res = arbre.prefixe();
            if (res.valeurs.length === 0) return "Arbre vide.";
            return "Préfixe : " + res.valeurs.join(" → ");
          },
        },

        {
          label: "Postfixe  (G → D → Parent)",
          aide: "Utile pour libérer la mémoire (enfants avant parent).",
          action: async () => {
            const res = arbre.postfixe();
            if (res.valeurs.length === 0) return "Arbre vide.";
            return "Postfixe : " + res.valeurs.join(" → ");
          },
        },

        {
          label: "Afficher les 3 parcours",
          aide: "Affiche infixe, préfixe et postfixe d'un coup.",
          action: async () => {
            const i = arbre.infixe();
            const p = arbre.prefixe();
            const po = arbre.postfixe();
            if (i.valeurs.length === 0) return "Arbre vide.";
            return [
              "Infixe   : " + i.valeurs.join(" → "),
              "Préfixe  : " + p.valeurs.join(" → "),
              "Postfixe : " + po.valeurs.join(" → "),
            ].join("\n");
          },
        },
      ],
    },

    // ── SECTION 4 : Avancé ──────────────────────────────
    {
      titre: "Avancé",
      icone: "◇",
      options: [
        {
          label: "Générer des valeurs aléatoires",
          aide: "Insère N valeurs aléatoires entre 1 et 999.",
          action: async () => {
            const n = await saisirEntier("Combien de valeurs ?");
            if (n === null || n <= 0) return "Valeur invalide.";
            const res = arbre.aleatoire(n);
            rafraichirHeader(arbre);
            return res.message;
          },
        },

        {
          label: "Sauvegarder l'arbre",
          aide: "Écrit l'arbre en parcours préfixe dans un fichier .dat.",
          action: async () => {
            const f = await saisir("Nom du fichier (ex: arbre.dat) :");
            if (!f) return "Nom de fichier vide.";
            return arbre.sauvegarder(f).message;
          },
        },

        {
          label: "Charger un arbre",
          aide: "Reconstruit l'arbre depuis un fichier .dat sauvegardé.",
          action: async () => {
            const f = await saisir("Nom du fichier :");
            if (!f) return "Nom de fichier vide.";
            const res = arbre.charger(f);
            if (res.ok) rafraichirHeader(arbre);
            return res.message;
          },
        },

        {
          label: "Chemin vers un nœud",
          aide: "Tous les nœuds traversés pour atteindre une valeur.",
          action: async () => {
            const val = await saisirEntier("Nœud cible :");
            if (val === null) return "Saisie annulée.";
            const ch = arbre.cheminVers(val);
            return ch.trouve
              ? `${val} trouvé\nChemin : ${ch.chemin.join(" → ")}\nLongueur : ${ch.longueur}`
              : `${val} est absent de l'arbre.`;
          },
        },
      ],
    },
  ];

  // ── Lancer le menu accordéon ─────────────────────────
  // Cette fonction bloque jusqu'à ce que l'utilisateur appuie Ctrl+C
  await lancerMenu(sections);

  // ── Nettoyage ────────────────────────────────────────
  // Libérer la mémoire C avant de quitter
  arbre.liberer();
  console.log("\n  " + GRIS("Au revoir.") + "\n");
}

// Lancer le programme.
// .catch() attrape les erreurs non gérées (ex: DLL introuvable)
main().catch((err) => {
  console.error("\n  Erreur fatale :", err.message);
  process.exit(1);
});
