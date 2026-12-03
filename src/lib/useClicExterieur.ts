import { useEffect, useRef, type RefObject } from "react";

/** Ce qui ne ferme jamais une fenêtre : une autre fenêtre (histoire, menu, panneau), ou son propre bouton d'ouverture */
const IGNORES = '[role="dialog"], [role="menu"], [role="listbox"], [data-bloque-defilement], [aria-controls]';

/**
 * Ferme une fenêtre non modale (cartel, panneau) au clic en dehors, comme sur le X.
 * Écoute « click » (pas pointerdown) : glisser dans la scène ne ferme rien. En phase de capture :
 * un clic sur une autre œuvre ferme d'abord, puis la scène ouvre la nouvelle.
 */
export function useClicExterieur<T extends HTMLElement>(
  ref: RefObject<T | null>,
  actif: boolean,
  onFermer: () => void,
) {
  const rappel = useRef(onFermer);
  useEffect(() => {
    rappel.current = onFermer;
  });

  useEffect(() => {
    if (!actif) return;
    const surClic = (e: MouseEvent) => {
      const cible = e.target;
      if (!(cible instanceof Element) || !cible.isConnected) return;
      const el = ref.current;
      if (!el || el.contains(cible)) return;
      const autre = cible.closest(IGNORES);
      if (autre && autre !== el) return;
      rappel.current();
    };
    document.addEventListener("click", surClic, true);
    return () => document.removeEventListener("click", surClic, true);
  }, [actif, ref]);
}
