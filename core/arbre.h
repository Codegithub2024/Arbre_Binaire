#ifndef ARBRE_H
#define ARBRE_H

/* ─────────────────────────────────────────
   Structures
───────────────────────────────────────── */

typedef struct Noeud {
    int            valeur;
    struct Noeud  *gauche;
    struct Noeud  *droit;
} Noeud;

typedef struct {
    Noeud *racine;
    int    taille;
} Arbre;

/* ─────────────────────────────────────────
   Cycle de vie
───────────────────────────────────────── */

Arbre  *arbre_creer(void);
void    arbre_liberer(Arbre *a);
void    arbre_vider(Arbre *a);

/* ─────────────────────────────────────────
   Opérations fondamentales
───────────────────────────────────────── */

int     arbre_inserer(Arbre *a, int valeur);   /* 1=inséré, 0=doublon */
int     arbre_supprimer(Arbre *a, int valeur); /* 1=supprimé, 0=absent */
Noeud  *arbre_rechercher(Arbre *a, int valeur);
int arbre_rechercher_existe(Arbre *a, int valeur);

/* ─────────────────────────────────────────
   Propriétés
───────────────────────────────────────── */

int     arbre_hauteur(const Noeud *n);
int     arbre_taille(const Arbre *a);
int     arbre_nb_feuilles(const Noeud *n);
int     arbre_est_vide(const Arbre *a);
int     arbre_est_equilibre(const Noeud *n);
Noeud  *arbre_min(Noeud *n);
Noeud  *arbre_max(Noeud *n);
int     arbre_profondeur(const Arbre *a, int valeur);

/* ─────────────────────────────────────────
   Parcours (remplissent un buffer int[])
   Retournent le nombre d'éléments écrits
───────────────────────────────────────── */

int     arbre_infixe(const Noeud *n, int *buf, int max);
int     arbre_prefixe(const Noeud *n, int *buf, int max);
int     arbre_postfixe(const Noeud *n, int *buf, int max);

/* ─────────────────────────────────────────
   Chemins
   buf     = buffer de caractères (string JSON)
   max     = taille max du buffer
───────────────────────────────────────── */

/* Tous les chemins racine→feuille au format JSON array of strings    */
void    arbre_chemins(const Arbre *a, char *buf, int max);

/* Chemin vers un nœud précis, dans buf_chemin (tableau int[])        */
/* Retourne la longueur du chemin, -1 si non trouvé                   */
int     arbre_chemin_vers(const Arbre *a, int cible,
                          int *buf_chemin, int max);

#endif /* ARBRE_H */
