/**
 * ─────────────────────────────────────────────
 *  LE CONTRAT DU PROJET
 *  Tous les modules s'appuient sur ces types.
 *  Toute modification = PR dédiée, validée par les deux ingénieurs.
 * ─────────────────────────────────────────────
 */

/** Sprint 10 (lot 1) : 5 salles, dont « Éducation & Société ». « numerique » s'affiche « IA & Numérique ». */
export type Salle = "numerique" | "sante" | "environnement" | "espace" | "education";

/** Formes 3D disponibles (Sprint 2). Ajouter une forme = un fichier dans features/scene/formes/. */
export type Forme =
  "tablette" | "arbre" | "helice" | "anneaux" | "capsule" | "miroir" | "goutte" | "onde" | "croix";

/** Une œuvre du musée. Source : src/data/oeuvres.json */
export type Oeuvre = {
  id: string;
  numero: number;
  annee: number;
  titre: string;
  salle: Salle;
  /** true = souvenir du futur (imaginé), false = fait réel vérifié */
  futur: boolean;
  court: string;
  histoire: string;
  qui: string;
  idee: string;
  changement: string;
  forme: Forme;
  /** Lien vers la source (obligatoire si futur === false) */
  source: string | null;
  /** Sprint 5 (I1) : chemin exact de l'image dans public/ (ex. "/oeuvres/crispr.avif"). Absente = forme 3D. */
  image?: string;
  /** Ce qu'on voit sur l'image, en français (sans « image de ») */
  imageAlt?: string;
  /** Auteur et licence de l'image, affichés « Image : … » */
  imageCredit?: string;
  /**
   * Sprint 9 : images supplémentaires (page de l'œuvre), facultatif ; absent = rien affiché.
   * Fichiers dans public/oeuvres/galerie/<id>-1.jpg, -2.jpg… ; alt obligatoire, en français.
   */
  galerie?: { src: string; alt: string; credit: string }[];
};

/** Une étape de la visite guidée de Mariem. Source : src/data/guide.json */
export type EtapeGuide = {
  id: string;
  /** Œuvre vers laquelle la caméra se déplace (null = vue d'ensemble) */
  oeuvreId: string | null;
  /** Année vers laquelle la caméra se déplace quand l'étape ne vise pas d'œuvre (facultatif) */
  annee?: number;
  texte: string;
};

export type Taille = "normal" | "grand" | "tres-grand";

/** Sprint 8 : un mot du livre d'or, avec la signature (prénom) donnée AU MOMENT de l'envoi ("" = un voyageur du temps) */
export type Reve = {
  texte: string;
  signature: string;
  /** Musée vivant (champs facultatifs : les anciens mots restent lisibles) */
  /** Identifiant du mot dans le livre partagé (P2P), une fois partagé */
  id?: string;
  billet?: string;
  /** Date de signature (ISO) */
  date?: string;
  guide?: string;
  missionAccomplie?: boolean;
  rang?: string;
};

/** Sprint 6 (C) : les guides du musée. « libre » = visite sans guide. */
export type IdGuide = "mariem" | "cheikh" | "nour" | "libre";

/** Un guide. Source : src/data/guides.json */
export type Guide = {
  id: IdGuide;
  nom: string;
  role: string;
  presentation: string;
  /** Réglages de la synthèse vocale (Web Speech API) */
  voix: { rate: number; pitch: number };
  /** Texte de chaque étape de la visite, par id d'étape (src/data/guide.json), dans le ton du guide */
  etapes: Record<string, string>;
  /** Messages de la galerie et du mur des rêves, dans le ton du guide */
  messages: { porte: string; souvenir: string; tousSauves: string; reves: string };
};
