// js/main.js
// Point d'entrée — lie tout ensemble

import { initWasm, arbre } from "./wasm-bridge.js";
import {
  rendreArbre,
  animerRecherche,
  initZoomPan,
  resetVue,
  clearSurbrillance,
  setSurbrillanceRecherche,
} from "./tree-viz.js";
import {
  afficherMessage,
  mettreAJourStats,
  initAccordeon,
  setAide,
} from "./ui.js";

// ─────────────────────────────────────────────────────
// HELPER : rafraîchir la visualisation + les stats
// ─────────────────────────────────────────────────────

let _jsonCourant = null;

function rafraichir() {
  clearSurbrillance();
  _jsonCourant = arbre.versJson();
  rendreArbre(_jsonCourant);
  mettreAJourStats(arbre.stats());
}

// ─────────────────────────────────────────────────────
// ACTIONS — une par fonctionnalité
// ─────────────────────────────────────────────────────

function actionInserer() {
  const input = document.getElementById("input-inserer");
  const val = parseInt(input.value, 10);
  if (isNaN(val)) {
    afficherMessage("Entrez un entier valide.", "erreur");
    return;
  }
  const res = arbre.inserer(val);
  afficherMessage(res.message, res.ok ? "succes" : "info");
  rafraichir(val);
  input.value = "";
}

function actionInsererMultiple() {
  const input = document.getElementById("input-inserer-multi");
  const vals = input.value
    .trim()
    .split(/\s+/)
    .map(Number)
    .filter((n) => !isNaN(n));
  if (vals.length === 0) {
    afficherMessage("Entrez au moins un entier.", "erreur");
    return;
  }
  const res = arbre.insererMultiple(vals);
  afficherMessage(res.message, res.ok ? "succes" : "erreur");
  rafraichir();
  input.value = "";
}

function actionSupprimer() {
  const input = document.getElementById("input-supprimer");
  const val = parseInt(input.value, 10);
  if (isNaN(val)) {
    afficherMessage("Entrez un entier valide.", "erreur");
    return;
  }
  const res = arbre.supprimer(val);
  afficherMessage(res.message, res.ok ? "succes" : "erreur");
  rafraichir();
  input.value = "";
}

function actionRechercher() {
  const input = document.getElementById("input-rechercher");
  const val = parseInt(input.value, 10);
  if (isNaN(val)) {
    afficherMessage("Entrez un entier valide.", "erreur");
    return;
  }

  const res = arbre.rechercher(val);
  const prof = arbre.profondeur(val);
  const ch = arbre.cheminVers(val);

  if (res.ok) {
    afficherMessage(
      `${res.message} — profondeur : ${prof} — chemin : ${ch.chemin.join(" → ")}`,
      "succes",
    );
    // Récupérer le JSON une seule fois avant l'animation
    _jsonCourant = arbre.versJson();
    mettreAJourStats(arbre.stats());
    // Animer le chemin sur le JSON courant
    animerRecherche(ch.chemin, _jsonCourant);
  } else {
    afficherMessage(res.message, "erreur");
    rafraichir();
  }
  input.value = "";
}

function actionParcours(type) {
  let valeurs;
  if (type === "infixe") valeurs = arbre.infixe();
  if (type === "prefixe") valeurs = arbre.prefixe();
  if (type === "postfixe") valeurs = arbre.postfixe();

  if (!valeurs || valeurs.length === 0) {
    afficherMessage("Arbre vide.", "info");
    return;
  }

  // Afficher dans la zone dédiée au parcours
  const zone = document.getElementById("zone-parcours");
  zone.textContent = `${type} : ${valeurs.join(" → ")}`;
  zone.classList.remove("hidden");

  afficherMessage(`Parcours ${type} affiché.`, "info");
}

function actionChemins() {
  const chemins = arbre.tousLesChemins();
  const zone = document.getElementById("zone-chemins");

  if (chemins.length === 0) {
    afficherMessage("Arbre vide.", "info");
    return;
  }

  zone.innerHTML = chemins
    .map(
      (c, i) =>
        `<div class="text-gray-400 font-mono text-sm"><span class="text-purple-600">${i + 1}.</span> ${c}</div>`,
    )
    .join("");
  zone.classList.remove("hidden");
}

function actionAleatoire() {
  const input = document.getElementById("input-aleatoire");
  const n = parseInt(input.value, 10);
  if (isNaN(n) || n <= 0) {
    afficherMessage("Entrez un nombre positif.", "erreur");
    return;
  }
  const res = arbre.aleatoire(n);
  afficherMessage(res.message, "succes");
  rafraichir();
  input.value = "";
}

function actionVider() {
  if (!confirm("Vider l'arbre ? Cette action est irréversible.")) return;
  arbre.vider();
  rafraichir();
  afficherMessage("Arbre vidé.", "info");
  document.getElementById("zone-parcours").classList.add("hidden");
  document.getElementById("zone-chemins").classList.add("hidden");
}

// ─────────────────────────────────────────────────────
// DÉMARRAGE
// ─────────────────────────────────────────────────────

async function demarrer() {
  // Afficher un loader pendant que le WASM se charge
  document.getElementById("loader").classList.remove("hidden");

  try {
    await initWasm();
    document.getElementById("loader").classList.add("hidden");
    document.getElementById("app").classList.remove("hidden");
  } catch (err) {
    document.getElementById("loader").textContent =
      "Erreur de chargement du WASM : " + err.message;
    return;
  }

  // Initialiser les composants
  // initViz("viz-container");
  initAccordeon();
  rafraichir();

  // ── Lier les boutons aux actions ─────────────────────
  // Entrée dans les champs texte déclenche aussi l'action
  const lier = (btnId, action, inputId = null) => {
    document.getElementById(btnId)?.addEventListener("click", action);
    if (inputId) {
      document.getElementById(inputId)?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") action();
      });
    }
  };

  lier("btn-inserer", actionInserer, "input-inserer");
  lier("btn-inserer-multi", actionInsererMultiple, "input-inserer-multi");
  lier("btn-supprimer", actionSupprimer, "input-supprimer");
  lier("btn-rechercher", actionRechercher, "input-rechercher");
  lier("btn-aleatoire", actionAleatoire, "input-aleatoire");
  lier("btn-vider", actionVider);

  document
    .getElementById("btn-infixe")
    ?.addEventListener("click", () => actionParcours("infixe"));
  document
    .getElementById("btn-prefixe")
    ?.addEventListener("click", () => actionParcours("prefixe"));
  document
    .getElementById("btn-postfixe")
    ?.addEventListener("click", () => actionParcours("postfixe"));
  document
    .getElementById("btn-chemins")
    ?.addEventListener("click", actionChemins);

  // Aide contextuelle au focus des inputs
  const aides = {
    "input-inserer": "Entrez un entier. Les doublons sont ignorés.",
    "input-inserer-multi":
      "Entrez plusieurs entiers séparés par des espaces. Ex: 10 20 30",
    "input-supprimer":
      "Entrez la valeur à supprimer. Gère les 3 cas (feuille, 1 enfant, 2 enfants).",
    "input-rechercher":
      "Entrez une valeur pour la chercher. Le chemin sera animé sur l'arbre.",
    "input-aleatoire":
      "Nombre de valeurs aléatoires à insérer (entre 1 et 999).",
  };

  Object.entries(aides).forEach(([id, texte]) => {
    document
      .getElementById(id)
      ?.addEventListener("focus", () => setAide(texte));
  });
}

demarrer();
