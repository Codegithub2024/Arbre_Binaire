import { useCallback } from "react";
import Tree from "react-d3-tree";
import type { TreeNodeDatum } from "../wasm/bridge";
import type { RawNodeDatum, CustomNodeElementProps } from "react-d3-tree";
import { linkVertical } from "d3-shape";

interface Props {
  data: TreeNodeDatum | null;
  surbrillance: Map<number, "recherche" | "chemin" | "surligne">;
}

// Couleurs selon l'état du nœud
const STYLE: Record<string, { fill: string; stroke: string; sw: number }> = {
  recherche: { fill: "rgba(255,186,61,0.25)", stroke: "#ffba3d", sw: 2.5 },
  chemin: { fill: "rgba(61,223,255,0.18)", stroke: "#3ddfff", sw: 2 },
  surligne: { fill: "rgba(46,204,138,0.18)", stroke: "#2ecc8a", sw: 2 },
  racine: { fill: "rgba(46,204,138,0.2)", stroke: "#3dffa0", sw: 2.5 },
  interne: { fill: "rgba(28,32,48,0.9)", stroke: "#333d58", sw: 1.5 },
  feuille: { fill: "rgba(79,174,255,0.12)", stroke: "#4faeff", sw: 1.5 },
  fantome: { fill: "rgba(0,0,0,0)", stroke: "rgba(0,0,0,0)", sw: 0 },
};

export default function TreeCanvas({ data, surbrillance }: Props) {
  // ── Rendu custom de chaque nœud ─────────────────────
  // react-d3-tree appelle cette fonction pour chaque nœud.
  // On reçoit nodeDatum (les données) et nous dessinons
  // ce qu'on veut en SVG.
  const renderNoeud = useCallback(
    ({ nodeDatum, hierarchyPointNode }: CustomNodeElementProps) => {
      const d = nodeDatum as any;
      const val = d.valeur as number;
      const estFantome = val === -1;

      // Nœud fantôme = invisible, juste pour positionner
      if (estFantome) return <g />;

      // Choisir le style
      const estRacine = hierarchyPointNode.depth === 0;
      const estFeuille =
        !d.children ||
        d.children.length === 0 ||
        d.children.every((c: any) => !c || c.valeur === -1);

      let styleKey: string;
      if (surbrillance.get(val) === "recherche") styleKey = "recherche";
      else if (surbrillance.get(val) === "chemin") styleKey = "chemin";
      else if (surbrillance.get(val) === "surligne") styleKey = "surligne";
      else if (estRacine) styleKey = "racine";
      else if (estFeuille) styleKey = "feuille";
      else styleKey = "interne";

      const s = STYLE[styleKey];
      const R = 22;

      return (
        <g>
          {/* Cercle du nœud */}
          <circle
            r={R}
            fill={s.fill}
            stroke={s.stroke}
            strokeWidth={s.sw}
            style={{ transition: "fill 0.2s, stroke 0.2s" }}
          />
          {/* Label */}
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ccd6f6"
            fontSize="11px"
            color="#FFF"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="900"
            strokeWidth={0}
            style={{ pointerEvents: "none", userSelect: "none" }}
          >
            {val}
          </text>
        </g>
      );
    },
    [surbrillance],
  );

  const pathFuncPersonnalise = useCallback((linkDatum: any) => {
    const { source, target } = linkDatum;

    // Cacher les liens vers les nœuds fantômes en retournant un tracé vide
    if ((target.data as any).valeur === -1) return "";

    // 1. Créer le générateur de lien D3 pour l'orientation verticale
    const generateurCourbe = linkVertical()
      .x((d: any) => d.x)
      .y((d: any) => d.y);

    // 2. Générer la chaîne de caractères du tracé SVG (ex: "M10,10C20,10,20,50,30,50")
    const pathD = generateurCourbe({ source, target }) || ""; // Gérer les valeurs null

    // 3. Retourner la géométrie finale
    return pathD;
  }, []);

  // Arbre vide
  if (!data) {
    return (
      <div className="flex-1 flex flex-col items-center h-full justify-center gap-3">
        <svg
          viewBox="0 0 60 52"
          fill="none"
          stroke="#3d4a63"
          style={{ width: 52, height: 44 }}
        >
          <circle cx="30" cy="9" r="8" strokeWidth="1.4" />
          <circle cx="13" cy="39" r="6.5" strokeWidth="1.4" />
          <circle cx="47" cy="39" r="6.5" strokeWidth="1.4" />
          <line x1="30" y1="17" x2="13" y2="32.5" strokeWidth="1.2" />
          <line x1="30" y1="17" x2="47" y2="32.5" strokeWidth="1.2" />
        </svg>
        <p style={{ color: "#3d4a63", fontSize: 13 }}>Arbre vide</p>
        <p style={{ color: "#3d4a63", fontSize: 11 }}>
          Insérez des valeurs pour visualiser
        </p>
      </div>
    );
  }

  return (
    // react-d3-tree a besoin d'un conteneur avec une hauteur définie
    <div
      style={{
        width: "100%",
        height: "100%",
        position: "relative",
        zIndex: 10,
        backgroundImage:
          "radial-gradient(circle, #1B2132  1px, transparent 1px)",
        backgroundSize: "14px 14px",
        backgroundColor: "#111",
      }}
    >
      <Tree
        data={data as unknown as RawNodeDatum}
        // Orientation verticale (racine en haut)
        orientation="vertical"
        // Espacement entre nœuds
        separation={{ siblings: 1.2, nonSiblings: 1.5 }}
        // Centrer la racine en haut
        translate={{ x: window.innerWidth * 0.55, y: 60 }}
        // Zoom
        zoom={0.8}
        scaleExtent={{ min: 0.2, max: 3 }}
        // Désactiver le collapse au clic
        collapsible={false}
        // Rendu custom
        renderCustomNodeElement={renderNoeud}
        pathClassFunc={() => "rd3t-link"}
        // Masquer les labels par défaut (on les dessine nous-mêmes)
        hasInteractiveNodes={false}
        pathFunc={pathFuncPersonnalise}
      />
    </div>
  );
}
