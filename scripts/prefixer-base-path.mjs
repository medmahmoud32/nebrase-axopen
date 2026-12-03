/**
 * GitHub Pages (défi « Débranchez le serveur ! ») : après `next build`, préfixe par le basePath
 * les chemins EN DUR vers public/ (« /oeuvres/… », « /guides/… », « /logo-khaima.svg »…).
 * Next préfixe déjà ses propres fichiers (_next) et les <Link> ; pas les chaînes écrites à la main.
 *
 * La liste des dossiers/fichiers à préfixer est lue dans public/ : un nouvel asset ajouté par
 * l'équipe est pris en compte sans toucher ce script, ni le code des features (moins de conflits).
 *
 * Usage : PAGES_BASE_PATH=/nebrase-axopen node scripts/prefixer-base-path.mjs
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const base = process.env.PAGES_BASE_PATH;
if (!base) {
  console.log("PAGES_BASE_PATH absent : rien à faire.");
  process.exit(0);
}

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const entrees = readdirSync("public").map(echapper);
// Un chemin public commence après un guillemet, une parenthèse (CSS url()), une virgule ou un espace (srcset)
// et se termine par « / » (dossier) ou par un délimiteur (fichier).
const motif = new RegExp(`(["'\`(,\\s])/(${entrees.join("|")})(?=[/"'\`)?#,\\s])`, "g");

let fichiers = 0;
let remplacements = 0;
function parcourir(dossier) {
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (statSync(chemin).isDirectory()) parcourir(chemin);
    else if (/\.(html|js|css|txt|json|webmanifest)$/.test(nom)) {
      const avant = readFileSync(chemin, "utf8");
      let n = 0;
      const apres = avant.replace(motif, (_, debut, entree) => {
        n++;
        return `${debut}${base}/${entree}`;
      });
      if (n) {
        writeFileSync(chemin, apres);
        fichiers++;
        remplacements += n;
      }
    }
  }
}
parcourir("out");
console.log(
  `basePath ${base} : ${remplacements} chemins préfixés dans ${fichiers} fichiers (${entrees.length} entrées de public/).`,
);

/*
 * Préchargement des pages (RSC) : le client demande « musee/__next.musee.__PAGE__.txt » alors que
 * l'export écrit « musee/__next.musee/__PAGE__.txt » (Vercel fait la correspondance, pas GitHub Pages).
 * On ajoute une copie à plat, sous le nom pointé. Sans cela : 404 dans la console à chaque préchargement.
 */
let copies = 0;
function aplatir(dossier) {
  for (const nom of readdirSync(dossier)) {
    const chemin = join(dossier, nom);
    if (!statSync(chemin).isDirectory()) continue;
    if (nom.startsWith("__next.")) {
      const copier = (sousDossier, prefixe) => {
        for (const f of readdirSync(sousDossier)) {
          const c = join(sousDossier, f);
          if (statSync(c).isDirectory()) copier(c, `${prefixe}.${f}`);
          else {
            writeFileSync(join(dossier, `${prefixe}.${f}`), readFileSync(c));
            copies++;
          }
        }
      };
      copier(chemin, nom);
    } else aplatir(chemin);
  }
}
aplatir("out");
console.log(`${copies} fichiers de préchargement copiés à plat.`);
