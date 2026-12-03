export const ANNEE_DEBUT = 2006;
export const ANNEE_PORTE = 2026;
export const ANNEE_FIN = 2046;

/** Routes du site. Utiliser ces constantes plutôt que des chaînes en dur. */
export const ROUTES = {
  accueil: "/",
  musee: "/musee/",
  visiteGuidee: "/musee/?guide=1",
  reves: "/reves/",
  simple: "/simple/",
  /** Sprint 6 (C1) : « Choisissez votre guide » */
  choixGuide: "/guide/",
  /** W6 (finalisation) : une page par œuvre, pré-générée (export statique) */
  oeuvre: (id: string) => `/oeuvre/${id}/`,
} as const;
