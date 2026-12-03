"use client";

import { useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui";
import { normaliserCode, nouveauCode } from "../lib/session";
import { useVisite } from "../lib/useVisite";
import { positionActuelle, type Contexte } from "../lib/synchro";

const CHAMP =
  "border-encre/35 bg-sable-clair text-encre rounded-bouton min-h-11 w-full border px-3 placeholder:text-encre-douce";

/** Avant de rejoindre : créer une visite ou entrer un code (ou coller un lien d'invitation) */
export function Accueil({ contexte }: { contexte: Contexte }) {
  const rejoindre = useVisite((s) => s.rejoindre);
  const annoncer = useVisite((s) => s.annoncer);
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState("");

  const creer = () => {
    void rejoindre(nouveauCode(), positionActuelle(contexte)).then(() =>
      annoncer("Visite créée. Copiez le lien d'invitation pour faire venir vos proches."),
    );
  };

  const entrer = (e: FormEvent) => {
    e.preventDefault();
    let brut = code;
    try {
      if (code.includes("visite="))
        brut = new URL(code, window.location.href).searchParams.get("visite") ?? "";
    } catch {
      /* pas un lien : on garde le texte tel quel */
    }
    const valide = normaliserCode(brut);
    if (!valide) {
      setErreur("Code invalide : de 4 à 16 lettres ou chiffres.");
      return;
    }
    setErreur("");
    void rejoindre(valide, positionActuelle(contexte)).then(() =>
      annoncer(`Vous avez rejoint la visite ${valide}.`),
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-encre-moyenne">
        Visitez Khaïma avec vos proches, chacun sur son écran. Vous voyez qui regarde quelle œuvre, vous
        discutez, et l&apos;un de vous peut guider les autres. Tout passe{" "}
        <strong>directement de navigateur à navigateur</strong> : aucun serveur ne voit vos échanges.
      </p>
      <Bouton onClick={creer}>Créer une visite</Bouton>
      <form onSubmit={entrer} className="flex flex-col gap-2" noValidate>
        <label htmlFor="vg-code" className="font-medium">
          Ou rejoindre avec un code
        </label>
        <div className="flex gap-2">
          <input
            id="vg-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={CHAMP}
            autoComplete="off"
            spellCheck={false}
            placeholder="ex. k7m2qx"
            aria-invalid={erreur ? true : undefined}
            aria-describedby={erreur ? "vg-code-erreur" : undefined}
          />
          <Bouton type="submit" variante="secondaire">
            Rejoindre
          </Bouton>
        </div>
        {erreur ? (
          <p id="vg-code-erreur" role="alert" className="text-tampon text-sm font-medium">
            {erreur}
          </p>
        ) : null}
      </form>
    </div>
  );
}

export { CHAMP };
