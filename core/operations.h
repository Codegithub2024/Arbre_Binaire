#ifndef OPERATIONS_H
#define OPERATIONS_H

#include "arbre.h"

/* Sérialisation JSON complète de l'arbre
   (pour le frontend — structure récursive) */
void arbre_vers_json(const Noeud *n, char *buf, int max);

/* Sauvegarde / chargement fichier */
int  arbre_sauvegarder(const Arbre *a, const char *chemin);
int  arbre_charger(Arbre *a, const char *chemin);

/* Insertion multiple : "10 20 30 40"
   Retourne le nombre de valeurs insérées */
int  arbre_inserer_chaine(Arbre *a, const char *chaine);

/* Génération aléatoire */
void arbre_inserer_aleatoire(Arbre *a, int n, int min, int max_val);

/* Accès racine */
Noeud *arbre_get_racine(Arbre *a);

/* Statistiques */
int arbre_get_min(Arbre *a);
int arbre_get_max(Arbre *a);
int arbre_get_hauteur(Arbre *a);
int arbre_get_nb_feuilles(Arbre *a);
int arbre_get_equilibre(Arbre *a);

void arbre_equilibrer(Arbre *a);
int  arbre_verifier_abr(Arbre *a);

/* Parcours en profondeur */
int  arbre_parcours_infixe(Arbre *a, int *buf, int max);
int  arbre_parcours_prefixe(Arbre *a, int *buf, int max);
int  arbre_parcours_postfixe(Arbre *a, int *buf, int max);
void arbre_tous_chemins(Arbre *a, char *buf, int max);

#endif
