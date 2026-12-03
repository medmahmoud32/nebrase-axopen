"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bouton, IconeFermer, PortraitGuide } from "@/components/ui";
import { Billet } from "@/components/ui/Billet";
import { ROUTES } from "@/lib/constantes";
import { PRENOM_MAX, prenomAffiche } from "@/lib/visiteur";
import { useMusee } from "@/store";
import "../guichet.css";

const ID_PRENOM = "guichet-prenom";
const ID_ENTRER = "guichet-entrer";
/** Le temps de voir la souche tomber avant de partir vers /guide */
const DUREE_DECHIRURE_MS = 650;

/** Lanterne suspendue (décor) */
function Lanterne() {
  return (
    <div aria-hidden="true" className="court:hidden relative mx-auto -mt-1 grid h-20 w-16 place-items-center">
      <div className="guichet-halo absolute inset-0 rounded-full" />
      <svg viewBox="0 0 40 60" width="40" height="60" className="relative">
        <path d="M20 0 V10" className="stroke-encre" strokeWidth="2" />
        <path d="M12 12 H28 L32 22 V44 L28 52 H12 L8 44 V22 Z" className="fill-cuir" />
        <path d="M13 22 H27 V44 H13 Z" className="fill-lumiere" />
        <path d="M20 22 V44 M13 33 H27" className="stroke-cuir" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

/**
 * Sprint 11 : le guichet de la khaïma (billet d'entrée), chargé à la demande depuis l'Accueil.
 * Fenêtre Radix : focus piégé, Échap ferme. Focus d'emblée dans le champ prénom ; Entrée =
 * « Prendre mon billet ». « Entrer sans billet » bien visible. Puis le billet s'imprime ;
 * « Entrer » déchire la souche et mène au choix du guide. Un seul bouton principal à la fois.
 */
export function Guichet({ onFermer }: { onFermer: () => void }) {
  const router = useRouter();
  const reduit = useReducedMotion() ?? false;
  const champ = useRef<HTMLInputElement>(null);
  const [prenom, setPrenom] = useState("");
  const [etape, setEtape] = useState<"formulaire" | "billet">("formulaire");
  const [retourne, setRetourne] = useState(false);
  const [dechire, setDechire] = useState(false);
  const billet = useMusee((s) => s.billet);
  const depart = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(depart.current), []);

  const prendre = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    useMusee.getState().prendreBillet(prenom);
    setEtape("billet");
    // Le formulaire disparaît : le focus passe sur « Entrer »
    requestAnimationFrame(() => document.getElementById(ID_ENTRER)?.focus());
  };

  const sansBillet = () => {
    useMusee.getState().entrerSansBillet();
    router.push(ROUTES.choixGuide);
  };

  const entrer = () => {
    if (reduit) {
      router.push(ROUTES.choixGuide);
      return;
    }
    setRetourne(false);
    setDechire(true);
    depart.current = setTimeout(() => router.push(ROUTES.choixGuide), DUREE_DECHIRURE_MS);
  };

  const nom = prenomAffiche(billet);

  return (
    <RadixDialog.Root open onOpenChange={(o) => !o && onFermer()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="bg-nuit/70 fixed inset-0 z-40 backdrop-blur-sm" />
        <RadixDialog.Content
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            champ.current?.focus();
          }}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-3 sm:items-center sm:p-6"
        >
          <div className="guichet-scene bg-sable text-encre rounded-vitre shadow-vitre-lg relative w-full max-w-[40rem] overflow-hidden pb-4">
            <div className="guichet-toile" aria-hidden="true" />
            <Lanterne />
            <RadixDialog.Close
              aria-label="Fermer le guichet"
              className="rounded-bouton border-encre/35 bg-sable-clair absolute top-3 right-3 flex size-11 items-center justify-center border"
            >
              <IconeFermer />
            </RadixDialog.Close>

            <div className="court:gap-3 flex flex-col gap-4 px-4 sm:px-8">
              <RadixDialog.Title className="sr-only">Le guichet de la Khaïma 2046</RadixDialog.Title>
              <div className="flex items-start gap-3">
                <PortraitGuide guide="mariem" className="court:size-11 size-14 flex-none" />
                <RadixDialog.Description className="bg-sable-clair border-ligne rounded-vitre court:py-2 m-0 flex-1 border p-3 text-base leading-relaxed">
                  <span className="font-bold">Mariem : </span>
                  {etape === "formulaire" ? (
                    "Bienvenue dans la Khaïma 2046 ! Quel est votre prénom ?"
                  ) : (
                    <>
                      Voici votre billet, <bdi>{nom}</bdi> ! Bonne visite dans le temps.
                    </>
                  )}
                </RadixDialog.Description>
              </div>

              {etape === "formulaire" ? (
                <form onSubmit={prendre} className="flex flex-col gap-3">
                  <label htmlFor={ID_PRENOM} className="font-medium">
                    Votre prénom (facultatif)
                  </label>
                  <input
                    ref={champ}
                    id={ID_PRENOM}
                    name="prenom"
                    type="text"
                    dir="auto"
                    maxLength={PRENOM_MAX}
                    autoComplete="given-name"
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                    className="rounded-bouton border-encre/40 bg-sable-clair h-12 border px-4 text-base"
                  />
                  <Bouton type="submit" taille="lg">
                    Prendre mon billet
                  </Bouton>
                  <button
                    type="button"
                    onClick={sansBillet}
                    className="mx-auto inline-flex min-h-11 items-center px-3 text-base font-medium underline underline-offset-4"
                  >
                    Entrer sans billet
                  </button>
                </form>
              ) : null}
            </div>

            {/* Comptoir et fente de l'imprimante à billets */}
            <div className="guichet-comptoir court:mt-2 mt-4" aria-hidden="true">
              <div className="guichet-dessus" />
              <div className="guichet-facade flex items-start pt-3">
                <div className="guichet-fente w-full" />
              </div>
            </div>

            {etape === "billet" && billet ? (
              <div className="court:gap-2 flex flex-col items-center gap-4">
                <div className="guichet-sortie flex w-full justify-center">
                  <Billet
                    numero={billet.numero}
                    prenom={nom}
                    impression
                    retourne={retourne}
                    dechire={dechire}
                    onClic={() => setRetourne(!retourne)}
                  />
                </div>
                <div className="flex w-full flex-col gap-2 px-4 sm:flex-row-reverse sm:px-8">
                  <Bouton
                    id={ID_ENTRER}
                    taille="lg"
                    className="sm:flex-1"
                    onClick={entrer}
                    disabled={dechire}
                  >
                    Entrer
                  </Bouton>
                  <Bouton
                    variante="secondaire"
                    taille="lg"
                    className="sm:flex-1"
                    onClick={() => setRetourne(!retourne)}
                  >
                    {retourne ? "Revoir le recto" : "Retourner le billet"}
                  </Bouton>
                </div>
              </div>
            ) : null}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
