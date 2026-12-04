# CLAUDE.md — règles du projet Khaïma 2046 (le musée du futur)

Ce fichier est lu au début de chaque session Claude Code (cloud ou VS Code).
Il s'applique aussi aux humains. Lire aussi `AGENTS.md` (spécificités de Next.js 16).

## Le projet

Site de La Nuit de l'Info 2026 : **Khaïma 2046, le musée du futur** (anciennement « Musée 2046 »), un musée virtuel « ouvert à toutes et tous » des réussites humaines de 2006 à 2046.
Le passé est réel et sourcé. Le futur est imaginé : ce sont les « souvenirs » de Mariem, venue de 2046, qui s'effacent.

- Maquettes : `docs/design/README.md` (parcours, écrans desktop + mobile)
- User stories et sprints : `docs/user-stories.md`
- Critères de validation : `docs/VALIDATION-SPRINT-1.md` (et suivants)

## Stack (ne pas en ajouter sans accord de l'équipe)

Next.js 16 (App Router, TypeScript, `output: "export"` : site 100 % statique, AUCUN serveur, AUCUNE authentification) ·
Tailwind CSS v4 · Zustand · Radix UI Dialog · React Three Fiber + drei (Sprint 2) ·
`@lottiefiles/dotlottie-react` (uniquement via `components/ui/Animation.tsx`, fichiers déclarés dans `src/data/animations.json`) ·
Web Speech API · Web Audio API (`lib/audio/ambiance.ts`, son coupé par défaut) · polices Fontsource.
`motion` (Framer Motion, Sprint 6) UNIQUEMENT via `components/ui/Mouvement.tsx` (LazyMotion + `m.*`,
`MotionConfig reducedMotion="user"`), importé directement (pas via l'index de `components/ui`), jamais sur `/simple` ·
`canvas-confetti` UNIQUEMENT via `lib/eclats.ts` (import dynamique au moment de l'éclat).
Le reste des animations : CSS (`motion-safe:`) et `useFrame`. Les boutons (`ui/Bouton.tsx`) sont en CSS pur.

Avant d'utiliser une API Next.js, vérifier la doc locale : `node_modules/next/dist/docs/`.

## Architecture

```
src/app/            pages UNIQUEMENT (fichiers courts qui importent une feature)
src/features/<nom>/ une feature = un dossier : index.ts (API publique), Composant.tsx, components/, README.md
src/components/ui/  primitives partagées : Bouton, LienBouton, Vitre, Dialog, icônes
src/components/decor/ décor statique (DesertBackdrop, EcranAVenir)
src/data/           contenu JSON (oeuvres.json, guide.json) — jamais de texte de contenu dans le code
src/lib/            types.ts (LE CONTRAT), oeuvres.ts, constantes.ts, audio/
src/store/          Zustand en slices : sliceTemps, sliceSouvenirs (A) · sliceGuide, slicePreferences (B)
src/styles/tokens.css  SOURCE UNIQUE des couleurs/polices/rayons
```

### Règles impératives

1. **Une feature ne s'importe que par son index** : `@/features/galerie`, jamais `@/features/galerie/components/X` (ESLint bloque).
2. **Travailler uniquement dans le dossier de la user story demandée.** Toucher `lib/types.ts`, `store/index.ts`, `styles/tokens.css` ou `components/ui/` = le signaler clairement dans la PR.
3. **Aucune couleur en dur** (`#xxxxxx`) dans un composant : utiliser les classes des tokens (`bg-sable`, `text-encre`, `bg-porte`…). Une couleur manque ? L'ajouter dans `tokens.css` ET `docs/design/tokens.json`.
4. **Contenu dans `src/data/*.json`.** Ajouter une œuvre = ajouter un objet JSON, sans toucher au code.
5. **Pages courtes** : `src/app/**/page.tsx` ne contient que l'import d'une feature et les `metadata`.
6. Utiliser `ROUTES` de `lib/constantes.ts` pour les liens.
7. Textes de l'interface en **français**, sans faute. Noms de variables en français cohérents avec l'existant.
8. **Pas de CSS modules (`*.module.css`)** : la règle Turbopack de `next.config.ts` les transforme en CSS global
   (l'objet `styles` importé est vide, aucune classe n'est appliquée). Utiliser Tailwind, ou un CSS global de
   feature avec des classes préfixées (ex. `features/reves/livre.css`, classes `livre-*`).

## Design « verre & sable »

- Couleurs, polices, rayons : `src/styles/tokens.css`. Vitres : classes `vitre` / `vitre-nuit` (opacité ≥ 0,66).
- Polices (choisies par l'équipe, version AXOPEN) : Unbounded pour les titres et les chiffres (années, N°, compteurs), Nunito pour le texte. Ne pas en changer sans accord.
- Espacements en multiples de 8 px. Coins 2 px (boutons) et 4 px (vitres).
- **Un seul bouton `principal` par écran.** Les autres : `secondaire`.
- **4 vitres maximum** visibles en même temps.
- Repères fixes : logo en haut à gauche (→ accueil), année en haut à droite, barre du temps en bas.
- Interdit : hero classique, menu « Accueil / À propos / Contact », cartes très arrondies, emoji dans l'interface.

## Accessibilité (critère central du sujet : « ouvert à toutes et tous »)

- Vrais éléments : `<button>`, `<a href>`, `<label>` + `<input>`. Jamais de `onClick` sur un `div`.
- `aria-label` sur tout bouton icône ; SVG décoratifs en `aria-hidden="true"`.
- Contraste texte ≥ 4,5:1. Focus visible (déjà global dans `globals.css`, ne pas le supprimer).
- Tout est faisable au clavier : ← → (œuvres), Entrée (ouvrir / sauver), Échap (fermer).
- Respecter `prefers-reduced-motion` (CSS global + désactiver les animations 3D/Framer).
- Toute action à la souris (lanterne, survol) a un équivalent clic/clavier.
- Cibles tactiles ≥ 44 × 44 px.

## Performance

- La scène 3D se charge avec `next/dynamic` et `ssr: false`, jamais sur `/` ni `/simple`.
- Formes géométriques simples, pas de modèles .glb lourds. `setPixelRatio(Math.min(devicePixelRatio, 2))`.
- Lecture du store dans `useFrame` : `useMusee.getState()` (pas de re-render).
- Budget : JS initial < 200 Ko gzip sur `/`, Lighthouse Performance ≥ 85, Accessibilité ≥ 95.

## Definition of Done (chaque user story)

- [ ] Tous les critères d'acceptation de la story sont remplis
- [ ] Fonctionne sur mobile (360 px) et desktop, et au clavier
- [ ] `npm run validate` passe (lint + types + format + build)
- [ ] Aucune erreur dans la console du navigateur
- [ ] PR relue par l'autre ingénieur, branche `feat/US-x.y-nom`

## Commandes

```bash
npm install
npm run dev         # http://localhost:3000
npm run validate    # à lancer avant chaque PR
npm run build       # site statique dans out/
```

## Git

- Branche par story : `feat/US-2.4-hud`. Commits : `feat(galerie): ajoute la barre du temps (US-2.4)`.
- PR petites (< 300 lignes si possible), une story par PR.
- Ne jamais pousser directement sur `master` (branche principale).
