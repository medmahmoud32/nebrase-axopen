"use client";

import { m } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { Bouton } from "@/components/ui";
import textes from "@/data/livre-or.json";
import { decouperEncre, estDroiteAGauche } from "../lib/ecriture";
import { Plume } from "./Plume";

export const MAX_MOT = 120;
export const ID_MOT = "livre-mot";
export const ID_BOUTON_LIRE = "livre-bouton-lire";
const ID_AUTRE_MOT = "livre-autre-mot";
const ID_CONSIGNE = "livre-consigne";
const ID_COMPTEUR = "livre-compteur";
const ID_ERREUR = "livre-erreur";
const ID_PRENOM = "livre-prenom";
/** Le trait de chaque ligne est à 76 % de l'interligne (même valeur que --base-ligne dans le CSS) */
const BASE_LIGNE = 0.76;

/** Pose la pointe de la plume sur la fin du texte (écrit dans le DOM, sans re-rendu React) */
function poserPlume(fin: HTMLElement | null, plume: HTMLElement | null, miroir: HTMLElement | null) {
  if (!fin || !plume || !miroir) return;
  const interligne = parseFloat(getComputedStyle(miroir).lineHeight) || fin.offsetHeight;
  plume.style.transform = `translate(${fin.offsetLeft}px, ${fin.offsetTop + interligne * BASE_LIGNE}px)`;
}

type Props = {
  texte: string;
  prenom: string;
  erreur: string | null;
  /** Livre signé : bouton désactivé, champs en lecture seule, tampon posé (jusqu'à « Écrire un autre mot ») */
  signe: boolean;
  onTexte: (texte: string) => void;
  onPrenom: (prenom: string) => void;
  /** false si le mot est refusé (vide ou trop court) */
  onSigner: () => boolean;
  onAutreMot: () => void;
  onLire: () => void;
};

/**
 * Livre d'or : la page à écrire.
 * - Un vrai <textarea> transparent, posé sur un « miroir » (aria-hidden) qui dessine le texte à l'encre :
 *   même police, même taille, même interligne, même largeur → le curseur, la sélection et le
 *   soulignement du correcteur tombent exactement sur les lettres dessinées, et sur les lignes.
 * - Le miroir donne aussi la position de la fin du texte, où se pose la plume.
 * - Pendant une composition (clavier Android, saisie arabe), le champ affiche son propre texte
 *   (data-composition) : soulignement du clavier toujours visible et aligné.
 */
export function PageEcriture({
  texte,
  prenom,
  erreur,
  signe,
  onTexte,
  onPrenom,
  onSigner,
  onAutreMot,
  onLire,
}: Props) {
  const zone = useRef<HTMLDivElement>(null);
  const miroir = useRef<HTMLDivElement>(null);
  const fin = useRef<HTMLSpanElement>(null);
  const plume = useRef<HTMLDivElement>(null);
  const champ = useRef<HTMLTextAreaElement>(null);
  const minuterie = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const sens = estDroiteAGauche(texte) ? "rtl" : "ltr";
  const { seche, fraiche } = decouperEncre(texte);

  useLayoutEffect(() => {
    poserPlume(fin.current, plume.current, miroir.current);
  }, [texte]);

  // Re-mesure quand la page change de largeur (rotation, zoom) ou quand la police arrive
  useEffect(() => {
    const z = zone.current;
    if (!z) return;
    const poser = () => poserPlume(fin.current, plume.current, miroir.current);
    const observateur = new ResizeObserver(poser);
    observateur.observe(z);
    let actif = true;
    void document.fonts?.ready.then(() => {
      if (actif) poser();
    });
    return () => {
      actif = false;
      observateur.disconnect();
    };
  }, []);

  const ecrire = (valeur: string) => {
    // Pas de retour à la ligne (Entrée signe le livre) ; 120 caractères au plus
    onTexte(valeur.replace(/[\r\n]+/g, " ").slice(0, MAX_MOT));
    const p = plume.current;
    if (!p) return;
    p.dataset.ecrit = "oui";
    clearTimeout(minuterie.current);
    minuterie.current = setTimeout(() => {
      p.dataset.ecrit = "non";
    }, 450);
  };

  const surTouche = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      // Livre déjà signé : Entrée ne renvoie rien (pas de double envoi)
      if (!signe) e.currentTarget.form?.requestSubmit();
    }
  };

  const surFocus = () => {
    if (plume.current && !signe) plume.current.dataset.visible = "oui";
    // Clavier mobile : on garde la zone d'écriture (et le bouton) visibles une fois le clavier ouvert
    setTimeout(() => {
      zone.current?.scrollIntoView({ block: "center", behavior: "auto" });
    }, 300);
  };

  const soumettre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (signe) return;
    if (!onSigner()) {
      champ.current?.focus();
      return;
    }
    if (plume.current) plume.current.dataset.visible = "non";
    // Le bouton se désactive : le focus passe sur « Écrire un autre mot »
    requestAnimationFrame(() => document.getElementById(ID_AUTRE_MOT)?.focus());
  };

  const decrit = [ID_CONSIGNE, ID_COMPTEUR, erreur ? ID_ERREUR : null].filter(Boolean).join(" ");

  return (
    <form noValidate onSubmit={soumettre} className="flex flex-1 flex-col gap-[inherit]">
      <label htmlFor={ID_MOT} className="livre-titre-manuscrit">
        {textes.titreEcrire}
      </label>
      <p id={ID_CONSIGNE} className="sr-only">
        {textes.consigne}
      </p>

      <div ref={zone} className="livre-zone" data-composition="non">
        {/* Le miroir dessine le texte ; le champ est posé exactement dessus */}
        <div ref={miroir} className="livre-miroir" dir="auto" aria-hidden="true">
          {seche}
          {fraiche ? (
            <span key={texte.length} className="livre-encre-fraiche">
              {fraiche}
            </span>
          ) : null}
          <span ref={fin} className="livre-fin">
            {"​"}
          </span>
        </div>
        <textarea
          ref={champ}
          id={ID_MOT}
          name="mot"
          dir="auto"
          rows={3}
          maxLength={MAX_MOT}
          autoComplete="off"
          placeholder={textes.placeholder}
          value={texte}
          readOnly={signe}
          aria-invalid={erreur ? true : undefined}
          aria-describedby={decrit}
          onChange={(e) => ecrire(e.target.value)}
          onKeyDown={surTouche}
          onFocus={surFocus}
          onBlur={() => {
            if (plume.current) plume.current.dataset.visible = "non";
          }}
          onCompositionStart={() => {
            if (zone.current) zone.current.dataset.composition = "oui";
          }}
          onCompositionEnd={() => {
            if (zone.current) zone.current.dataset.composition = "non";
          }}
          className="livre-saisie"
        />
        <Plume ref={plume} sens={sens} />

        {/* Tampon : il se pose avec un petit rebond (simple fondu en mouvement réduit) */}
        {signe ? (
          <m.div
            aria-hidden="true"
            className="livre-tampon"
            initial={{ opacity: 0, scale: 1.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 420, damping: 14, mass: 0.8 }}
          >
            {textes.tampon}
          </m.div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 text-sm">
        <p id={ID_ERREUR} className="text-tampon font-medium">
          {erreur ? `Erreur : ${erreur}` : null}
        </p>
        <p id={ID_COMPTEUR} className="font-chiffre text-encre-douce ml-auto">
          {/* Même compte que la validation (espaces du bout ignorés) */}
          {Array.from(texte.trim()).length}/{MAX_MOT}
        </p>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-3">
        <label htmlFor={ID_PRENOM} className="livre-signature">
          {textes.signe}
        </label>
        <input
          id={ID_PRENOM}
          name="prenom"
          type="text"
          dir="auto"
          maxLength={40}
          autoComplete="given-name"
          placeholder={textes.placeholderPrenom}
          value={prenom}
          readOnly={signe}
          onChange={(e) => onPrenom(e.target.value)}
          className="livre-manuscrit border-encre-douce placeholder:text-encre-douce min-h-11 min-w-0 flex-1 border-b border-dotted bg-transparent px-1"
        />
      </div>

      <div className="mt-auto flex flex-col gap-2">
        <Bouton
          type="submit"
          taille="lg"
          className="w-full"
          disabled={signe}
          aria-disabled={signe || undefined}
        >
          {signe ? textes.boutonSigne : textes.boutonSigner}
        </Bouton>
        {signe ? (
          <button
            type="button"
            id={ID_AUTRE_MOT}
            onClick={onAutreMot}
            className="text-encre-douce mx-auto inline-flex min-h-11 items-center px-3 text-[15px] underline underline-offset-4"
          >
            {textes.ecrireAutre}
          </button>
        ) : null}
        <Bouton
          id={ID_BOUTON_LIRE}
          variante="secondaire"
          className="livre-une-page-seulement w-full"
          onClick={onLire}
        >
          {textes.boutonLire} ›
        </Bouton>
      </div>
    </form>
  );
}
