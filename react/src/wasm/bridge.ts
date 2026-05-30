// src/wasm/bridge.ts
// Identique à wasm-bridge.js du frontend HTML
// mais typé TypeScript et adapté pour Vite

// Types de retour
export interface OpResult {
  ok: boolean;
  message: string;
  valeur?: number;
}
export interface StatsArbre {
  taille: number;
  hauteur: number;
  nbFeuilles: number;
  estEquilibre: boolean;
  min: number | null;
  max: number | null;
}
export interface CheminResult {
  trouve: boolean;
  chemin: number[];
  longueur: number;
}
// Format attendu par react-d3-tree
export interface TreeNodeDatum {
  name: string; // valeur affichée
  valeur: number;
  children?: TreeNodeDatum[]; // react-d3-tree attend "children"
}

// ─────────────────────────────────────────────────────
// Variables internes — non exportées
// ─────────────────────────────────────────────────────
let _mod: any = null;
let _api: any = null;
let _ptr: number = 0;

const obtenirRacinePtr = (arbrePtr: number): number => {
  if (!_mod || !arbrePtr) return 0;
  return _mod.HEAP32[arbrePtr >> 2];
};

/**
 * Fonction générique pour extraire un parcours d'entiers depuis la HEAP C
 */
const lireParcoursC = (
  nomFonctionC: string,
  arbrePtr: number,
  maxElements: number = 256,
): number[] => {
  if (!_mod || !arbrePtr) return [];

  // Allocation de la mémoire dans la HEAP (1 int = 4 octets)
  const bufferPtr = _mod._malloc(maxElements * 4);

  // Appel dynamique de la fonction C (ex: _arbre_parcours_infixe)
  const fonction = _mod[`_${nomFonctionC}`];
  if (!fonction) {
    console.error(`Fonction ${nomFonctionC} introuvable.`);
    _mod._free(bufferPtr);
    return [];
  }

  const nbElementsEcrits = fonction(arbrePtr, bufferPtr, maxElements);

  // Lecture de la sous-section de la HEAP32
  const debutIndex = bufferPtr >> 2;
  const resultat = Array.from(
    _mod.HEAP32.subarray(debutIndex, debutIndex + nbElementsEcrits),
  );

  // Toujours libérer la mémoire allouée
  _mod._free(bufferPtr);
  return resultat as unknown as number[];
};

/* ─────────────────────────────────────────
   FONCTIONS EXPORTÉES POUR LES PARCOURS
───────────────────────────────────────── */
export const obtenirInfixe = (arbrePtr: number): number[] =>
  lireParcoursC("arbre_parcours_infixe", arbrePtr);
export const obtenirPrefixe = (arbrePtr: number): number[] =>
  lireParcoursC("arbre_parcours_prefixe", arbrePtr);
export const obtenirPostfixe = (arbrePtr: number): number[] =>
  lireParcoursC("arbre_parcours_postfixe", arbrePtr);

/* ─────────────────────────────────────────
   EXPORTATION JSON (Pour affichage graphique)
───────────────────────────────────────── */
export const exporterArbreJSON = (
  arbrePtr: number,
  maxTaille: number = 8192,
): string => {
  if (!_mod || !arbrePtr) return "{}";

  const racinePtr = obtenirRacinePtr(arbrePtr);
  if (!racinePtr) return "{}";

  const bufferPtr = _mod._malloc(maxTaille);
  _mod._arbre_vers_json(racinePtr, bufferPtr, maxTaille);

  const jsonStr = _mod.UTF8ToString(bufferPtr);
  _mod._free(bufferPtr);
  return jsonStr;
};

/* ─────────────────────────────────────────
   SAUVEGARDE & CHARGEMENT VIA EMSCRIPTEN FS
───────────────────────────────────────── */
export const sauvegarderArbreFichier = (
  arbrePtr: number,
): Uint8Array | null => {
  if (!_mod || !arbrePtr) return null;

  const cheminVirtuel = "/arbre_export.dat";

  // Allocation et conversion de la chaîne de chemin pour le C
  const length = cheminVirtuel.length * 4 + 1;
  const cheminBuf = _mod._malloc(length);
  _mod.stringToUTF8(cheminVirtuel, cheminBuf, length);

  const succes = _mod._arbre_sauvegarder(arbrePtr, cheminBuf);
  _mod._free(cheminBuf);

  if (succes === 1) {
    // On récupère les octets écrits par le C dans le système de fichiers virtuel
    const donnéesBrutes = _mod.FS.readFile(cheminVirtuel);
    _mod.FS.unlink(cheminVirtuel); // Nettoyage immédiat de la mémoire virtuelle
    return donnéesBrutes;
  }
  return null;
};

export const chargerArbreFichier = (
  arbrePtr: number,
  octets: Uint8Array,
): boolean => {
  if (!_mod || !arbrePtr) return false;

  const cheminVirtuel = "/arbre_import.dat";

  // Écriture du fichier fourni par l'utilisateur dans le FS d'Emscripten
  _mod.FS.writeFile(cheminVirtuel, octets);

  const length = cheminVirtuel.length * 4 + 1;
  const cheminBuf = _mod._malloc(length);
  _mod.stringToUTF8(cheminVirtuel, cheminBuf, length);

  const succes = _mod._arbre_charger(arbrePtr, cheminBuf);
  _mod._free(cheminBuf);
  _mod.FS.unlink(cheminVirtuel); // Nettoyage

  return succes === 1;
};

// ─────────────────────────────────────────────────────
// INIT — charger le module WASM
// ─────────────────────────────────────────────────────
export async function initWasm(): Promise<void> {
  // ArbreModule est chargé via le script dans index.html
  // On attend qu'il soit disponible sur window
  const ArbreModule = (window as any).ArbreModule;
  if (!ArbreModule)
    throw new Error("ArbreModule non trouvé — vérifier public/wasm/arbre.js");

  _mod = await ArbreModule();

  // Wrapper cwrap pour chaque fonction C
  _api = {
    creer: _mod.cwrap("arbre_creer", "number", []),
    getRacine: _mod.cwrap("arbre_get_racine", "number", ["number"]),
    liberer: _mod.cwrap("arbre_liberer", "void", ["number"]),
    vider: _mod.cwrap("arbre_vider", "void", ["number"]),
    inserer: _mod.cwrap("arbre_inserer", "number", ["number", "number"]),
    supprimer: _mod.cwrap("arbre_supprimer", "number", ["number", "number"]),
    rechercherExiste: _mod.cwrap("arbre_rechercher_existe", "number", [
      "number",
      "number",
    ]),
    taille: _mod.cwrap("arbre_taille", "number", ["number"]),
    hauteur: _mod.cwrap("arbre_get_hauteur", "number", ["number"]),
    nbFeuilles: _mod.cwrap("arbre_get_nb_feuilles", "number", ["number"]),
    estEquilibre: _mod.cwrap("arbre_get_equilibre", "number", ["number"]),
    getMin: _mod.cwrap("arbre_get_min", "number", ["number"]),
    getMax: _mod.cwrap("arbre_get_max", "number", ["number"]),
    estVide: _mod.cwrap("arbre_est_vide", "number", ["number"]),
    profondeur: _mod.cwrap("arbre_profondeur", "number", ["number", "number"]),
    versJson: _mod.cwrap("arbre_vers_json", "void", [
      "number",
      "number",
      "number",
    ]),
    insererAleatoire: _mod.cwrap("arbre_inserer_aleatoire", "void", [
      "number",
      "number",
      "number",
      "number",
    ]),
    equilibrer: _mod.cwrap("arbre_equilibrer", "void", ["number"]),
    verifierAbr: _mod.cwrap("arbre_verifier_abr", "number", ["number"]),
    sauvegarder: _mod.cwrap("arbre_sauvegarder", "number", [
      "number",
      "number",
    ]),
    charger: _mod.cwrap("arbre_charger", "number", ["number", "number"]),
  };

  _ptr = _api.creer();
  if (!_ptr) throw new Error("arbre_creer() a retourné NULL");
}

// ─────────────────────────────────────────────────────
// HELPERS MÉMOIRE
// ─────────────────────────────────────────────────────
function allocInt(n: number) {
  return _mod._malloc(n * 4);
}
function allocChar(n: number) {
  return _mod._malloc(n);
}
function readInt(ptr: number, n: number): number[] {
  return Array.from(_mod.HEAP32.subarray(ptr >> 2, (ptr >> 2) + n));
}
function readStr(ptr: number): string {
  return _mod.UTF8ToString(ptr);
}
function allocStr(s: string): number {
  const len = _mod.lengthBytesUTF8(s) + 1;
  const ptr = _mod._malloc(len);
  _mod.stringToUTF8(s, ptr, len);
  return ptr;
}

// ─────────────────────────────────────────────────────
// CONVERSION JSON C → format react-d3-tree
//
// Le C retourne { valeur, gauche, droit }
// react-d3-tree attend { name, children[] }
// On convertit récursivement
// ─────────────────────────────────────────────────────
function convertirPourD3(json: any): TreeNodeDatum | null {
  if (!json || json.valeur === undefined || json.valeur === null) return null;

  const node: TreeNodeDatum = {
    name: String(json.valeur),
    valeur: json.valeur,
  };

  const enfants: TreeNodeDatum[] = [];
  const g =
    json.gauche && json.gauche.valeur !== undefined
      ? convertirPourD3(json.gauche)
      : null;
  const d =
    json.droit && json.droit.valeur !== undefined
      ? convertirPourD3(json.droit)
      : null;

  // react-d3-tree positionne les enfants dans l'ordre d'insertion.
  // Pour garder gauche à gauche et droite à droite,
  // on insère toujours les deux (null remplacé par un fantôme invisible)
  // SEULEMENT si le nœud a au moins un enfant réel.
  if (g || d) {
    // Nœud fantôme invisible pour combler le côté manquant
    const fantome: TreeNodeDatum = { name: "", valeur: -1, children: [] };
    enfants.push(g ?? fantome);
    enfants.push(d ?? fantome);
    node.children = enfants;
  }

  return node;
}

// ─────────────────────────────────────────────────────
// API PUBLIQUE
// ─────────────────────────────────────────────────────
export const arbre = {
  inserer(v: number): OpResult {
    const ok = _api.inserer(_ptr, v) === 1;
    return {
      ok,
      message: ok ? `✓ ${v} inséré` : `⚠ ${v} existe déjà`,
      valeur: v,
    };
  },

  insererMultiple(vals: number[]): OpResult {
    const ptr = allocStr(vals.join(" "));
    const fn = _mod.cwrap("arbre_inserer_chaine", "number", [
      "number",
      "number",
    ]);
    const n = fn(_ptr, ptr);
    _mod._free(ptr);
    return { ok: n > 0, message: `✓ ${n} valeur(s) insérée(s)` };
  },

  supprimer(v: number): OpResult {
    const ok = _api.supprimer(_ptr, v) === 1;
    return { ok, message: ok ? `✓ ${v} supprimé` : `✗ ${v} introuvable` };
  },

  rechercher(v: number): OpResult {
    const ok = _api.rechercherExiste(_ptr, v) === 1;
    return { ok, message: ok ? `✓ ${v} trouvé` : `✗ ${v} absent` };
  },

  stats(): StatsArbre {
    const min = _api.getMin(_ptr);
    const max = _api.getMax(_ptr);
    return {
      taille: _api.taille(_ptr),
      hauteur: _api.hauteur(_ptr),
      nbFeuilles: _api.nbFeuilles(_ptr),
      estEquilibre: _api.estEquilibre(_ptr) === 1,
      min: min === -1 ? null : min,
      max: max === -1 ? null : max,
    };
  },

  estVide(): boolean {
    return _api.estVide(_ptr) === 1;
  },

  profondeur(v: number): number {
    return _api.profondeur(_ptr, v);
  },

  parcourir(fnNom: string): number[] {
    const buf = allocInt(1024);
    const fn = _mod.cwrap(fnNom, "number", ["number", "number", "number"]);
    const n = fn(_ptr, buf, 1024);
    const res = readInt(buf, n);
    _mod._free(buf);
    return res;
  },

  infixe() {
    return this.parcourir("arbre_parcours_infixe");
  },
  prefixe() {
    return this.parcourir("arbre_parcours_prefixe");
  },
  postfixe() {
    return this.parcourir("arbre_parcours_postfixe");
  },

  tousLesChemins(): string[] {
    const buf = allocChar(8192);
    const fn = _mod.cwrap("arbre_tous_chemins", "void", [
      "number",
      "number",
      "number",
    ]);
    fn(_ptr, buf, 8192);
    const json = readStr(buf);
    _mod._free(buf);
    try {
      return JSON.parse(json);
    } catch {
      return [];
    }
  },

  cheminVers(cible: number): CheminResult {
    const buf = allocInt(128);
    const fn = _mod.cwrap("arbre_chemin_vers", "number", [
      "number",
      "number",
      "number",
      "number",
    ]);
    const len = fn(_ptr, cible, buf, 128);
    const ok = len !== -1;
    const res = ok ? readInt(buf, len) : [];
    _mod._free(buf);
    return { trouve: ok, chemin: res, longueur: ok ? len : 0 };
  },

  // Retourne la structure pour react-d3-tree
  versTreeData(): TreeNodeDatum | null {
    const buf = allocChar(32768);
    // On utilise la fonction helper C pour récupérer le pointeur vers la racine
    const rootPtr = _api.getRacine(_ptr);
    _api.versJson(rootPtr, buf, 32768);
    const json = readStr(buf);
    _mod._free(buf);
    try {
      const parsed = JSON.parse(json);
      return convertirPourD3(parsed);
    } catch {
      return null;
    }
  },

  aleatoire(n: number): OpResult {
    _api.insererAleatoire(_ptr, n, 1, 999);
    return { ok: true, message: `✓ ${n} valeurs aléatoires insérées` };
  },

  vider() {
    _api.vider(_ptr);
  },

  equilibrer(): void {
    _api.equilibrer(_ptr);
  },

  verifierAbr(): boolean {
    return _api.verifierAbr(_ptr) === 1;
  },

  sauvegarder(): boolean {
    const chemin = "/export.dat";
    const ptrChemin = allocStr(chemin);
    const ok = _api.sauvegarder(_ptr, ptrChemin) === 1;
    _mod._free(ptrChemin);

    if (!ok) return false;

    // Lire les octets depuis le FS virtuel Emscripten
    const octets: Uint8Array = _mod.FS.readFile(chemin);
    _mod.FS.unlink(chemin);

    // Déclencher le téléchargement dans le navigateur
    const blob = new Blob([octets], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "arbre.dat";
    a.click();
    URL.revokeObjectURL(url);
    return true;
  },

  // ── Chargement (import fichier navigateur) ─────────────
  // Reçoit les octets lus par FileReader côté React
  // Les écrit dans le FS virtuel puis appelle arbre_charger
  charger(octets: Uint8Array): boolean {
    const chemin = "/import.dat";
    _mod.FS.writeFile(chemin, octets);
    const ptrChemin = allocStr(chemin);
    const ok = _api.charger(_ptr, ptrChemin) === 1;
    _mod._free(ptrChemin);
    _mod.FS.unlink(chemin);
    return ok;
  },

  // ── Import depuis liste texte ──────────────────────────
  // "10 20 30\n40 50" → insère tous les entiers trouvés
  importerListe(texte: string): number {
    const vals = texte
      .split(/[\s,;\n]+/)
      .map(Number)
      .filter((n) => !isNaN(n) && Number.isInteger(n));
    if (!vals.length) return 0;
    const ptr = allocStr(vals.join(" "));
    const fn = _mod.cwrap("arbre_inserer_chaine", "number", [
      "number",
      "number",
    ]);
    const n = fn(_ptr, ptr);
    _mod._free(ptr);
    return n;
  },
};
