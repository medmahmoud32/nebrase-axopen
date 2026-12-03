"use client";

import { create } from "zustand";
import { useMusee } from "@/store";
import type { Message, Presence, SessionVisite, Visiteur } from "./session";

/** Couleurs des visiteurs : classes des tokens (encre dessus ≥ 4,5:1). Un pair n'envoie qu'un index. */
export const COULEURS_VISITEURS = [
  "bg-salle-sante",
  "bg-salle-environnement",
  "bg-salle-espace",
  "bg-salle-numerique",
  "bg-salle-education",
  "bg-lumiere",
  "bg-dune",
  "bg-porte",
] as const;
export const classeCouleur = (i: number) =>
  COULEURS_VISITEURS[Math.abs(Math.trunc(i)) % COULEURS_VISITEURS.length] ?? COULEURS_VISITEURS[0];

const CLE_NOM = "khaima-visite-nom";
const CLE_COULEUR = "khaima-visite-couleur";

function nomParDefaut(): string {
  const enregistre = localStorage.getItem(CLE_NOM);
  if (enregistre) return enregistre;
  const signature = useMusee.getState().signature?.trim();
  return signature || `Voyageur ${Math.floor(10 + Math.random() * 90)}`;
}
function couleurParDefaut(): number {
  const enregistree = Number(localStorage.getItem(CLE_COULEUR));
  if (Number.isInteger(enregistree) && enregistree >= 0) return enregistree;
  const c = Math.floor(Math.random() * COULEURS_VISITEURS.length);
  localStorage.setItem(CLE_COULEUR, String(c));
  return c;
}

type Statut = "inactif" | "connexion" | "connecte";

type EtatVisite = {
  code: string | null;
  statut: Statut;
  visiteurs: Visiteur[];
  messages: Message[];
  /** Suivre le guide du groupe (ses déplacements s'appliquent chez moi) */
  suivre: boolean;
  /** Dernière annonce pour les lecteurs d'écran (région aria-live) */
  annonce: { texte: string; n: number };
  octets: { envoyes: number; recus: number };
  rejoindre: (code: string, position: Pick<Presence, "page" | "annee" | "oeuvre">) => Promise<void>;
  quitter: () => Promise<void>;
  envoyer: (texte: string) => void;
  renommer: (nom: string) => void;
  guider: (actif: boolean) => void;
  setSuivre: (actif: boolean) => void;
  annoncer: (texte: string) => void;
};

let session: SessionVisite | null = null;
/** La session courante (hors React : hooks de présence et de suivi) */
export const sessionActive = () => session;

export const useVisite = create<EtatVisite>()((set, get) => {
  const rafraichir = () => {
    if (!session) return;
    const visiteurs = session.visiteurs();
    const autres = visiteurs.filter((v) => !v.moi).length;
    const { stats } = session.transport;
    set({
      visiteurs,
      statut: autres > 0 ? "connecte" : "connexion",
      octets: { envoyes: stats.bytesSent, recus: stats.bytesReceived },
    });
  };

  return {
    code: null,
    statut: "inactif",
    visiteurs: [],
    messages: [],
    suivre: false,
    annonce: { texte: "", n: 0 },
    octets: { envoyes: 0, recus: 0 },

    async rejoindre(code, position) {
      if (get().code === code) return;
      await get().quitter();
      // Chargé à la demande : Yjs et Trystero ne pèsent rien tant qu'on ne visite pas à plusieurs
      const { SessionVisite } = await import("./session");
      session = new SessionVisite(code, {
        nom: nomParDefaut(),
        couleur: couleurParDefaut(),
        guide: 0,
        ...position,
      });
      const s = session;
      s.addEventListener("presence", rafraichir);
      s.addEventListener("discussion", () => set({ messages: s.lireMessages() }));
      s.addEventListener("arrivee", (e) =>
        get().annoncer(`${(e as CustomEvent<string>).detail} a rejoint la visite.`),
      );
      s.addEventListener("depart", (e) =>
        get().annoncer(`${(e as CustomEvent<string>).detail} a quitté la visite.`),
      );
      set({ code, statut: "connexion", suivre: false, messages: s.lireMessages() });
      rafraichir();
      const url = new URL(window.location.href);
      url.searchParams.set("visite", code);
      history.replaceState(history.state, "", url);
    },

    async quitter() {
      const s = session;
      session = null;
      if (!s) return;
      set({ code: null, statut: "inactif", visiteurs: [], messages: [], suivre: false });
      const url = new URL(window.location.href);
      url.searchParams.delete("visite");
      history.replaceState(history.state, "", url);
      await s.quitter();
    },

    envoyer: (texte) => session?.envoyer(texte),

    renommer(nom) {
      const propre = nom.replace(/\s+/g, " ").trim().slice(0, 30);
      if (!propre) return;
      localStorage.setItem(CLE_NOM, propre);
      session?.modifier({ nom: propre });
    },

    guider(actif) {
      session?.modifier({ guide: actif ? Date.now() : 0 });
      if (actif) set({ suivre: false });
      get().annoncer(
        actif
          ? "Vous guidez le groupe : ceux qui vous suivent voient ce que vous présentez."
          : "Vous ne guidez plus le groupe.",
      );
    },

    setSuivre(actif) {
      set({ suivre: actif });
      const guide = session?.guide();
      get().annoncer(actif && guide ? `Vous suivez ${guide.nom}.` : "Vous visitez librement.");
    },

    annoncer: (texte) => set((e) => ({ annonce: { texte, n: e.annonce.n + 1 } })),
  };
});

// Statistiques réseau mises à jour régulièrement (panneau « Réseau »)
if (typeof window !== "undefined") {
  window.setInterval(() => {
    if (!session) return;
    const { stats } = session.transport;
    const { octets } = useVisite.getState();
    if (octets.envoyes !== stats.bytesSent || octets.recus !== stats.bytesReceived) {
      useVisite.setState({ octets: { envoyes: stats.bytesSent, recus: stats.bytesReceived } });
    }
  }, 2000);
}
