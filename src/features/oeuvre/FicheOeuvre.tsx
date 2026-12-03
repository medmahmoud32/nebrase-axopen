import Link from "next/link";
import { BarreLecture, BoutonEcouter, ImageOeuvre } from "@/components/ui";
import { ROUTES } from "@/lib/constantes";
import { creditImage, numero, OEUVRES_PAR_NUMERO, SALLES, texteAudio } from "@/lib/oeuvres";
import type { Oeuvre } from "@/lib/types";
import { Apparition } from "./components/Apparition";
import { GalerieImages, type ImageGalerie } from "./components/GalerieImages";
import { LienMusee3D } from "./components/LienMusee3D";

const domaine = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/**
 * W6 (finalisation) : la page d'une œuvre (/oeuvre/<id>/), sans 3D, pré-générée.
 * Sprint 9 : hero (année géante en fond), 2 colonnes dès 1024 px (image collante à gauche, texte à
 * droite), galerie facultative, sections qui apparaissent au défilement, cartes précédente / suivante
 * dans l'ordre des numéros, « Voir dans le musée 3D » à l'année de l'œuvre.
 * Un seul bouton principal : « Écouter ». Aucun parent de la colonne collante n'a overflow: hidden.
 */
export function FicheOeuvre({ oeuvre }: { oeuvre: Oeuvre }) {
  const i = OEUVRES_PAR_NUMERO.indexOf(oeuvre);
  const precedente = i > 0 ? OEUVRES_PAR_NUMERO[i - 1] : undefined;
  const suivante = OEUVRES_PAR_NUMERO[i + 1];

  // Image principale d'abord, puis la galerie facultative
  const images: ImageGalerie[] = (oeuvre.galerie ?? []).map((g) => ({
    src: g.src,
    alt: g.alt,
    credit: creditImage(g.credit, oeuvre.id),
  }));
  if (oeuvre.image) {
    const credit = creditImage(oeuvre.imageCredit, oeuvre.id);
    images.unshift({ src: oeuvre.image, alt: oeuvre.imageAlt ?? "", credit });
  }

  const sections = [
    { titre: "Qui ?", texte: oeuvre.qui },
    { titre: "L'idée", texte: oeuvre.idee },
    { titre: "Ce que ça a changé", texte: oeuvre.changement },
  ];

  return (
    <div className="page-claire bg-papier text-encre min-h-svh">
      <BarreLecture />
      <div className="court:gap-4 court:py-5 mx-auto flex max-w-[1200px] flex-col gap-8 px-4 py-8 sm:px-8 sm:py-12">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href={ROUTES.accueil}
            className="font-titre inline-flex min-h-11 items-center text-2xl font-semibold no-underline"
          >
            Khaïma 2046
          </Link>
          <nav aria-label="Autres pages" className="flex flex-wrap gap-x-6">
            <Link
              href={ROUTES.simple}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Toutes les œuvres (mode simple)
            </Link>
            <Link
              href={ROUTES.musee}
              className="inline-flex min-h-11 items-center underline underline-offset-4"
            >
              Le musée en 3D
            </Link>
          </nav>
        </header>

        <main id="contenu" className="flex flex-col gap-10 lg:gap-6">
          {/* Hero : l'année géante est un décor (aria-hidden) ; overflow hidden ICI seulement */}
          <div className="court:py-0 relative overflow-hidden py-4 sm:py-8 lg:py-2">
            <p
              aria-hidden="true"
              className="font-chiffre text-dune court:text-[7rem] pointer-events-none absolute -top-2 right-0 text-[clamp(5rem,22vw,15rem)] leading-none font-bold lg:text-[9rem]"
            >
              {oeuvre.annee}
            </p>
            <div className="court:gap-2 relative flex flex-col gap-4">
              <p className="font-chiffre text-encre-douce flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-bold">
                <span>{numero(oeuvre.numero)}</span>
                <span>{oeuvre.annee}</span>
                <span>Salle {SALLES[oeuvre.salle].nom}</span>
                {/* Contraste : sable-clair sur nuit 15:1, encre sur dune 9:1 */}
                <span
                  className={`font-texte rounded-full px-3 py-1 text-[13px] ${oeuvre.futur ? "bg-nuit text-sable-clair" : "bg-dune text-encre"}`}
                >
                  {oeuvre.futur ? "Futur · imaginé" : "Passé · réel"}
                </span>
              </p>
              <h1 className="font-titre court:text-4xl max-w-[20ch] text-4xl leading-tight font-semibold sm:text-6xl lg:text-5xl">
                {oeuvre.titre}
              </h1>
              <p className="court:text-lg max-w-[60ch] text-lg font-medium sm:text-xl">
                {oeuvre.futur ? "Souvenir du futur : imaginé." : "Fait réel, vérifié."} {oeuvre.court}
              </p>
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-start lg:gap-10">
            {/* Colonne image : collante au défilement sur grand écran */}
            {images.length > 0 ? (
              <div className="court:lg:top-4 lg:sticky lg:top-8">
                <GalerieImages images={images} titre={oeuvre.titre} />
              </div>
            ) : null}

            <div className={`flex flex-col gap-8 lg:gap-4 ${images.length > 0 ? "" : "lg:col-span-2"}`}>
              <div>
                <BoutonEcouter
                  cle={`fiche-${oeuvre.id}`}
                  texte={texteAudio(oeuvre)}
                  nom={oeuvre.titre}
                  variante="principal"
                />
              </div>

              <Apparition className="flex flex-col gap-2">
                <h2 className="font-titre text-2xl font-semibold">Histoire</h2>
                <p className="court:text-base max-w-[62ch] text-lg leading-relaxed">{oeuvre.histoire}</p>
              </Apparition>

              {sections.map((s) => (
                <Apparition
                  key={s.titre}
                  className="border-ligne flex flex-col gap-2 border-t pt-6 lg:gap-1 lg:pt-3"
                >
                  <h2 className="text-encre-douce text-sm font-bold tracking-[0.08em] uppercase">
                    {s.titre}
                  </h2>
                  <p className="court:text-base court:leading-normal max-w-[62ch] text-base leading-relaxed sm:text-lg">
                    {s.texte}
                  </p>
                </Apparition>
              ))}

              {!oeuvre.futur && oeuvre.source ? (
                <Apparition className="border-ligne flex flex-col gap-2 border-t pt-6 lg:gap-1 lg:pt-3">
                  <h2 className="text-encre-douce text-sm font-bold tracking-[0.08em] uppercase">Source</h2>
                  <p>
                    <a
                      href={oeuvre.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center underline underline-offset-4"
                    >
                      {domaine(oeuvre.source)}
                      <span className="sr-only"> (s&apos;ouvre dans un nouvel onglet)</span>
                    </a>
                  </p>
                </Apparition>
              ) : null}
            </div>
          </div>

          <nav
            aria-label="Œuvre précédente ou suivante"
            className="border-ligne flex flex-col gap-4 border-t pt-8"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {precedente ? <CarteVoisine oeuvre={precedente} sens="precedente" /> : <span />}
              {suivante ? <CarteVoisine oeuvre={suivante} sens="suivante" /> : null}
            </div>
            <div>
              <LienMusee3D annee={oeuvre.annee} titre={oeuvre.titre} />
            </div>
          </nav>
        </main>
      </div>
    </div>
  );
}

/** Carte-lien vers l'œuvre précédente ou suivante (lien secondaire, avec image) */
function CarteVoisine({ oeuvre, sens }: { oeuvre: Oeuvre; sens: "precedente" | "suivante" }) {
  const suivante = sens === "suivante";
  return (
    <Link
      href={ROUTES.oeuvre(oeuvre.id)}
      className={`border-ligne rounded-vitre shadow-vitre-sm hover:shadow-vitre-md flex min-h-11 items-center gap-4 border bg-white p-3 no-underline transition-[box-shadow,translate] duration-200 motion-safe:hover:-translate-y-0.5 ${suivante ? "sm:col-start-2 sm:flex-row-reverse sm:text-right" : ""}`}
    >
      {oeuvre.image ? <ImageOeuvre src={oeuvre.image} alt="" taille={64} className="w-16" /> : null}
      <span className="flex min-w-0 flex-col">
        <span className="text-encre-douce text-sm font-medium">
          {suivante ? "Œuvre suivante ›" : "‹ Œuvre précédente"}
        </span>
        <span className="font-chiffre text-sm font-bold">{oeuvre.annee}</span>
        <span className="font-titre text-lg leading-snug font-semibold">{oeuvre.titre}</span>
      </span>
    </Link>
  );
}
