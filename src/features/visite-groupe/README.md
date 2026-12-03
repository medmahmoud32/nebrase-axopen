# Visite à plusieurs (défi AXOPEN « Débranchez le serveur ! »)

Visiter Khaïma à plusieurs, chacun sur son écran, **sans serveur** : présence, discussion et visite guidée en pair à pair.

- **API publique** : `VisiteGroupe` (`index.ts`), posé par la page à côté de la galerie (`/musee`) ou du mode simple (`/simple`).
- **Aucune modification des autres features** : elle lit la position (année, cartel ouvert) et pilote le musée (caméra, cartel) uniquement par le store
  (`useMusee`). En mode simple, elle repère la carte lue dans le DOM (`id="carte-<id>"`).
- **Lien d'invitation** : `?visite=<code>` sur la page courante (gardé en `sessionStorage` si la garde de `/musee` redirige vers `/guide`).
- **Réseau** : `lib/session.ts` (document Yjs + awareness, IndexedDB) au-dessus de `src/p2p/` (Trystero). Chargé à la demande.
- **Sécurité** : tout ce qui vient d'un pair est validé (`presenceValide`, `messageValide`) et affiché par React (échappé). Les couleurs des visiteurs sont un index vers les tokens, jamais une couleur libre.
- **Accessibilité** : vrais boutons (`aria-pressed`, `aria-expanded`), région `aria-live` pour les arrivées, départs et ce que présente le guide,
  journal de discussion `role="log"`, Échap ferme le panneau et rend le focus au bouton.
