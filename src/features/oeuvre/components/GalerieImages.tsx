"use client";

import { AnimatePresence, m } from "motion/react";
import { useState, type KeyboardEvent } from "react";
import { ImageOeuvre } from "@/components/ui";

export type ImageGalerie = { src: string; alt: string; credit: string | null };

/**
 * Sprint 9 : image principale de l'œuvre + miniatures (champ `galerie` facultatif d'oeuvres.json).
 * Une miniature remplace l'image principale (fondu, simple fondu aussi en mouvement réduit) ;
 * ← → déplacent le choix quand le focus est sur les miniatures. Alt obligatoire, crédit sous l'image.
 */
export function GalerieImages({ images, titre }: { images: ImageGalerie[]; titre: string }) {
  const [choisie, setChoisie] = useState(0);
  const image = images[Math.min(choisie, images.length - 1)];
  if (!image) return null;

  const surTouche = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const suivante = (choisie + (e.key === "ArrowRight" ? 1 : -1) + images.length) % images.length;
    setChoisie(suivante);
    e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[suivante]?.focus();
  };

  return (
    <figure className="m-0 flex flex-col gap-3">
      <div className="rounded-vitre shadow-vitre-md overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={image.src}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <ImageOeuvre
              src={image.src}
              alt={image.alt}
              taille={640}
              differe={false}
              priorite
              sizes="(min-width: 1024px) 45vw, 92vw"
              className="w-full lg:aspect-[16/10]"
            />
          </m.div>
        </AnimatePresence>
      </div>
      {image.credit ? (
        <figcaption className="text-encre-douce text-[13px]">Image : {image.credit}</figcaption>
      ) : null}

      {images.length > 1 ? (
        <div
          role="group"
          aria-label={`Images de l'œuvre ${titre} (flèches gauche et droite pour changer)`}
          onKeyDown={surTouche}
          className="flex flex-wrap gap-2"
        >
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              aria-pressed={i === choisie}
              aria-label={`Image ${i + 1} sur ${images.length} : ${img.alt}`}
              tabIndex={i === choisie ? 0 : -1}
              onClick={() => setChoisie(i)}
              className="rounded-vitre aria-pressed:outline-porte size-16 overflow-hidden opacity-80 transition-opacity hover:opacity-100 aria-pressed:opacity-100 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-solid sm:size-20"
            >
              <ImageOeuvre src={img.src} alt="" taille={80} className="w-full" />
            </button>
          ))}
        </div>
      ) : null}
    </figure>
  );
}
