// js/wasm-bridge.js
// Charge le module WebAssembly et expose une API propre
// identique à celle du TUI.

let _mod = null; // instance du module WASM
let _ptr = null; // pointeur vers l'Arbre C en mémoire WASM

// ─────────────────────────────────────────────────────
// INITIALISATION
// Charge le .wasm et crée l'arbre côté C
// ─────────────────────────────────────────────────────

export async function initWasm() {
  // ArbreModule est défini dans wasm/arbre.js généré par emcc
  _mod = await ArbreModule();

  // cwrap crée une fonction JS qui appelle une fonction C
  // Signature : cwrap(nom_C, type_retour, [types_args])
  // "number" = int ou pointer, "string" = char*, "void" = void
  _api = {
    creer: _mod.cwrap("arbre_creer", "number", []),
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
  };

  // Fonctions qui prennent/retournent des buffers — gérées manuellement
  _ptr = _api.creer();
  if (!_ptr) throw new Error("Échec malloc arbre côté C");
}

let _api = null;

// ─────────────────────────────────────────────────────
// HELPERS MÉMOIRE
// En WASM, on ne peut pas passer de tableaux JS directement.
// Il faut allouer de la mémoire dans l'espace WASM,
// y écrire les données, appeler la fonction C,
// puis lire le résultat et libérer la mémoire.
// ─────────────────────────────────────────────────────

function allouerBufferInt(taille) {
  // malloc dans l'espace mémoire WASM
  // taille * 4 car un int = 4 octets
  const ptr = _mod._malloc(taille * 4);
  return ptr;
}

function lireBufferInt(ptr, n) {
  // HEAP32 = vue Int32 sur la mémoire WASM
  // ptr >> 2 = convertir adresse octet en index Int32
  const debut = ptr >> 2;
  return Array.from(_mod.HEAP32.subarray(debut, debut + n));
}

function allouerBufferChar(taille) {
  return _mod._malloc(taille);
}

function lireBufferChar(ptr) {
  return _mod.UTF8ToString(ptr);
}

function allouerString(str) {
  // Convertir une string JS en string C dans la mémoire WASM
  const len = _mod.lengthBytesUTF8(str) + 1;
  const ptr = _mod._malloc(len);
  _mod.stringToUTF8(str, ptr, len);
  return ptr;
}

// ─────────────────────────────────────────────────────
// API PUBLIQUE — identique au TUI
// ─────────────────────────────────────────────────────

export const arbre = {
  inserer(valeur) {
    const ok = _api.inserer(_ptr, valeur) === 1;
    return {
      ok,
      message: ok ? `✓ ${valeur} inséré` : `⚠ ${valeur} existe déjà`,
    };
  },

  insererMultiple(valeurs) {
    const str = valeurs.join(" ");
    const strPtr = allouerString(str);
    // arbre_inserer_chaine non wrappé dans cwrap car string C spéciale
    const fn = _mod.cwrap("arbre_inserer_chaine", "number", [
      "number",
      "number",
    ]);
    const n = fn(_ptr, strPtr);
    _mod._free(strPtr);
    return { ok: n > 0, message: `✓ ${n} valeur(s) insérée(s)` };
  },

  supprimer(valeur) {
    const ok = _api.supprimer(_ptr, valeur) === 1;
    return {
      ok,
      message: ok ? `✓ ${valeur} supprimé` : `✗ ${valeur} introuvable`,
    };
  },

  rechercher(valeur) {
    const ok = _api.rechercherExiste(_ptr, valeur) === 1;
    return { ok, message: ok ? `✓ ${valeur} trouvé` : `✗ ${valeur} absent` };
  },

  stats() {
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

  estVide() {
    return _api.estVide(_ptr) === 1;
  },

  profondeur(valeur) {
    return _api.profondeur(_ptr, valeur);
  },

  _parcourir(fnNom) {
    const buf = allouerBufferInt(1024);
    const fn = _mod.cwrap(fnNom, "number", ["number", "number", "number"]);
    const n = fn(_ptr, buf, 1024);
    const res = lireBufferInt(buf, n);
    _mod._free(buf);
    return res;
  },

  infixe() {
    return this._parcourir("arbre_parcours_infixe");
  },
  prefixe() {
    return this._parcourir("arbre_parcours_prefixe");
  },
  postfixe() {
    return this._parcourir("arbre_parcours_postfixe");
  },

  tousLesChemins() {
    const buf = allouerBufferChar(8192);
    const fn = _mod.cwrap("arbre_tous_chemins", "void", [
      "number",
      "number",
      "number",
    ]);
    fn(_ptr, buf, 8192);
    const json = lireBufferChar(buf);
    _mod._free(buf);
    try {
      return JSON.parse(json);
    } catch {
      return [];
    }
  },

  cheminVers(cible) {
    const buf = allouerBufferInt(128);
    const fn = _mod.cwrap("arbre_chemin_vers", "number", [
      "number",
      "number",
      "number",
      "number",
    ]);
    const len = fn(_ptr, cible, buf, 128);
    const ok = len !== -1;
    const res = ok ? lireBufferInt(buf, len) : [];
    _mod._free(buf);
    return { trouve: ok, chemin: res, longueur: ok ? len : 0 };
  },

  versJson() {
    const buf = allouerBufferChar(32768);
    _api.versJson(_ptr, buf, 32768);
    const json = lireBufferChar(buf);
    _mod._free(buf);
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  },

  aleatoire(n, min = 1, max = 999) {
    _api.insererAleatoire(_ptr, n, min, max);
    return { ok: true, message: `✓ ${n} valeurs aléatoires insérées` };
  },

  vider() {
    _api.vider(_ptr);
  },

  liberer() {
    _api.liberer(_ptr);
    _ptr = null;
  },
};
