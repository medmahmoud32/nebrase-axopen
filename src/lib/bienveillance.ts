/**
 * Filtre simple de mots grossiers (français), côté client, avant d'envoyer un mot au livre d'or.
 * Volontairement court. Sans serveur (défi P2P), il n'y a pas de conservateur : chaque navigateur applique
 * aussi ce filtre aux mots REÇUS des autres visiteurs avant de les afficher (src/p2p/livre.ts).
 * Comparaison sans accents ni majuscules, sur des mots entiers (pas de faux positifs dans « Sahel »…).
 */
const MOTS = [
  "con",
  "conne",
  "connard",
  "connasse",
  "merde",
  "putain",
  "pute",
  "salope",
  "salaud",
  "encule",
  "enculer",
  "batard",
  "bordel",
  "nique",
  "niquer",
  "foutre",
  "chier",
  "abruti",
  "debile",
  "pd",
];

const DIACRITIQUES = new RegExp("[\\u0300-\\u036f]", "g");

const sansAccents = (texte: string) => {
  const decompose = texte.normalize("NFD");
  return decompose.replace(DIACRITIQUES, "").toLowerCase();
};

/** true si le texte contient un mot grossier de la liste */
export function contientGrossierete(texte: string): boolean {
  const mots = sansAccents(texte).split(/[^a-z0-9]+/);
  return mots.some((mot) => MOTS.includes(mot));
}

export const MESSAGE_BIENVEILLANCE = "Merci de rester bienveillant : ce livre est lu par tous les visiteurs.";
