// js/tree-viz.js
// Visualisation SVG — algorithme de layout infixe
// identique à AandC.html, branché sur le JSON WASM

// ─────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────
const R = 24; // rayon des cercles nœuds
const HGAP = 54; // espacement horizontal entre nœuds
const VGAP = 72; // espacement vertical entre niveaux
const NS = "http://www.w3.org/2000/svg";

// Couleurs — cohérentes avec le thème violet
const C = {
  racine: { fill: "rgba(124,58,237,0.25)", stroke: "#7C3AED", sw: 2.5 },
  interne: { fill: "rgba(124,58,237,0.12)", stroke: "#A78BFA", sw: 1.5 },
  feuille: { fill: "rgba(79,174,255,0.12)", stroke: "#4faeff", sw: 1.5 },
  recherche: { fill: "rgba(255,186,61,0.2)", stroke: "#ffba3d", sw: 2.5 },
  chemin: { fill: "rgba(61,223,255,0.15)", stroke: "#3ddfff", sw: 2 },
  surligne: { fill: "rgba(46,204,138,0.15)", stroke: "#2ecc8a", sw: 2 },
  arete: "#333d58",
  texte: "#ccd6f6",
};

// ─────────────────────────────────────────────────────
// ÉTAT DE SURBRILLANCE
// ─────────────────────────────────────────────────────
let _noeudRecherche = null;
let _noeudschemin = new Set();
let _noeudsSurligne = new Set();

export function clearSurbrillance() {
  _noeudRecherche = null;
  _noeudschemin.clear();
  _noeudsSurligne.clear();
}

export function setSurbrillanceRecherche(v) {
  clearSurbrillance();
  _noeudRecherche = v;
}

export function setSurbrillanceChemin(chemin) {
  clearSurbrillance();
  chemin.forEach((v) => _noeudschemin.add(v));
}

// ─────────────────────────────────────────────────────
// ÉTAPE 1 — Convertir le JSON C en arbre JS navigable
//
// Le C retourne { valeur, gauche, droit }
// On convertit en { v, l, r, x, y }
// x et y seront calculés par layout()
// ─────────────────────────────────────────────────────
function convertir(json) {
  if (!json || json.valeur === undefined || json.valeur === null) return null;

  const n = { v: json.valeur, l: null, r: null, x: 0, y: 0 };

  // Un nœud enfant est valide seulement s'il a un champ valeur défini
  if (
    json.gauche &&
    json.gauche.valeur !== undefined &&
    json.gauche.valeur !== null
  )
    n.l = convertir(json.gauche);

  if (
    json.droit &&
    json.droit.valeur !== undefined &&
    json.droit.valeur !== null
  )
    n.r = convertir(json.droit);

  return n;
}

// ─────────────────────────────────────────────────────
// ÉTAPE 2 — Algorithme de layout
//
// Parcours INFIXE (gauche → racine → droite).
// Chaque nœud reçoit un x = son rang dans l'ordre infixe.
// Cela garantit qu'aucun nœud ne se chevauche,
// et que l'arbre est correctement étalé horizontalement.
//
// c est un compteur partagé par référence { v: 0 }
// d est la profondeur (niveau) du nœud courant
// ─────────────────────────────────────────────────────
function layout(n, d, c) {
  if (!n) return;
  layout(n.l, d + 1, c); // traiter d'abord tout le sous-arbre gauche
  n.x = c.v++; // x = rang infixe courant, puis incrémenter
  n.y = d; // y = profondeur = niveau vertical
  layout(n.r, d + 1, c); // traiter ensuite tout le sous-arbre droit
}

// Collecte tous les nœuds dans un tableau plat (pour calculer viewBox)
function tousLesNoeuds(n, acc = []) {
  if (!n) return acc;
  acc.push(n);
  tousLesNoeuds(n.l, acc);
  tousLesNoeuds(n.r, acc);
  return acc;
}

// Coordonnée pixel X d'un nœud (avec offset ox pour marges)
function px(n, ox) {
  return n.x * (R * 2 + HGAP) + R + ox;
}

// Coordonnée pixel Y d'un nœud (avec offset oy pour marges)
function py(n, oy) {
  return n.y * VGAP + R + oy;
}

// Créer un élément SVG dans le bon namespace XML
function el(tag) {
  return document.createElementNS(NS, tag);
}

// ─────────────────────────────────────────────────────
// ÉTAPE 3 — Dessiner les arêtes (lignes entre nœuds)
//
// On dessine les arêtes EN PREMIER pour qu'elles soient
// derrière les cercles des nœuds.
// ─────────────────────────────────────────────────────
function dessinerAretes(n, g, ox, oy) {
  if (!n) return;

  function arete(a, b) {
    const line = el("line");
    line.setAttribute("x1", px(a, ox));
    line.setAttribute("y1", py(a, oy));
    line.setAttribute("x2", px(b, ox));
    line.setAttribute("y2", py(b, oy));
    line.setAttribute("stroke", C.arete);
    line.setAttribute("stroke-width", "1.5");
    g.appendChild(line);
  }

  if (n.l) {
    arete(n, n.l);
    dessinerAretes(n.l, g, ox, oy);
  }
  if (n.r) {
    arete(n, n.r);
    dessinerAretes(n.r, g, ox, oy);
  }
}

// ─────────────────────────────────────────────────────
// ÉTAPE 4 — Dessiner les nœuds (cercles + labels)
//
// Pour chaque nœud, on choisit le style selon son état :
//   - nœud recherché → amber
//   - sur le chemin  → teal
//   - feuille        → bleu
//   - racine         → violet vif
//   - nœud interne   → violet discret
// ─────────────────────────────────────────────────────
function dessinerNoeuds(n, g, ox, oy, estRacine) {
  if (!n) return;

  const x = px(n, ox);
  const y = py(n, oy);

  // Choisir le style
  let style;
  if (_noeudRecherche === n.v) style = C.recherche;
  else if (_noeudschemin.has(n.v)) style = C.chemin;
  else if (_noeudsSurligne.has(n.v)) style = C.surligne;
  else if (estRacine) style = C.racine;
  else if (!n.l && !n.r) style = C.feuille;
  else style = C.interne;

  // Cercle
  const cercle = el("circle");
  cercle.setAttribute("cx", x);
  cercle.setAttribute("cy", y);
  cercle.setAttribute("r", R);
  cercle.setAttribute("fill", style.fill);
  cercle.setAttribute("stroke", style.stroke);
  cercle.setAttribute("stroke-width", style.sw);
  cercle.style.cursor = "pointer";

  // Effet glow sur les nœuds spéciaux
  if (style === C.recherche || style === C.chemin)
    cercle.setAttribute("filter", "url(#glow)");

  g.appendChild(cercle);

  // Label texte (valeur du nœud)
  const texte = el("text");
  texte.setAttribute("x", x);
  texte.setAttribute("y", y);
  texte.setAttribute("text-anchor", "middle");
  texte.setAttribute("dominant-baseline", "central");
  texte.setAttribute("fill", C.texte);
  texte.setAttribute("font-size", "11px");
  texte.setAttribute("font-family", "JetBrains Mono, Courier New, monospace");
  texte.setAttribute("font-weight", "700");
  texte.style.pointerEvents = "none";
  texte.style.userSelect = "none";
  texte.textContent = n.v;
  g.appendChild(texte);

  // Tooltip au survol
  cercle.addEventListener("mouseenter", (e) => {
    const isFeuille = !n.l && !n.r;
    const tip = document.getElementById("tooltip");
    if (!tip) return;
    tip.innerHTML = `
      <div style="font-family:monospace;font-size:11px">
        <span style="color:#A78BFA;font-weight:bold">valeur : ${n.v}</span><br>
        <span style="color:#6B7280">profondeur : ${n.y}</span><br>
        <span style="color:#6B7280">${isFeuille ? "feuille" : "nœud interne"}${estRacine ? " · racine" : ""}</span>
      </div>`;
    tip.style.display = "block";
    tip.style.left = e.pageX + 12 + "px";
    tip.style.top = e.pageY - 12 + "px";
  });
  cercle.addEventListener("mouseleave", () => {
    const tip = document.getElementById("tooltip");
    if (tip) tip.style.display = "none";
  });

  // Récursion sur les enfants
  dessinerNoeuds(n.l, g, ox, oy, false);
  dessinerNoeuds(n.r, g, ox, oy, false);
}

// ─────────────────────────────────────────────────────
// FONCTION PRINCIPALE — exportée et appelée depuis main.js
//
// 1. Convertit le JSON C
// 2. Calcule le layout
// 3. Ajuste le viewBox du SVG
// 4. Dessine arêtes puis nœuds
// ─────────────────────────────────────────────────────
export function rendreArbre(jsonC) {
  const svg = document.getElementById("tree-svg");
  const g = document.getElementById("tree-g");
  const emptyDiv = document.getElementById("empty-state");

  if (!svg || !g) return;

  // Vider le groupe de dessin
  g.innerHTML = "";

  // Cas arbre vide
  if (!jsonC) {
    if (emptyDiv) emptyDiv.style.display = "flex";
    return;
  }
  if (emptyDiv) emptyDiv.style.display = "none";

  // Étape 1 : convertir
  const racine = convertir(jsonC);
  if (!racine) {
    if (emptyDiv) emptyDiv.style.display = "flex";
    return;
  }

  // Étape 2 : calculer les positions (x, y) de chaque nœud
  layout(racine, 0, { v: 0 });

  // Étape 3 : calculer la taille nécessaire du SVG
  const tous = tousLesNoeuds(racine);
  const minX = Math.min(...tous.map((n) => n.x));
  const maxX = Math.max(...tous.map((n) => n.x));
  const maxY = Math.max(...tous.map((n) => n.y));

  // Largeur et hauteur du viewBox
  const W = (maxX - minX + 1) * (R * 2 + HGAP) + 80;
  const H = (maxY + 1) * VGAP + 80;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

  // Offset pour centrer et laisser une marge de 40px
  const ox = 40 - minX * (R * 2 + HGAP);
  const oy = 40;

  // Étape 4 : dessiner (arêtes d'abord, puis nœuds par-dessus)
  dessinerAretes(racine, g, ox, oy);
  dessinerNoeuds(racine, g, ox, oy, true);

  // Appliquer zoom/pan courant
  g.setAttribute("transform", `translate(${_panX},${_panY}) scale(${_scale})`);
}

// ─────────────────────────────────────────────────────
// ANIMATION DE RECHERCHE
// Met en surbrillance les nœuds du chemin un par un,
// puis termine sur le nœud trouvé en amber
// ─────────────────────────────────────────────────────
export function animerRecherche(chemin, jsonC) {
  if (!chemin || chemin.length === 0) return;

  clearSurbrillance();

  chemin.forEach((valeur, i) => {
    setTimeout(() => {
      // Ajouter progressivement les nœuds au chemin
      _noeudschemin.add(valeur);
      rendreArbre(jsonC);
    }, i * 450);
  });

  // À la fin : le dernier nœud passe en amber (trouvé)
  setTimeout(
    () => {
      clearSurbrillance();
      _noeudRecherche = chemin[chemin.length - 1];
      rendreArbre(jsonC);
    },
    chemin.length * 450 + 300,
  );
}

// ─────────────────────────────────────────────────────
// ZOOM / PAN
// ─────────────────────────────────────────────────────
let _scale = 1,
  _panX = 0,
  _panY = 0;

export function initZoomPan(getJson) {
  const canvas = document.getElementById("viz-container");
  if (!canvas) return;

  // Zoom molette
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      _scale = Math.min(
        3,
        Math.max(0.2, _scale + (e.deltaY < 0 ? 0.12 : -0.12)),
      );
      const g = document.getElementById("tree-g");
      if (g)
        g.setAttribute(
          "transform",
          `translate(${_panX},${_panY}) scale(${_scale})`,
        );
    },
    { passive: false },
  );

  // Drag pan
  let dragging = false,
    lx = 0,
    ly = 0;
  canvas.addEventListener("mousedown", (e) => {
    dragging = true;
    lx = e.clientX;
    ly = e.clientY;
    canvas.style.cursor = "grabbing";
  });
  document.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    _panX += e.clientX - lx;
    _panY += e.clientY - ly;
    lx = e.clientX;
    ly = e.clientY;
    const g = document.getElementById("tree-g");
    if (g)
      g.setAttribute(
        "transform",
        `translate(${_panX},${_panY}) scale(${_scale})`,
      );
  });
  document.addEventListener("mouseup", () => {
    dragging = false;
    canvas.style.cursor = "grab";
  });
}

export function resetVue(jsonC) {
  _scale = 1;
  _panX = 0;
  _panY = 0;
  rendreArbre(jsonC);
}
