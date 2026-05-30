#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "operations.h"

/* ─────────────────────────────────────────
   JSON récursif (pour le frontend D3)
   Format :
   {
     "valeur": 50,
     "gauche": { "valeur": 30, ... },
     "droit":  { "valeur": 70, ... }
   }
───────────────────────────────────────── */
static void json_rec(const Noeud *n, char *buf, int *pos, int max) {
    if (!n) {
        *pos += snprintf(buf + *pos, max - *pos, "null");
        return;
    }

    int written = snprintf(buf + *pos, max - *pos, "{\"valeur\":%d", n->valeur);
    if (written > 0) *pos += written;

    written = snprintf(buf + *pos, max - *pos, ",\"gauche\":");
    if (written > 0) *pos += written;
    json_rec(n->gauche, buf, pos, max);

    written = snprintf(buf + *pos, max - *pos, ",\"droit\":");
    if (written > 0) *pos += written;
    json_rec(n->droit,  buf, pos, max);

    written = snprintf(buf + *pos, max - *pos, "}");
    if (written > 0) *pos += written;
}

void arbre_vers_json(const Noeud *n, char *buf, int max) {
    int pos = 0;
    json_rec(n, buf, &pos, max);
}

/* ─────────────────────────────────────────
   SAUVEGARDE / CHARGEMENT
   Format fichier : parcours préfixe
   # = marqueur NULL (absence de nœud)
───────────────────────────────────────── */
static void sauvegarder_rec(const Noeud *n, FILE *f) {
    if (!n) { fprintf(f, "# "); return; }
    fprintf(f, "%d ", n->valeur);
    sauvegarder_rec(n->gauche, f);
    sauvegarder_rec(n->droit,  f);
}

int arbre_sauvegarder(const Arbre *a, const char *chemin) {
    if (!a) return 0;
    FILE *f = fopen(chemin, "w");
    if (!f) return 0;
    sauvegarder_rec(a->racine, f);
    fclose(f);
    return 1;
}

static Noeud *charger_rec(FILE *f) {
    char token[32];
    if (fscanf(f, "%31s", token) != 1) return NULL;
    if (token[0] == '#') return NULL;

    Noeud *n = malloc(sizeof(Noeud));
    if (!n) return NULL;
    n->valeur = atoi(token);
    n->gauche = charger_rec(f);
    n->droit  = charger_rec(f);
    return n;
}

int arbre_charger(Arbre *a, const char *chemin) {
    if (!a) return 0;
    FILE *f = fopen(chemin, "r");
    if (!f) return 0;

    /* Vider l'arbre existant avant de charger */
    arbre_vider(a);
    a->racine = charger_rec(f);

    /* Recalculer la taille */
    int buf[4096]; int idx = 0;
    a->taille = arbre_infixe(a->racine, buf, 4096);

    fclose(f);
    return 1;
}

/* ─────────────────────────────────────────
   PARCOURS
───────────────────────────────────────── */

int arbre_parcours_infixe(Arbre *a, int *buf, int max) {
  if (!a) return 0;
  return arbre_infixe(a->racine, buf, max);
}

int arbre_parcours_prefixe(Arbre *a, int *buf, int max) {
  if (!a) return 0;
  return arbre_prefixe(a->racine, buf, max);
}

int arbre_parcours_postfixe(Arbre *a, int *buf, int max) {
  if (!a) return 0;
  return arbre_postfixe(a->racine, buf, max);
}

// Wrapper chemins aussi
void arbre_tous_chemins(Arbre *a, char *buf, int max) {
  arbre_chemins(a, buf, max);
}

/* ─────────────────────────────────────────
   INSERTION MULTIPLE
   "10 20 30 40" → insère 4 valeurs
───────────────────────────────────────── */
int arbre_inserer_chaine(Arbre *a, const char *chaine) {
    if (!a || !chaine) return 0;

    char copie[1024];
    strncpy(copie, chaine, sizeof(copie) - 1);
    copie[sizeof(copie) - 1] = '\0';

    int count = 0;
    char *token = strtok(copie, " ,;");
    while (token) {
        int val = atoi(token);
        if (val != 0 || token[0] == '0')  /* éviter faux 0 */
            count += arbre_inserer(a, val);
        token = strtok(NULL, " ,;");
    }
    return count;
}

/* ─────────────────────────────────────────
   GÉNÉRATION ALÉATOIRE
───────────────────────────────────────── */
void arbre_inserer_aleatoire(Arbre *a, int n, int min, int max_val) {
    if (!a || n <= 0 || min >= max_val) return;
    srand((unsigned)time(NULL));
    int range = max_val - min + 1;
    for (int i = 0; i < n; i++)
        arbre_inserer(a, min + rand() % range);
}


int arbre_get_min(Arbre *a) {
  if (!a || !a->racine) return -1;
  Noeud *n = arbre_min(a->racine);
  return n ? n->valeur : -1;
}

/* ─────────────────────────────────────────
   STATISTIQUES
───────────────────────────────────────── */

int arbre_get_max(Arbre *a) {
  if (!a || !a->racine) return -1;
  Noeud *n = arbre_max(a->racine);
  return n ? n->valeur : -1;
}

int arbre_get_hauteur(Arbre *a) {
  if (!a) return -1;
  return arbre_hauteur(a->racine);
}

int arbre_get_nb_feuilles(Arbre *a) {
  if (!a) return 0;
  return arbre_nb_feuilles(a->racine);
}

int arbre_get_equilibre(Arbre *a) {
  if (!a) return 0;
  return arbre_est_equilibre(a->racine);
}

Noeud *arbre_get_racine(Arbre *a) {
    return a ? a->racine : NULL;
}


static Noeud *construire_depuis_tableau(int *tab, int debut, int fin) {
    if (debut > fin) return NULL;
    int milieu = (debut + fin) / 2;
    Noeud *n   = malloc(sizeof(Noeud));
    if (!n) return NULL;
    n->valeur  = tab[milieu];
    n->gauche  = construire_depuis_tableau(tab, debut, milieu - 1);
    n->droit   = construire_depuis_tableau(tab, milieu + 1, fin);
    return n;
}

/* Libérer récursivement — défini ICI pour ne pas dépendre de arbre.c */
static void liberer_noeuds(Noeud *n) {
    if (!n) return;
    liberer_noeuds(n->gauche);
    liberer_noeuds(n->droit);
    free(n);
}

void arbre_equilibrer(Arbre *a) {
    if (!a || !a->racine) return;

    /* 1. Extraire en infixe → tableau trié
       On utilise arbre_infixe() qui prend (Noeud*, int*, int)  */
    int *tab = malloc(a->taille * sizeof(int));
    if (!tab) return;

    /* arbre_infixe est déclarée dans arbre.h : prend Noeud*, int*, int */
    int n = arbre_infixe(a->racine, tab, a->taille);

    /* 2. Libérer les nœuds existants (sans toucher à la struct Arbre) */
    liberer_noeuds(a->racine);
    a->racine = NULL;

    /* 3. Reconstruire depuis le tableau trié */
    a->racine = construire_depuis_tableau(tab, 0, n - 1);
    free(tab);
    /* taille inchangée — même nombre d'éléments */
}

/* Vérification propriété ABR */
static int verifier_rec(Noeud *n, int *min, int *max) {
    if (!n) return 1;
    if (min && n->valeur <= *min) return 0;
    if (max && n->valeur >= *max) return 0;
    return verifier_rec(n->gauche, min, &n->valeur)
        && verifier_rec(n->droit, &n->valeur, max);
}

int arbre_verifier_abr(Arbre *a) {
    if (!a) return 0;
    return verifier_rec(a->racine, NULL, NULL);
}
