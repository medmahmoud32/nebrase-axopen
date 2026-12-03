"use client";

import { useState } from "react";
import { Bouton } from "@/components/ui";
import { decrirePosition } from "../lib/synchro";
import { useVisite } from "../lib/useVisite";
import { CHAMP } from "./Accueil";
import { Discussion } from "./Discussion";
import { Pastille } from "./Pastille";

const octetsLisibles = (n: number) => (n < 1024 ? `${n} o` : `${(n / 1024).toFixed(1).replace(".", ",")} Ko`);

/** Pendant la visite : invitation, état de la connexion, rôle de guide, visiteurs, réseau, discussion */
export function Salon() {
  const code = useVisite((s) => s.code) ?? "";
  const statut = useVisite((s) => s.statut);
  const visiteurs = useVisite((s) => s.visiteurs);
  const suivre = useVisite((s) => s.suivre);
  const octets = useVisite((s) => s.octets);
  const { quitter, renommer, guider, setSuivre } = useVisite.getState();
  const moi = visiteurs.find((v) => v.moi);
  const [nom, setNom] = useState(moi?.nom ?? "");
  const [copie, setCopie] = useState("");
  const guide = visiteurs.reduce<(typeof visiteurs)[number] | null>(
    (g, v) => (v.guide > (g?.guide ?? 0) ? v : g),
    null,
  );
  const jeGuide = Boolean(guide?.moi);
  const autres = visiteurs.length - 1;

  const copier = async () => {
    const lien = new URL(window.location.href);
    lien.search = `?visite=${code}`;
    lien.hash = "";
    try {
      await navigator.clipboard.writeText(lien.toString());
      setCopie("Lien copié : envoyez-le à vos proches.");
    } catch {
      setCopie(`Copiez ce lien : ${lien.toString()}`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <p>
          Code de la visite :{" "}
          <span className="font-chiffre bg-sable-clair rounded-bouton px-2 font-bold tracking-wider">
            {code}
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          <Bouton onClick={() => void copier()}>Copier le lien d&apos;invitation</Bouton>
          <Bouton variante="secondaire" onClick={() => void quitter()}>
            Quitter
          </Bouton>
        </div>
        <p role="status" className="text-encre-douce text-sm empty:hidden">
          {copie}
        </p>
      </div>

      <p
        className={`bg-sable-clair/80 rounded-vitre border-l-4 p-3 text-sm ${statut === "connecte" ? "border-salle-environnement" : "border-porte"}`}
      >
        {autres > 0
          ? `Connecté en direct à ${autres} visiteur${autres > 1 ? "s" : ""}, sans serveur intermédiaire.`
          : "Vous êtes seul dans cette visite pour l'instant. Partagez le lien : la connexion se fera directement entre vos navigateurs."}
      </p>

      <section aria-labelledby="vg-guide" className="flex flex-col gap-2">
        <h3 id="vg-guide" className="font-titre text-lg font-semibold">
          Visite guidée
        </h3>
        <div className="flex flex-wrap gap-2">
          <Bouton variante="secondaire" aria-pressed={jeGuide} onClick={() => guider(!jeGuide)}>
            {jeGuide ? "Je guide le groupe" : "Guider le groupe"}
          </Bouton>
          {guide && !jeGuide ? (
            <Bouton variante="secondaire" aria-pressed={suivre} onClick={() => setSuivre(!suivre)}>
              {suivre ? `Je suis ${guide.nom}` : `Suivre ${guide.nom}`}
            </Bouton>
          ) : null}
        </div>
        <p className="text-encre-douce text-sm">
          {jeGuide
            ? "Ceux qui vous suivent voient l'œuvre que vous ouvrez et l'année où vous êtes."
            : guide
              ? `${guide.nom} guide le groupe. En le suivant, vous allez où il va.`
              : "Personne ne guide pour l'instant."}
        </p>
      </section>

      <section aria-labelledby="vg-visiteurs" className="flex flex-col gap-2">
        <h3 id="vg-visiteurs" className="font-titre text-lg font-semibold">
          Visiteurs ({visiteurs.length})
        </h3>
        <ul className="flex flex-col gap-2">
          {visiteurs.map((v) => (
            <li key={v.idClient} className="flex items-start gap-2">
              <Pastille nom={v.nom} couleur={v.couleur} />
              <span className="flex min-w-0 flex-col">
                <span>
                  <strong>{v.nom}</strong>
                  {v.moi ? <span className="text-encre-douce"> (vous)</span> : null}
                  {v === guide ? (
                    <span className="bg-salle-environnement rounded-bouton ml-1 px-1.5 text-xs font-bold">
                      Guide
                    </span>
                  ) : null}
                </span>
                <span className="text-encre-douce text-sm">{decrirePosition(v)}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <Discussion />

      <details className="bg-sable-clair/80 rounded-vitre p-3 text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium">
          Réseau : 0 octet par notre serveur
        </summary>
        <div className="flex flex-col gap-1">
          <p>
            <strong className="font-chiffre">0 octet</strong> passé par notre serveur (nous n&apos;en avons
            pas).
          </p>
          <p>
            En direct entre navigateurs :{" "}
            <span className="font-chiffre">{octetsLisibles(octets.envoyes)}</span> envoyés,{" "}
            <span className="font-chiffre">{octetsLisibles(octets.recus)}</span> reçus.
          </p>
          <p>Vos messages sont gardés dans ce navigateur (IndexedDB) et chez les autres visiteurs.</p>
        </div>
      </details>
      <details className="group">
        <summary className="text-encre-douce inline-flex min-h-11 cursor-pointer items-center text-sm underline underline-offset-4">
          Changer mon prénom
        </summary>
        <div className="flex flex-col gap-2 pt-2">
          <label htmlFor="vg-nom" className="font-medium">
            Votre prénom dans la visite
          </label>
          <input
            id="vg-nom"
            value={nom}
            maxLength={30}
            autoComplete="given-name"
            onChange={(e) => setNom(e.target.value)}
            onBlur={() => renommer(nom)}
            onKeyDown={(e) => e.key === "Enter" && renommer(nom)}
            className={CHAMP}
          />
        </div>
      </details>
    </div>
  );
}
