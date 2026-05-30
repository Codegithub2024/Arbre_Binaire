// js/ui.js
// Gestion de l'interface : messages, stats, accordéon

// ─────────────────────────────────────────────────────
// MESSAGES
// ─────────────────────────────────────────────────────

export function afficherMessage(texte, type = "succes") {
  const zone = document.getElementById("zone-message");
  const point = document.getElementById("msg-point");
  const texteEl = document.getElementById("msg-texte");

  // Couleur du point selon le type — le texte reste gris
  const couleurs = {
    succes: "bg-purple-500",
    erreur: "bg-red-900",
    info: "bg-blue-900",
  };

  // Retirer toutes les couleurs précédentes du point
  point.className = `w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${couleurs[type] ?? couleurs.succes}`;

  texteEl.textContent = texte;
  zone.classList.remove("opacity-0");
  zone.classList.add("opacity-100");

  // Faire disparaître après 5 secondes
  clearTimeout(zone._timeout);
  zone._timeout = setTimeout(() => {
    zone.classList.remove("opacity-100");
    zone.classList.add("opacity-0");
  }, 5000);
}

// ─────────────────────────────────────────────────────
// STATISTIQUES
// ─────────────────────────────────────────────────────

export function mettreAJourStats(stats) {
  const set = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  set("stat-taille", stats.taille);
  set("stat-hauteur", stats.hauteur);
  set("stat-feuilles", stats.nbFeuilles);
  set("stat-equilibre", stats.estEquilibre ? "✓ oui" : "✗ non");
  set("stat-min", stats.min !== null ? stats.min : "—");
  set("stat-max", stats.max !== null ? stats.max : "—");

  // Colorier équilibré en vert ou rouge
  const el = document.getElementById("stat-equilibre");
  if (el) {
    el.className = stats.estEquilibre
      ? "font-mono text-purple-300"
      : "font-mono text-red-700";
  }
}

// ─────────────────────────────────────────────────────
// ACCORDÉON
// ─────────────────────────────────────────────────────

export function initAccordeon() {
  // Récupérer tous les boutons de section
  const boutons = document.querySelectorAll("[data-accordeon]");

  boutons.forEach((bouton) => {
    bouton.addEventListener("click", () => {
      const cible = bouton.dataset.accordeon;
      const contenu = document.getElementById(`acc-${cible}`);
      const fleche = bouton.querySelector(".fleche");

      const estOuvert = !contenu.classList.contains("hidden");

      // Fermer toutes les sections
      document.querySelectorAll(".acc-contenu").forEach((el) => {
        el.classList.add("hidden");
      });
      document.querySelectorAll(".fleche").forEach((el) => {
        el.textContent = "▶";
        el.classList.remove("text-purple-400");
        el.classList.add("text-gray-600");
      });
      document.querySelectorAll("[data-accordeon]").forEach((el) => {
        el.classList.remove("border-purple-800");
        el.classList.add("border-transparent");
      });

      // Si la section était fermée → ouvrir
      if (!estOuvert) {
        contenu.classList.remove("hidden");
        fleche.textContent = "▼";
        fleche.classList.remove("text-gray-600");
        fleche.classList.add("text-purple-400");
        bouton.classList.remove("border-transparent");
        bouton.classList.add("border-purple-800");
      }
    });
  });

  // Ouvrir la première section par défaut
  boutons[0]?.click();
}

// ─────────────────────────────────────────────────────
// AIDE CONTEXTUELLE
// ─────────────────────────────────────────────────────

export function setAide(texte) {
  const el = document.getElementById("zone-aide");
  if (el) el.textContent = texte;
}
