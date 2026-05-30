// Résultat d'une opération sur l'arbre
export interface ResultatOperation {
  ok: boolean;
  message: string;
  valeur?: number;
}

// Stats de l'arbre
export interface StatsArbre {
  taille: number;
  hauteur: number;
  nbFeuilles: number;
  estEquilibre: boolean;
  min: number | null;
  max: number | null;
}

// Résultat d'un parcours
export interface ResultatParcours {
  nom: string;
  valeurs: number[];
}

// Résultat d'un chemin
export interface ResultatChemin {
  trouve: boolean;
  chemin: number[];
  longueur: number;
}
