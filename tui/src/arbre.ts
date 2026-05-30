import { dlopen, FFIType, toArrayBuffer } from "bun:ffi";
import { join } from "path";
import type {
  ResultatOperation,
  StatsArbre,
  ResultatParcours,
  ResultatChemin,
} from "./types";

/* ─────────────────────────────────────────
   Charger le .dll
───────────────────────────────────────── */

const DLL_PATH = join(import.meta.dir, "..", "arbre.dll");

const { symbols } = dlopen(DLL_PATH, {
  /* Cycle de vie */
  arbre_creer: { args: [], returns: FFIType.ptr },
  arbre_liberer: { args: [FFIType.ptr], returns: FFIType.void },
  arbre_vider: { args: [FFIType.ptr], returns: FFIType.void },

  /* Opérations — retournent tous des int, jamais de ptr struct */
  arbre_inserer: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
  arbre_supprimer: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
  arbre_rechercher_existe: {
    args: [FFIType.ptr, FFIType.i32],
    returns: FFIType.i32,
  },

  /* Propriétés — tous retournent int */
  arbre_taille: { args: [FFIType.ptr], returns: FFIType.i32 },
  arbre_est_vide: { args: [FFIType.ptr], returns: FFIType.i32 },
  arbre_profondeur: { args: [FFIType.ptr, FFIType.i32], returns: FFIType.i32 },
  arbre_get_hauteur: { args: [FFIType.ptr], returns: FFIType.i32 },
  arbre_get_nb_feuilles: { args: [FFIType.ptr], returns: FFIType.i32 },
  arbre_get_equilibre: { args: [FFIType.ptr], returns: FFIType.i32 },
  arbre_get_min: { args: [FFIType.ptr], returns: FFIType.i32 },
  arbre_get_max: { args: [FFIType.ptr], returns: FFIType.i32 },

  /* Parcours — wrappers qui prennent Arbre* directement */
  arbre_parcours_infixe: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.i32],
    returns: FFIType.i32,
  },
  arbre_parcours_prefixe: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.i32],
    returns: FFIType.i32,
  },
  arbre_parcours_postfixe: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.i32],
    returns: FFIType.i32,
  },

  /* Chemins */
  arbre_tous_chemins: {
    args: [FFIType.ptr, FFIType.ptr, FFIType.i32],
    returns: FFIType.void,
  },
  arbre_chemin_vers: {
    args: [FFIType.ptr, FFIType.i32, FFIType.ptr, FFIType.i32],
    returns: FFIType.i32,
  },

  /* Opérations avancées */
  arbre_inserer_chaine: {
    args: [FFIType.ptr, FFIType.cstring],
    returns: FFIType.i32,
  },
  arbre_inserer_aleatoire: {
    args: [FFIType.ptr, FFIType.i32, FFIType.i32, FFIType.i32],
    returns: FFIType.void,
  },
  arbre_sauvegarder: {
    args: [FFIType.ptr, FFIType.cstring],
    returns: FFIType.i32,
  },
  arbre_charger: {
    args: [FFIType.ptr, FFIType.cstring],
    returns: FFIType.i32,
  },
});

/* ─────────────────────────────────────────
   Helpers internes
───────────────────────────────────────── */

// Créer un buffer Int32 partagé avec le C
function creerBufferInt(taille: number): {
  buffer: Uint8Array;
  array: Int32Array;
} {
  const array = new Int32Array(taille);
  const buffer = new Uint8Array(array.buffer);
  return { buffer, array };
}

// Encoder une string C (null-terminated)
function cstring(s: string): Uint8Array {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(s);
  const buf = new Uint8Array(bytes.length + 1); // +1 pour le \0
  buf.set(bytes);
  return buf;
}

/* ─────────────────────────────────────────
   Classe principale
───────────────────────────────────────── */

export class Arbre {
  private readonly ptr: unknown;
  private static readonly BUFFER_INT = 1024;
  private static readonly BUFFER_CHAR = 8192;

  constructor() {
    this.ptr = symbols.arbre_creer();
    if (!this.ptr)
      throw new Error("Échec initialisation arbre (malloc échoué côté C)");
  }

  /* ── Cycle de vie ── */

  liberer(): void {
    symbols.arbre_liberer(this.ptr);
  }

  vider(): void {
    symbols.arbre_vider(this.ptr);
  }

  estVide(): boolean {
    return symbols.arbre_est_vide(this.ptr) === 1;
  }

  /* ── Opérations ── */

  inserer(valeur: number): ResultatOperation {
    const ok = symbols.arbre_inserer(this.ptr, valeur) === 1;
    return {
      ok,
      message: ok
        ? `✓ ${valeur} inséré avec succès`
        : `⚠ ${valeur} existe déjà (doublon ignoré)`,
      valeur,
    };
  }

  insererMultiple(valeurs: number[]): ResultatOperation {
    const encoded = cstring(valeurs.join(" "));
    const n = symbols.arbre_inserer_chaine(this.ptr, encoded);
    return {
      ok: n > 0,
      message: `✓ ${n} valeur(s) insérée(s) sur ${valeurs.length}`,
    };
  }

  supprimer(valeur: number): ResultatOperation {
    const ok = symbols.arbre_supprimer(this.ptr, valeur) === 1;
    return {
      ok,
      message: ok
        ? `✓ ${valeur} supprimé avec succès`
        : `✗ ${valeur} introuvable dans l'arbre`,
      valeur,
    };
  }

  rechercher(valeur: number): ResultatOperation {
    const ok = symbols.arbre_rechercher_existe(this.ptr, valeur) === 1;
    return {
      ok,
      message: ok
        ? `✓ ${valeur} trouvé dans l'arbre`
        : `✗ ${valeur} absent de l'arbre`,
      valeur,
    };
  }

  /* ── Propriétés ── */

  stats(): StatsArbre {
    // Tout est int → aucun risque de segfault
    const min = symbols.arbre_get_min(this.ptr);
    const max = symbols.arbre_get_max(this.ptr);

    return {
      taille: symbols.arbre_taille(this.ptr),
      hauteur: symbols.arbre_get_hauteur(this.ptr),
      nbFeuilles: symbols.arbre_get_nb_feuilles(this.ptr),
      estEquilibre: symbols.arbre_get_equilibre(this.ptr) === 1,
      min: min === -1 ? null : min,
      max: max === -1 ? null : max,
    };
  }

  profondeur(valeur: number): number {
    return symbols.arbre_profondeur(this.ptr, valeur);
  }

  /* ── Parcours ── */

  private parcourir(
    nom: string,
    fn: (p: unknown, buf: Uint8Array, max: number) => number,
  ): ResultatParcours {
    const { buffer, array } = creerBufferInt(Arbre.BUFFER_INT);
    const n = fn(this.ptr, buffer, Arbre.BUFFER_INT);
    return {
      nom,
      valeurs: Array.from(array.slice(0, n)),
    };
  }

  infixe(): ResultatParcours {
    return this.parcourir(
      "Infixe (G → Parent → D)",
      symbols.arbre_parcours_infixe,
    );
  }

  prefixe(): ResultatParcours {
    return this.parcourir(
      "Préfixe (Parent → G → D)",
      symbols.arbre_parcours_prefixe,
    );
  }

  postfixe(): ResultatParcours {
    return this.parcourir(
      "Postfixe (G → D → Parent)",
      symbols.arbre_parcours_postfixe,
    );
  }

  /* ── Chemins ── */

  tousLesChemins(): string[] {
    const buffer = new Uint8Array(Arbre.BUFFER_CHAR);
    symbols.arbre_tous_chemins(this.ptr, buffer, Arbre.BUFFER_CHAR);

    // Lire jusqu'au premier octet nul
    let fin = buffer.indexOf(0);
    if (fin === -1) fin = Arbre.BUFFER_CHAR;

    const json = new TextDecoder().decode(buffer.subarray(0, fin));
    try {
      return JSON.parse(json) as string[];
    } catch {
      return [];
    }
  }

  cheminVers(cible: number): ResultatChemin {
    const { buffer, array } = creerBufferInt(128);
    const longueur = symbols.arbre_chemin_vers(this.ptr, cible, buffer, 128);
    const trouve = longueur !== -1;
    return {
      trouve,
      chemin: trouve ? Array.from(array.slice(0, longueur)) : [],
      longueur: trouve ? longueur : 0,
    };
  }

  /* ── Persistance ── */

  sauvegarder(chemin: string): ResultatOperation {
    const ok = symbols.arbre_sauvegarder(this.ptr, cstring(chemin)) === 1;
    return {
      ok,
      message: ok
        ? `✓ Arbre sauvegardé dans "${chemin}"`
        : `✗ Erreur de sauvegarde dans "${chemin}"`,
    };
  }

  charger(chemin: string): ResultatOperation {
    const ok = symbols.arbre_charger(this.ptr, cstring(chemin)) === 1;
    return {
      ok,
      message: ok
        ? `✓ Arbre chargé depuis "${chemin}"`
        : `✗ Fichier "${chemin}" introuvable ou invalide`,
    };
  }

  /* ── Aléatoire ── */

  aleatoire(n: number, min = 1, max = 999): ResultatOperation {
    symbols.arbre_inserer_aleatoire(this.ptr, n, min, max);
    return {
      ok: true,
      message: `✓ ${n} valeurs aléatoires insérées (entre ${min} et ${max})`,
    };
  }
}
