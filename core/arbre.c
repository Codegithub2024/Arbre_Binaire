#include <stdlib.h>
#include <stdio.h>
#include <string.h>
#include "arbre.h"

/* ═══════════════════════════════════════════
   CYCLE DE VIE
═══════════════════════════════════════════ */

static Noeud *noeud_creer(int valeur) {
    Noeud *n = malloc(sizeof(Noeud));
    if (!n) return NULL;
    n->valeur = valeur;
    n->gauche = NULL;
    n->droit  = NULL;
    return n;
}

Arbre *arbre_creer(void) {
    Arbre *a = malloc(sizeof(Arbre));
    if (!a) return NULL;
    a->racine = NULL;
    a->taille = 0;
    return a;
}

static void liberer_rec(Noeud *n) {
    if (!n) return;
    liberer_rec(n->gauche);
    liberer_rec(n->droit);
    free(n);
}

void arbre_vider(Arbre *a) {
    if (!a) return;
    liberer_rec(a->racine);
    a->racine = NULL;
    a->taille = 0;
}

void arbre_liberer(Arbre *a) {
    if (!a) return;
    liberer_rec(a->racine);
    free(a);
}

/* ═══════════════════════════════════════════
   INSERTION
═══════════════════════════════════════════ */

static Noeud *inserer_rec(Noeud *n, int valeur, int *insere) {
    if (!n) {
        *insere = 1;
        return noeud_creer(valeur);
    }
    if (valeur < n->valeur)
        n->gauche = inserer_rec(n->gauche, valeur, insere);
    else if (valeur > n->valeur)
        n->droit  = inserer_rec(n->droit,  valeur, insere);
    /* valeur == n->valeur : doublon, on ignore */
    return n;
}

int arbre_inserer(Arbre *a, int valeur) {
    if (!a) return 0;
    int insere = 0;
    a->racine = inserer_rec(a->racine, valeur, &insere);
    if (insere) a->taille++;
    return insere;
}

/* ═══════════════════════════════════════════
   SUPPRESSION — les 3 cas
   ───────────────────────────────────────────
   Cas 1 : nœud est une feuille
           → on le libère directement

   Cas 2 : nœud a UN seul enfant
           → on le remplace par cet enfant

   Cas 3 : nœud a DEUX enfants
           → on le remplace par son successeur
             (le minimum du sous-arbre droit)
             puis on supprime ce successeur
═══════════════════════════════════════════ */

/* Retourne le nœud minimum d'un sous-arbre */
static Noeud *trouver_min(Noeud *n) {
    while (n->gauche)
        n = n->gauche;
    return n;
}

static Noeud *supprimer_rec(Noeud *n, int valeur, int *supprime) {
    /* Cas base : valeur absente */
    if (!n) return NULL;

    if (valeur < n->valeur) {
        /* Chercher dans le sous-arbre gauche */
        n->gauche = supprimer_rec(n->gauche, valeur, supprime);

    } else if (valeur > n->valeur) {
        /* Chercher dans le sous-arbre droit */
        n->droit = supprimer_rec(n->droit, valeur, supprime);

    } else {
        /* ── On a trouvé le nœud à supprimer ── */
        *supprime = 1;

        /* Cas 1 : feuille (aucun enfant) */
        if (!n->gauche && !n->droit) {
            free(n);
            return NULL;
        }

        /* Cas 2a : seulement un enfant droit */
        if (!n->gauche) {
            Noeud *enfant = n->droit;
            free(n);
            return enfant;
        }

        /* Cas 2b : seulement un enfant gauche */
        if (!n->droit) {
            Noeud *enfant = n->gauche;
            free(n);
            return enfant;
        }

        /* Cas 3 : deux enfants
           On trouve le successeur = min(sous-arbre droit)
           On copie sa valeur dans le nœud courant
           On supprime le successeur dans le sous-arbre droit */
        Noeud *successeur  = trouver_min(n->droit);
        n->valeur          = successeur->valeur;
        int dummy          = 0;
        n->droit = supprimer_rec(n->droit, successeur->valeur, &dummy);
    }

    return n;
}

int arbre_supprimer(Arbre *a, int valeur) {
    if (!a || !a->racine) return 0;
    int supprime = 0;
    a->racine = supprimer_rec(a->racine, valeur, &supprime);
    if (supprime) a->taille--;
    return supprime;
}

/* ═══════════════════════════════════════════
   RECHERCHE
═══════════════════════════════════════════ */

Noeud *arbre_rechercher(Arbre *a, int valeur) {
    if (!a) return NULL;
    Noeud *courant = a->racine;
    while (courant) {
        if (valeur == courant->valeur) return courant;
        courant = (valeur < courant->valeur)
                  ? courant->gauche
                  : courant->droit;
    }
    return NULL;
}

int arbre_rechercher_existe(Arbre *a, int valeur) {
  return arbre_rechercher(a, valeur) != NULL ? 1 : 0;
}

/* ═══════════════════════════════════════════
   PROPRIÉTÉS
═══════════════════════════════════════════ */

int arbre_hauteur(const Noeud *n) {
    if (!n) return -1;
    int g = arbre_hauteur(n->gauche);
    int d = arbre_hauteur(n->droit);
    return 1 + (g > d ? g : d);
}

int arbre_taille(const Arbre *a) {
    return a ? a->taille : 0;
}

int arbre_nb_feuilles(const Noeud *n) {
    if (!n) return 0;
    if (!n->gauche && !n->droit) return 1;
    return arbre_nb_feuilles(n->gauche)
         + arbre_nb_feuilles(n->droit);
}

int arbre_est_vide(const Arbre *a) {
    return !a || !a->racine;
}

int arbre_est_equilibre(const Noeud *n) {
    if (!n) return 1;
    int g = arbre_hauteur(n->gauche);
    int d = arbre_hauteur(n->droit);
    int diff = g - d;
    if (diff < -1 || diff > 1) return 0;
    return arbre_est_equilibre(n->gauche)
        && arbre_est_equilibre(n->droit);
}

Noeud *arbre_min(Noeud *n) {
    if (!n) return NULL;
    while (n->gauche) n = n->gauche;
    return n;
}

Noeud *arbre_max(Noeud *n) {
    if (!n) return NULL;
    while (n->droit) n = n->droit;
    return n;
}

int arbre_profondeur(const Arbre *a, int valeur) {
    if (!a) return -1;
    Noeud *courant = a->racine;
    int profondeur = 0;
    while (courant) {
        if (valeur == courant->valeur) return profondeur;
        courant = (valeur < courant->valeur)
                  ? courant->gauche
                  : courant->droit;
        profondeur++;
    }
    return -1; /* non trouvé */
}

/* ═══════════════════════════════════════════
   PARCOURS
═══════════════════════════════════════════ */

int arbre_infixe(const Noeud *n, int *buf, int max) {
    if (!n || max <= 0) return 0;
    int g = arbre_infixe(n->gauche, buf, max);
    if (g >= max) return g;
    buf[g] = n->valeur;
    int d = arbre_infixe(n->droit, buf + g + 1, max - g - 1);
    return g + 1 + d;
}

int arbre_prefixe(const Noeud *n, int *buf, int max) {
    if (!n || max <= 0) return 0;
    buf[0] = n->valeur;
    int g = arbre_prefixe(n->gauche, buf + 1, max - 1);
    int d = arbre_prefixe(n->droit,  buf + 1 + g, max - 1 - g);
    return 1 + g + d;
}

int arbre_postfixe(const Noeud *n, int *buf, int max) {
    if (!n || max <= 0) return 0;
    int g = arbre_postfixe(n->gauche, buf, max);
    int d = arbre_postfixe(n->droit,  buf + g, max - g);
    if (g + d < max) buf[g + d] = n->valeur;
    return g + d + 1;
}

/* ═══════════════════════════════════════════
   CHEMINS
═══════════════════════════════════════════ */

/* Chemin racine → un nœud précis */
int arbre_chemin_vers(const Arbre *a, int cible,
                      int *buf_chemin, int max) {
    if (!a) return -1;
    Noeud *courant = a->racine;
    int len = 0;
    while (courant && len < max) {
        buf_chemin[len++] = courant->valeur;
        if (cible == courant->valeur) return len;
        courant = (cible < courant->valeur)
                  ? courant->gauche
                  : courant->droit;
    }
    return -1;
}

/* ── Chemins racine→feuille (JSON) ── */
typedef struct {
    char *buf;
    int   pos;
    int   max;
    int   premier;  /* pour la virgule entre chemins */
} CtxChemins;

static void chemins_rec(const Noeud *n,
                        int *pile, int profondeur,
                        CtxChemins *ctx) {
    if (!n) return;

    pile[profondeur] = n->valeur;

    /* Feuille : écrire le chemin */
    if (!n->gauche && !n->droit) {
        if (!ctx->premier)
            ctx->pos += snprintf(ctx->buf + ctx->pos,
                                 ctx->max - ctx->pos, ",");
        ctx->premier = 0;

        ctx->pos += snprintf(ctx->buf + ctx->pos,
                             ctx->max - ctx->pos, "\"");
        for (int i = 0; i <= profondeur; i++) {
            ctx->pos += snprintf(ctx->buf + ctx->pos,
                                 ctx->max - ctx->pos,
                                 "%d%s", pile[i],
                                 i < profondeur ? "->" : "");
        }
        ctx->pos += snprintf(ctx->buf + ctx->pos,
                             ctx->max - ctx->pos, "\"");
        return;
    }

    chemins_rec(n->gauche, pile, profondeur + 1, ctx);
    chemins_rec(n->droit,  pile, profondeur + 1, ctx);
}

void arbre_chemins(const Arbre *a, char *buf, int max) {
    if (!buf || max <= 0) return;
    if (!a || !a->racine) {
        snprintf(buf, max, "[]");
        return;
    }

    int pile[128] = {0};
    CtxChemins ctx = { buf, 0, max, 1 };

    ctx.pos += snprintf(buf, max, "[");
    chemins_rec(a->racine, pile, 0, &ctx);
    snprintf(buf + ctx.pos, max - ctx.pos, "]");
}
