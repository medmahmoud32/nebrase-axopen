"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Bouton } from "@/components/ui";
import { TEXTE_MAX } from "../lib/session";
import { useVisite } from "../lib/useVisite";
import { CHAMP } from "./Accueil";
import { Pastille } from "./Pastille";

const heure = (t: number) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

/** Discussion du groupe : Y.Array synchronisé en P2P, copie locale dans IndexedDB */
export function Discussion() {
  const messages = useVisite((s) => s.messages);
  const envoyer = useVisite((s) => s.envoyer);
  const [texte, setTexte] = useState("");
  const journal = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const el = journal.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const soumettre = (e: FormEvent) => {
    e.preventDefault();
    envoyer(texte);
    setTexte("");
  };

  return (
    <section aria-labelledby="vg-discussion" className="flex flex-col gap-2">
      <h3 id="vg-discussion" className="font-titre text-lg font-semibold">
        Discussion
      </h3>
      <ol
        ref={journal}
        role="log"
        aria-label="Messages de la visite"
        // Lecture seule : ni curseur de saisie ni cadre de champ au clic (on n'y écrit pas). Le navigateur
        // rend lui-même la zone défilante accessible au clavier.
        className="bg-sable-clair/80 border-ligne rounded-vitre flex max-h-56 min-h-24 cursor-default flex-col gap-3 overflow-y-auto border p-2 caret-transparent"
      >
        {messages.length === 0 ? (
          <li className="text-encre-douce text-sm">Aucun message pour l&apos;instant. Dites bonjour !</li>
        ) : (
          messages.map((m) => (
            <li key={m.id} className="flex gap-2">
              <Pastille nom={m.auteur} couleur={m.couleur} petite />
              <div className="min-w-0">
                <p className="text-encre-douce text-xs">
                  <strong className="text-encre">{m.auteur}</strong> ·{" "}
                  <time dateTime={new Date(m.date).toISOString()}>{heure(m.date)}</time>
                </p>
                <p className="break-words">{m.texte}</p>
              </div>
            </li>
          ))
        )}
      </ol>
      <form onSubmit={soumettre} className="flex gap-2">
        <label htmlFor="vg-message" className="sr-only">
          Votre message
        </label>
        <input
          id="vg-message"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          maxLength={TEXTE_MAX}
          autoComplete="off"
          placeholder="Écrire un message…"
          className={CHAMP}
        />
        <Bouton type="submit" variante="secondaire">
          Envoyer
        </Bouton>
      </form>
    </section>
  );
}
