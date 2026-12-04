<div align="center">

# Khaïma 2046 — le musée du futur

**Un musée des réussites humaines de 2006 à 2046, pensé comme une khaïma du désert : on y entre avec un billet, on y marche dans le temps, on y sauve des souvenirs qui s'effacent, et on y laisse un mot pour l'avenir.**

### Bande-annonce : le projet en 56 secondes

[![Regarder la bande-annonce de Khaïma 2046 sur YouTube](https://img.youtube.com/vi/D5BWiWJ1ntU/maxresdefault.jpg)](https://www.youtube.com/watch?v=D5BWiWJ1ntU)

**[Regarder la bande-annonce sur YouTube](https://www.youtube.com/watch?v=D5BWiWJ1ntU)** : l'histoire, le parcours du visiteur et comment jouer, en voix off et sous-titrée en français.

[Démo AXOPEN, sans serveur](https://medmahmoud32.github.io/nebrase-axopen/) · [Version du sujet national (avec Supabase)](https://musee-2046-brown.vercel.app) · [Bande-annonce (YouTube)](https://www.youtube.com/watch?v=D5BWiWJ1ntU) · [Mode simple (accessible)](https://medmahmoud32.github.io/nebrase-axopen/simple/) · [Rapport du projet (PDF)](docs/rapport/rapport-khaima-2046.pdf) · [Documentation du backend national](https://github.com/Ahmedyahya12/musee-2046/blob/master/docs/BACKEND.md)

`Next.js 16` · `TypeScript` · `Tailwind CSS v4` · `Zustand` · `React Three Fiber` · `Yjs` · `Trystero (WebRTC)` · `GitHub Pages`

</div>

---

## Défi AXOPEN « Débranchez le serveur ! »

> **Cette version de Khaïma 2046 n'a plus de serveur.** Même musée, même front-end que le sujet national
> ([musee-2046](https://github.com/Ahmedyahya12/musee-2046)), mais tout ce que les visiteurs s'échangent passe
> **directement de navigateur à navigateur** (P2P). Et on y ajoute ce qu'un musée seul ne permet pas : **la visite à plusieurs**.

**Démo : https://medmahmoud32.github.io/nebrase-axopen/** (hébergement statique GitHub Pages, 0 €)

### Ce qui est collaboratif, en P2P

| Fonction                                                                                         | Où                                               | Données échangées           | Persistance                     |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------ | --------------------------- | ------------------------------- |
| **Visite à plusieurs** : qui est là, qui regarde quelle œuvre, à quelle année                    | `/musee` (3D) et `/simple`                       | présence (awareness Yjs)    | aucune (éphémère)               |
| **Discussion** du groupe                                                                         | panneau « Visite à plusieurs »                   | messages (Y.Array, CRDT)    | IndexedDB de chaque participant |
| **Visite guidée** : un visiteur guide, les autres « suivent » (caméra, cartel ouvert, carte lue) | `/musee` ↔ `/simple` (même entre les deux modes) | position du guide           | aucune                          |
| **Livre d'or** partagé par tous les visiteurs                                                    | `/reves`                                         | mots signés (Y.Array, CRDT) | IndexedDB de chaque visiteur    |

### Tester en 1 minute (deux fenêtres)

1. Fenêtre normale : ouvrez la démo, entrez dans le musée, cliquez **« Visite à plusieurs » → « Créer une visite » → « Copier le lien d'invitation »**.
2. Fenêtre de **navigation privée** (ou un autre appareil, un autre réseau) : collez le lien.
3. Les deux visiteurs se voient (« Connecté en direct à 1 visiteur »), discutent, et voient où est l'autre.
4. Dans la première fenêtre : **« Guider le groupe »** ; dans la seconde : **« Suivre … »**. Quand le guide ouvre une œuvre (au musée 3D ou en mode simple), elle s'ouvre chez l'autre.
5. Livre d'or (`/reves`, « Voir le livre quand même ») : signez dans une fenêtre, le mot apparaît dans l'autre en direct. Rechargez : il est toujours là (copie locale).

### Architecture

```mermaid
flowchart LR
  subgraph Statique["GitHub Pages (fichiers statiques, aucun code serveur)"]
    S[HTML / JS / images]
  end
  subgraph Decouverte["Infrastructure publique de connexion (gratuite)"]
    N[Relais Nostr publics<br/>signalisation chiffrée]
    T[STUN Google / Cloudflare<br/>adresse publique]
  end
  A[Navigateur A<br/>Yjs + IndexedDB] <== WebRTC DataChannel<br/>données de la visite ==> B[Navigateur B<br/>Yjs + IndexedDB]
  A <== WebRTC ==> C[Navigateur C<br/>Yjs + IndexedDB]
  B <== WebRTC ==> C
  S -. chargement de la page .-> A & B & C
  A -. offres SDP chiffrées .-> N
  B -. offres SDP chiffrées .-> N
  A -. STUN .-> T
```

- **Aucun back-end à nous.** GitHub Pages sert des fichiers ; il ne voit passer aucune donnée de visite.
- **Signalisation** (pour que deux navigateurs se trouvent) : relais **Nostr publics** via Trystero. Ils ne reçoivent que des
  offres de connexion WebRTC **chiffrées** avec le code de la visite (le mot de passe du salon) : ils ne peuvent ni les lire, ni relayer nos données.
- **STUN** publics (Google, Cloudflare) : servent seulement à découvrir son adresse publique.
- **Données** (présence, messages, livre d'or) : canaux WebRTC directs, en maillage (chaque pair relié aux autres).

### Choix des bibliothèques

- **[Yjs](https://yjs.dev)** (CRDT) : chaque navigateur a sa copie du document ; les modifications fusionnent sans conflit,
  dans n'importe quel ordre, même après des heures hors ligne. **Pas besoin d'un serveur qui arbitre.** L'_awareness_ de Yjs porte la présence (éphémère).
- **[Trystero](https://github.com/dmotz/trystero)** (WebRTC + signalisation sans serveur) : nous avons d'abord testé `y-webrtc`, mais ses serveurs de
  signalisation publics (`signaling.yjs.dev`, herokuapp) ne répondent plus. Trystero se connecte via des relais publics (Nostr, MQTT, BitTorrent…)
  et chiffre la signalisation. Il est isolé dans **un seul fichier** (`src/p2p/transport.ts`) : changer de stratégie = changer un import.
- **Fournisseur Yjs maison** (`src/p2p/yjsProvider.ts`, ~100 lignes) : synchronisation par vecteurs d'état + awareness au-dessus du transport.
- **[y-indexeddb](https://github.com/yjs/y-indexeddb)** : _local-first_. Chaque visiteur garde sa copie (discussion, livre d'or) dans son navigateur ;
  l'application s'ouvre hors ligne et se resynchronise au retour.
- Tout le code P2P est **chargé à la demande** (import dynamique) : il ne pèse rien sur l'accueil tant qu'on ne visite pas à plusieurs.

### Ce qui a été débranché

La version du sujet national utilisait **Supabase** pour le livre d'or partagé et un **bureau du conservateur** (`/admin`) pour modérer.
Ici, nous avons supprimé : le client Supabase et ses variables d'environnement, la table `signatures` et la table `admins`, 5 règles RLS,
le trigger anti-spam, le canal temps réel `postgres_changes`, l'authentification email + mot de passe, et la page `/admin`.
Le livre d'or garde **exactement la même interface** : seule l'implémentation de l'interface `StockageLivre` change (`src/p2p/livre.ts`).

### Temps et code économisés (par rapport à une architecture client-serveur)

| À écrire et faire tourner en client-serveur                                                                | Ici                            |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------ |
| API REST : créer / rejoindre une visite, envoyer / lister les messages, signer / lire le livre (~6 routes) | 0 route                        |
| Serveur WebSocket pour la présence, le chat et le mode guide (diffusion, salles, reconnexions)             | 0 : WebRTC direct              |
| Base de données : tables visites, participants, messages, signatures, admins + migrations                  | 0 table : Y.Doc dans IndexedDB |
| Authentification, sessions, règles d'accès (RLS)                                                           | code de visite = clé du salon  |
| Gestion des conflits d'écriture concurrente                                                                | CRDT Yjs (fusion automatique)  |
| Déploiement : serveur + base + secrets + supervision                                                       | `git push` → GitHub Pages      |

En lignes : **~1 000 lignes supprimées** (client Supabase, stockage en ligne, bureau `/admin`), remplacées par **~300 lignes** de P2P
(`src/p2p/` : transport, fournisseur Yjs, livre d'or). La visite à plusieurs (présence, discussion, guide) tient en **~900 lignes d'interface**,
sans une ligne de serveur.

### Coût d'infrastructure

|                                    | Client-serveur équivalent (ordre de grandeur)                             | Cette version                                   |
| ---------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------- |
| Hébergement du site                | 0 à 20 €/mois (Vercel Hobby / Pro)                                        | **0 €** (GitHub Pages)                          |
| Base de données + temps réel       | ~25 €/mois (Supabase Pro, l'offre gratuite se met en pause sans activité) | **0 €** (navigateurs)                           |
| Serveur WebSocket (présence, chat) | 5 à 20 €/mois (petite VM / PaaS)                                          | **0 €** (WebRTC)                                |
| **Total**                          | **≈ 30 à 65 €/mois**, croissant avec le trafic                            | **≈ 0 €**, quel que soit le nombre de visiteurs |

Le seul « coût » restant est porté par une infrastructure publique et gratuite (relais Nostr, STUN), sans compte ni clé.

### Rendre le pouvoir aux visiteurs

- **Pas de propriétaire central** : aucun serveur ne détient les conversations ni le livre d'or. Chaque visiteur en a une copie.
- **Pas de point de panne unique** : si notre hébergement disparaît, une copie statique du site suffit à rouvrir le musée, et les données sont dans les navigateurs.
- **Vie privée** : les messages d'une visite ne transitent que entre ses participants. Aucune collecte, aucun compte, aucun cookie de suivi.
- **Hors ligne d'abord** : la discussion et le livre se relisent sans réseau et fusionnent au retour.

### Limites (honnêtement)

- **Modération** : il n'y a plus de conservateur pour supprimer un mot. Chaque navigateur filtre ce qu'il **affiche** (mots grossiers, longueur, format),
  y compris ce qui vient d'un pair qui aurait contourné l'interface, et limite l'envoi à un mot toutes les 20 s. Mais un mot ne peut pas être retiré des autres copies.
- **Persistance** : si tous les visiteurs qui ont une copie effacent leurs données, le livre est perdu. Un mot écrit seul reste chez son auteur jusqu'à ce qu'un autre visiteur se connecte en même temps.
- **Confiance entre pairs** : quiconque a le code d'une visite peut la rejoindre et écrire. Le livre d'or est public par nature. Les noms ne sont pas vérifiés.
- **Réseaux restrictifs** : sans serveur TURN, deux visiteurs derrière des NAT symétriques ou des pare-feu d'entreprise peuvent ne pas se connecter.
  (Trystero accepte une configuration TURN si besoin : `turnConfig` dans `src/p2p/transport.ts`.)
- **Dépendance à la signalisation publique** : si tous les relais Nostr choisis tombent, on ne peut plus se trouver (les données locales restent lisibles).
  Trystero permet de basculer vers MQTT ou BitTorrent en changeant un import.
- **Taille du groupe** : le maillage complet convient à une visite de groupe (quelques dizaines de pairs), pas à des milliers de visiteurs simultanés dans un même salon.

### Voix enregistrées (ElevenLabs), toujours sans serveur

Tous les textes lus à voix haute (présentations et visite des guides, histoires des œuvres, « Tout lire » du
mode simple) sont lus par des voix ElevenLabs
(Sarah pour Mariem et les œuvres, George pour Cheikh Ahmed, Jessica pour Nour). Elles sont **générées une fois**
(`npm run voix`, clé dans `.env.local`, jamais publiée) puis servies comme **fichiers statiques** (`public/audio/`,
~3 Mo, chargés seulement au clic sur « Écouter »). Le site ne contient ni clé ni appel à une API, et plus aucune voix
de synthèse du navigateur : un texte non enregistré n'a pas de bouton « Écouter », et `npm run voix` efface les
voix dont le texte a disparu. Voix : ElevenLabs.

**Audioguide.** Avant d'entrer, le visiteur répond à « Une voix vous raconte chaque œuvre ? » (modifiable
dans le Menu). Si oui, la voix démarre dès qu'un cartel s'ouvre, le bouton devient **Pause / Reprendre**
(anneau de progression), le vent d'ambiance baisse et des **sous-titres mot à mot** suivent la voix, grâce au
minutage de chaque mot enregistré une fois avec ElevenLabs (`public/audio/<empreinte>.json`). Sans réponse :
aucune lecture automatique (lecteurs d'écran, lieux calmes) ; jamais en mode simple.

### Où regarder dans le code

- `src/p2p/transport.ts` : le seul fichier qui connaît Trystero (signalisation, STUN, statistiques).
- `src/p2p/yjsProvider.ts` : synchronisation Yjs + présence au-dessus du transport.
- `src/p2p/livre.ts` : le livre d'or P2P (même interface que l'ancienne version Supabase).
- `src/features/visite-groupe/` : visite à plusieurs (présence, discussion, guide), branchée sur `/musee` et `/simple` sans modifier ces features (elle passe par le store).
- `scripts/prefixer-base-path.mjs` + `.github/workflows/pages.yml` : export statique pour GitHub Pages.

---

> **À lire avant la suite.** Les sections 1 à 12 ci-dessous décrivent le projet du **sujet national** (même front-end),
> dans sa version d'origine avec **Supabase** et **Vercel**. Dans cette version AXOPEN, **Supabase est retiré** :
> le livre d'or et la visite à plusieurs passent de navigateur à navigateur, et le site est servi en fichiers statiques
> par GitHub Pages. Voir « Défi AXOPEN » ci-dessus.

## Sommaire

1. [Le projet en une minute](#1-le-projet-en-une-minute)
2. [Réponse au sujet](#2-réponse-au-sujet)
3. [Parcours du visiteur](#3-parcours-du-visiteur)
4. [Architecture technique](#4-architecture-technique)
5. [Choix techniques et compromis](#5-choix-techniques-et-compromis)
6. [Backend : le musée vivant](#6-backend--le-musée-vivant)
7. [Qualité : performance, accessibilité, mobile, SEO](#7-qualité--performance-accessibilité-mobile-seo)
8. [Outils de mesure utilisés](#8-outils-de-mesure-utilisés)
9. [Contenu et sources](#9-contenu-et-sources)
10. [Lancer le projet](#10-lancer-le-projet)
11. [Limites connues et pistes](#11-limites-connues-et-pistes)
12. [Équipe et licence](#12-équipe-et-licence)

---

## 1. Le projet en une minute

En 2046, Mariem, ingénieure de Nouakchott, est revenue avec des souvenirs du futur. Ils s'effacent. Le visiteur entre dans la **Khaïma 2046**, prend son billet, choisit un guide et parcourt un chemin de sable qui va de **2006** (le passé, réel et sourcé) à **2046** (le futur, imaginé). En chemin, il découvre douze œuvres réparties en cinq salles, franchit la Porte de 2026, sauve les cinq souvenirs du futur, puis signe le livre d'or : son idée pour 2046 rejoint celles des autres visiteurs, en direct.

| Ce que le visiteur fait                         | Ce que le projet démontre                                |
| ----------------------------------------------- | -------------------------------------------------------- |
| Prend un billet et choisit un guide             | Une expérience personnalisée sans compte ni mot de passe |
| Marche dans un musée en 3D                      | Une scène WebGL légère, chargée à la demande             |
| Accomplit une mission (objectifs, score, temps) | De la gamification sans pression ni pénalité             |
| Bascule en mode simple                          | Une version 100 % accessible, sans 3D ni animation       |
| Signe le livre d'or                             | Un backend sécurisé, en temps réel, avec modération      |

---

## 2. Réponse au sujet

Le sujet 2026 demande un **musée des réussites de l'humanité entre 2006 et 2046**, avec des visites guidées et des salles thématiques, des souvenirs du futur qui s'effacent, un musée **ouvert à toutes et tous** et l'envie de **construire l'avenir**.

| Exigence du sujet                     | Réponse dans Khaïma 2046                                                                              |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Réussites de 2006 à 2046              | 12 œuvres : 7 du passé (réelles, datées, sourcées) et 5 du futur (imaginées, signalées comme telles)  |
| Visites guidées                       | 3 guides au choix (Mariem, Cheikh Ahmed, Nour), visite guidée et bulle de conseils pendant la mission |
| Salles thématiques                    | 5 salles : IA & Numérique, Santé, Environnement, Espace, Éducation & Société                          |
| « Vos souvenirs du futur s'effacent » | Les stands du futur sont gris et effacés : le visiteur doit les sauver un par un                      |
| « Le temps presse »                   | Un temps de mission affiché, sans pénalité (masquable)                                                |
| Ouvert à toutes et tous               | Mode simple, navigation clavier, lecteur d'écran, lecture vocale, mouvement réduit                    |
| Donner envie de construire l'avenir   | Le livre d'or : « Qu'inventerez-vous avant 2046 ? », partagé en direct entre visiteurs                |
| « Faites-nous rêver »                 | Identité saharienne (khaïma, aube, dunes), billet en 3D, mission, ciel d'étoiles                      |

---

## 3. Parcours du visiteur

```
Accueil ──► Guichet (prénom) ──► Billet 3D ──► Choix du guide ──► Mission
                                                                    │
         ┌──────────────────────────────────────────────────────────┘
         ▼
   Musée 3D (2006 → 2046)
   · avatar contrôlable, flèches au sol, enseignes d'année
   · 5 salles, Porte de 2026, 5 souvenirs à sauver
         │
         ▼
   Livre d'or (/reves) ──► « Mission accomplie » (score, temps, rang)

   À tout moment : Mode simple (/simple) · Fiche d'œuvre (/oeuvre/[id])
   Réservé : Bureau du conservateur (/admin)
```

| Route          | Rôle                                                                     |
| -------------- | ------------------------------------------------------------------------ |
| `/`            | Accueil, guichet et billet d'entrée                                      |
| `/guide`       | Choix du guide (cartes en 3D)                                            |
| `/musee`       | Musée 3D et mission                                                      |
| `/oeuvre/[id]` | Fiche détaillée d'une œuvre (12 pages générées)                          |
| `/simple`      | Mode simple : toutes les œuvres en texte, gros caractères, lecture audio |
| `/reves`       | Livre d'or partagé                                                       |
| `/admin`       | Bureau du conservateur (connexion, statistiques, modération), non indexé |

---

## 4. Architecture technique

### Vue d'ensemble

```
┌──────────────────────────── Navigateur ────────────────────────────┐
│                                                                    │
│  Next.js 16 (export statique)                                      │
│  ├─ Pages (App Router)      → HTML pré-rendu, servi par Vercel     │
│  ├─ Features (React)        → accueil, galerie, scene, jeu, reves… │
│  ├─ Store Zustand persisté  → progression, billet, préférences     │
│  └─ Scène 3D (R3F)          → chargée uniquement sur /musee        │
│                                                                    │
│            │ supabase-js (chargé uniquement sur /reves et /admin)  │
└────────────┼───────────────────────────────────────────────────────┘
             ▼
┌──────────────────────────── Supabase ──────────────────────────────┐
│  PostgreSQL : signatures, admins                                   │
│  Row Level Security · Auth (admin seul) · Realtime · RPC · Trigger │
└────────────────────────────────────────────────────────────────────┘
```

Il n'y a **aucun serveur applicatif** à maintenir : le site est un ensemble de fichiers statiques servi par un CDN (Vercel), et le navigateur parle directement à la base, protégée par des règles de sécurité côté PostgreSQL.

### Organisation du code

```
src/
├─ app/                  Routes Next.js (pages courtes, sans logique)
├─ features/             Une fonctionnalité = un dossier, importé via son index.ts
│  ├─ accueil/           Accueil, guichet, billet
│  ├─ choix-guide/       Cartes des guides
│  ├─ galerie/           Barre du temps, menu, cartel
│  ├─ scene/             Scène 3D : chemin, stands, caméra, enseignes
│  ├─ jeu/               Mission, objectifs, score, avatar, guide, salles
│  ├─ guide/             Visite guidée
│  ├─ oeuvre/            Fiches d'œuvre et galerie d'images
│  ├─ simple/            Mode simple accessible
│  ├─ reves/             Livre d'or
│  └─ admin/             Bureau du conservateur
├─ components/           Composants partagés (ui/, decor/)
├─ store/                Store Zustand découpé en slices
├─ lib/                  Types, constantes, salles, mission, Supabase, stockage
├─ data/                 Contenu en JSON (œuvres, guides, textes)
└─ styles/tokens.css     Design tokens (couleurs, polices, espacements)
```

**Règle d'architecture** : une feature n'importe jamais le code interne d'une autre feature (règle ESLint `no-restricted-imports`). Le contenu vit dans `src/data/` et non dans les composants. Les couleurs viennent uniquement des tokens. Ces règles sont vérifiées à chaque commit (ESLint, Prettier, Husky).

---

## 5. Choix techniques et compromis

Chaque choix est présenté avec **ce que nous utilisons**, **pourquoi**, et **ce que nous avons accepté en échange**.

### 5.1 Next.js 16 (App Router), en export statique

**Ce que nous utilisons de Next.js :**

| Fonctionnalité                              | Usage dans le projet                                                       |
| ------------------------------------------- | -------------------------------------------------------------------------- |
| App Router, `layout.tsx`, `template.tsx`    | Structure des pages, transitions entre pages                               |
| Server Components                           | Pages et fiches d'œuvre rendues au build, sans JavaScript inutile          |
| Client Components (`"use client"`)          | Uniquement là où il y a de l'interaction (jeu, livre, billet)              |
| `output: "export"` + `generateStaticParams` | Tout le site, y compris les 12 fiches d'œuvre, est généré en HTML statique |
| `dynamic(..., { ssr: false })`              | La scène 3D et le guichet ne sont chargés que lorsqu'on en a besoin        |
| `next/font/local`                           | Polices auto-hébergées, préchargées, sans requête vers un service externe  |
| Metadata API                                | Titres, descriptions, Open Graph, `noindex` sur `/admin`                   |
| `next typegen`                              | Types des routes générés et vérifiés avant TypeScript                      |

**Pourquoi l'export statique :** un site statique sur CDN est rapide partout (y compris sur un réseau mobile lent), gratuit à héberger, impossible à « faire tomber » et sans serveur à sécuriser.

**Compromis accepté :** pas de rendu serveur à la demande ni de routes API. Toute la logique dynamique se fait donc dans le navigateur ou dans la base (Supabase).

### 5.2 Gestion d'état : Zustand (et pas Redux)

| Critère                    | Zustand                      | Redux Toolkit                           |
| -------------------------- | ---------------------------- | --------------------------------------- |
| Quantité de code           | Très faible                  | Plus élevée (slices, actions, provider) |
| Poids                      | ~1 Ko                        | Nettement plus lourd                    |
| Persistance                | Middleware `persist` intégré | Bibliothèque supplémentaire             |
| Lecture dans une boucle 3D | `getState()` sans re-rendu   | Moins direct                            |

**Notre usage :** un store unique découpé en **slices** (`sliceTemps`, `sliceSouvenirs`, `sliceGuide`, `slicePreferences`, `sliceJeu`), persisté dans le navigateur, avec **migrations versionnées** (version 8). Ainsi, la progression d'un visiteur n'est jamais perdue quand le format des données évolue.

**Point clé pour la 3D :** la boucle de rendu (`useFrame`, 60 images par seconde) lit l'état avec des refs et `getState()`, sans provoquer de re-rendu React à chaque image.

**Compromis accepté :** moins d'outillage de débogage que Redux, ce qui est acceptable à cette échelle.

### 5.3 Style : Tailwind CSS v4 et design tokens

- **Tokens** dans `src/styles/tokens.css` (bloc `@theme`) : couleurs (sable, dune, or, cuir, nuit, couleurs des salles), polices, rayons. Toute la charte vient de là.
- **Utilitaires maison** (`@utility vitre`) pour l'effet de verre dépoli cohérent sur tout le site.
- **Container queries** : les composants s'adaptent à la place dont **ils** disposent, pas seulement à la taille de l'écran (par exemple les libellés de la frise).
- **CSS global préfixé** pour les objets complexes en CSS 3D (`livre-*`, `billet-*`, `guichet-*`).

**Pourquoi :** rapidité d'écriture, cohérence garantie par les tokens, aucun CSS inutilisé envoyé au navigateur.

**Compromis découvert et documenté :** la règle Turbopack qui applique Tailwind à tous les `.css` empêche l'usage des CSS Modules. Nous l'avons identifié, contourné (CSS global préfixé) et inscrit dans les règles du projet.

### 5.4 3D et animation

| Besoin                                         | Technologie                           | Pourquoi ce choix                                                                                     |
| ---------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Musée en 3D                                    | three.js + React Three Fiber + drei   | La 3D écrite en composants React, avec des outils prêts à l'emploi (défilement, textures, billboards) |
| Livre d'or, billet, guichet, cartes des guides | CSS 3D (`perspective`, `preserve-3d`) | Effet 3D réaliste sans charger three.js : quelques Ko au lieu de centaines                            |
| Animations d'interface                         | `motion` (avec `LazyMotion`)          | Animations fluides, chargées par morceaux                                                             |
| Confettis de bienvenue                         | `canvas-confetti` (import dynamique)  | Léger, désactivé en mouvement réduit                                                                  |
| Enseignes et années dans la scène              | Textures canvas                       | Texte net dans la 3D sans police 3D ni DOM supplémentaire                                             |
| Voix des guides, lecture                       | ElevenLabs (fichiers statiques)       | Voix enregistrées une fois, aucune clé ni API dans le site                                            |
| Ambiance sonore                                | Web Audio API (vent procédural)       | Aucun fichier son à télécharger                                                                       |

**Règles appliquées :** three.js n'est chargé que sur `/musee`, après le premier affichage. Seules les propriétés `transform` et `opacity` sont animées (accélération GPU). Avec `prefers-reduced-motion`, toutes les animations sont coupées ou remplacées par un simple fondu.

**Compromis accepté :** la 3D reste la partie la plus lourde du site. C'est pourquoi le mode simple existe et propose tout le contenu sans 3D.

### 5.5 Composants et qualité du code

- **Radix UI Dialog** pour les fenêtres : piège du focus, retour du focus, fermeture avec Échap et attributs ARIA corrects.
- **TypeScript strict** : le contrat des données (`Oeuvre`, `Reve`, `Salle`) est typé, et les erreurs de contenu sont détectées au build.
- **ESLint** (avec frontières entre features), **Prettier** (avec tri des classes Tailwind), **Husky + lint-staged** avant chaque commit.
- **Une commande de validation** : `npm run validate` enchaîne lint, vérification des types, formatage et build.

---

## 6. Backend du sujet national : le musée vivant (retiré dans la version AXOPEN)

> Dans cette version, ce backend est remplacé par le P2P : voir « Ce qui a été débranché » en haut de ce fichier.

Détails complets dans [`docs/BACKEND.md` du dépôt de l'équipe](https://github.com/Ahmedyahya12/musee-2046/blob/master/docs/BACKEND.md).

### Pourquoi Supabase

| Option étudiée                              | Problème rencontré                                                                             | Décision    |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------- |
| Flask + SQLite sur un hébergeur gratuit     | Le serveur s'endort (30 à 50 s d'attente au réveil) et le disque est effacé au redémarrage     | Écartée     |
| Next.js avec routes API + SQLite sur Vercel | Pas de disque permanent sur Vercel, et obligation d'abandonner l'export statique               | Écartée     |
| **Site statique + Supabase**                | Aucun serveur à maintenir, base PostgreSQL permanente, authentification et temps réel intégrés | **Retenue** |

### Ce que fait le backend

- **Livre d'or partagé** : les mots de tous les visiteurs (prénom, n° de billet, date, mission accomplie).
- **Temps réel** : un mot signé sur un téléphone apparaît en direct sur les autres écrans.
- **Compteur** : « N voyageurs ont signé le livre de 2046 ».
- **Bureau du conservateur** (`/admin`) : statistiques (signatures par jour, guides préférés, missions accomplies, score moyen) et modération (masquer, afficher, supprimer).

### Sécurité

| Mesure                          | Effet                                                                          |
| ------------------------------- | ------------------------------------------------------------------------------ |
| Row Level Security (PostgreSQL) | Un visiteur peut seulement **ajouter** un mot et **lire** les mots visibles    |
| Fonction `est_admin()`          | Seul l'administrateur peut masquer ou supprimer un mot                         |
| Inscriptions désactivées        | Aucun compte ne peut être créé depuis le site, l'admin est créé à la main      |
| Clé publique uniquement         | Aucune clé secrète dans le code ni dans le dépôt (`.env.local` ignoré par Git) |
| Contraintes SQL                 | Longueur des textes, format du billet et valeurs de guide vérifiés par la base |
| Trigger anti-spam               | Limite du nombre de signatures par minute et par billet                        |
| Filtre de bienveillance         | Les mots grossiers sont refusés avant l'envoi                                  |
| Affichage sûr                   | Aucun HTML injecté : React échappe tous les textes des visiteurs               |

### Résilience

Si Supabase ne répond pas en moins de 4 secondes, le livre bascule automatiquement en **mode local** (le mot reste sur l'appareil) : la page ne casse jamais. La bibliothèque Supabase (environ 50 Ko compressés) n'est chargée que sur `/reves` et `/admin`.

---

## 7. Qualité : performance, accessibilité, mobile, SEO

### 7.1 Résultats mesurés

Mesures réalisées avec **PageSpeed Insights** (Lighthouse exécuté sur les serveurs de Google) sur la version en ligne.

| Page                           | Appareil            | Performance | Accessibilité | Bonnes pratiques | SEO     |
| ------------------------------ | ------------------- | ----------- | ------------- | ---------------- | ------- |
| Accueil `/`                    | Mobile              | **100**     | **100**       | **100**          | **100** |
| Accueil `/`                    | Ordinateur          | **100**     | **100**       | **100**          | **100** |
| Fiche d'œuvre `/oeuvre/crispr` | Mobile              | **99**      | **100**       | **100**          | **100** |
| Mode simple `/simple`          | Mobile (Lighthouse) | **99**      | **100**       | **100**          | **100** |

Lors du premier audit, toutes les pages obtenaient déjà 100 en Accessibilité, Bonnes pratiques et SEO. Seule la performance a demandé un travail ciblé, décrit ci-dessous.

### 7.2 Performance : ce que nous avons optimisé

| Problème mesuré                                  | Action                                                                     | Résultat                                              |
| ------------------------------------------------ | -------------------------------------------------------------------------- | ----------------------------------------------------- |
| Portraits PNG de 0,9 à 1,5 Mo                    | Script `sharp` : WebP en 128 et 256 px, `srcset` et `sizes`                | Portraits de 6 à 16 Ko (environ 100 fois plus légers) |
| Images d'œuvres trop grandes                     | WebP en 480 et 960 px, `fetchpriority` sur l'image principale              | Téléchargement réduit sur mobile                      |
| Décalage de mise en page sur `/guide` (CLS 0,48) | Place réservée pour chaque image (`width`, `height`, `aspect-ratio`)       | Page stable au chargement                             |
| JavaScript lourd sur `/musee`                    | three.js chargé après le premier affichage, textures dessinées une par une | Premier affichage immédiat                            |
| CSS de polices bloquant                          | `next/font/local`, préchargement des 2 polices principales                 | Moins de blocage au rendu                             |
| JavaScript ancien inutile                        | `browserslist` ciblant les navigateurs modernes                            | Code plus léger                                       |
| Fichiers inutilisés (plus de 9 Mo)               | Supprimés du dépôt                                                         | Déploiement allégé                                    |

### 7.3 Accessibilité

- **Mode simple** (`/simple`) : toutes les œuvres en texte, taille de texte réglable (A− / A+), lecture à voix haute, sans 3D.
- **Clavier** : tout le site se parcourt avec Tab, Entrée, Échap et les flèches. Le focus est toujours visible.
- **Lecteurs d'écran** : textes alternatifs précis sur chaque image, tableaux équivalents aux graphiques, `aria-live` utilisé seulement lors d'une action (pas d'annonces en continu).
- **Mouvement réduit** : avec `prefers-reduced-motion`, plus de rotations, d'envols ni de parallaxe.
- **Contraste** : niveau AA vérifié sur chaque couleur, y compris les 5 couleurs des salles.
- **Cibles tactiles** : au moins 44 px.
- **Couleur jamais seule** : chaque salle a une couleur, une icône et un nom.
- **Sans compte** : aucun mot de passe ni formulaire d'inscription pour visiter.

### 7.4 Mobile et responsive

- Testé de **360 px** (petit téléphone) à **1440 px** (grand écran), en portrait et en paysage, et en zoom 200 %.
- Commandes tactiles dédiées au jeu (▲ ▼ ◀ ▶) avec arrêt garanti au relâchement du doigt.
- Densité de pixels limitée à 1,5 et antialiasing coupé dans la scène 3D sur mobile.
- Vérifié sur un vrai téléphone, sur le site en ligne.

### 7.5 SEO et partage

- Titre et description uniques par page, langue déclarée, structure de titres logique.
- Balises **Open Graph** et **Twitter** avec une image de partage de 1200 × 630 px.
- Les 12 fiches d'œuvre sont des pages HTML statiques indexables.
- `/admin` est exclu de l'indexation (`noindex`).

### 7.6 Sobriété numérique

Images en WebP, 3D chargée seulement là où elle sert, aucune police ni aucun son téléchargés depuis un service tiers, bibliothèque Supabase chargée sur deux pages seulement, et site statique servi par un CDN.

---

## 8. Outils de mesure utilisés

| Outil                                           | Ce que nous avons vérifié                                                                            |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [PageSpeed Insights](https://pagespeed.web.dev) | Performance, accessibilité, bonnes pratiques et SEO, sur mobile et ordinateur, en conditions réelles |
| Lighthouse (Chrome DevTools)                    | Audits locaux avant chaque déploiement                                                               |
| Chrome DevTools, mode appareil                  | Rendu de 360 à 1440 px, portrait et paysage                                                          |
| Chrome DevTools, onglet Network                 | Poids des pages, réseau lent (Slow 4G), mode hors ligne                                              |
| Chrome DevTools, onglet Rendering               | Émulation de `prefers-reduced-motion`, polices réellement utilisées                                  |
| [opengraph.xyz](https://www.opengraph.xyz)      | Aperçu du lien partagé sur les réseaux sociaux                                                       |
| Navigation au clavier seul                      | Parcours complet sans souris                                                                         |
| Téléphone réel                                  | Parcours complet sur le site en ligne                                                                |
| `npm run validate`                              | Lint, types, formatage et build à chaque modification                                                |

---

## 9. Contenu et sources

Les œuvres du **passé** sont **réelles, datées et sourcées** (lien Wikipédia dans chaque fiche). Les œuvres du **futur** sont **imaginées** et présentées comme des « souvenirs du futur ».

| Œuvre                         | Année     | Image                                                                   | Crédit                                                |
| ----------------------------- | --------- | ----------------------------------------------------------------------- | ----------------------------------------------------- |
| Le smartphone tactile         | 2007      | Le premier iPhone à Macworld 2007                                       | ArnoldReinhold, Wikimedia Commons, CC BY-SA 4.0       |
| La Grande Muraille verte      | 2007      | Vue aérienne du Sahel                                                   | Agenzia Dire, Wikimedia Commons, CC BY-SA 4.0         |
| L'école gratuite en ligne     | 2008      | Illustration                                                            | Illustration originale, Khaïma 2046                   |
| Les ciseaux génétiques CRISPR | 2012      | Protéine Cas9 (PDB 4un3)                                                | David Goodsell, Wikimedia Commons, CC BY 3.0          |
| Les ondes gravitationnelles   | 2015      | Observatoire LIGO de Livingston                                         | Caltech/MIT/LIGO Laboratory, domaine public           |
| Les vaccins à ARN messager    | 2020      | Flacon et seringue de la première vaccination (Science Museum, Londres) | The wub, Wikimedia Commons, CC BY-SA 4.0              |
| Le télescope James Webb       | 2021      | Vue d'artiste                                                           | NASA, domaine public                                  |
| Les 5 œuvres du futur         | 2031–2045 | Illustrations                                                           | Générées par IA ou originales, signalées comme telles |

Les images sous licence CC BY-SA ont été redimensionnées et converties, comme indiqué dans leur crédit.

---

## 10. Lancer le projet

**Prérequis :** Node.js 20 ou plus récent.

```bash
git clone https://github.com/Ahmedyahya12/musee-2046.git
cd musee-2046
npm install
npm run dev          # http://localhost:3000
```

**Variables d'environnement** (facultatives : sans elles, le livre d'or fonctionne en mode local). Créer un fichier `.env.local` :

```
NEXT_PUBLIC_SUPABASE_URL=https://<projet>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<clé publique>
```

**Scripts :**

| Commande           | Rôle                                              |
| ------------------ | ------------------------------------------------- |
| `npm run dev`      | Serveur de développement                          |
| `npm run build`    | Build de production (export statique dans `out/`) |
| `npm run validate` | Lint, types, formatage et build                   |
| `npm run images`   | Génère les versions WebP optimisées des images    |
| `npm run format`   | Formate le code avec Prettier                     |

---

## 11. Limites connues et pistes

**Limites assumées :**

- Le score, le rang et la mention « mission accomplie » sont calculés dans le navigateur : ils ne sont pas vérifiés par le serveur. C'est acceptable pour un musée, et la modération permet de masquer tout abus.
- La scène 3D reste exigeante pour les appareils très anciens : le mode simple est là pour eux.
- Le site est en français uniquement.

**Pistes :**

- Versions en arabe (hassaniya), pulaar, soninké et wolof.
- Audiodescription complète des œuvres.
- Expositions éphémères proposées et votées par les visiteurs.

---

## 12. Équipe et licence

<img src="docs/assets/nebrase.png" alt="Logo de l'équipe Nebrase : une lanterne dorée qui éclaire la nuit, reliée à des circuits" width="96" align="left" />

**Équipe Nebrase** — _nebras_, la lanterne qui éclaire la nuit : celle de la Nuit de l'Info, et celle qui guide les visiteurs vers 2046.

Conception, développement, contenu.

<br clear="left" />

**Méthode :** travail itératif par sprints, une branche Git par fonctionnalité, validation automatique avant chaque fusion. Le développement a été assisté par des outils d'IA (Claude Code), utilisés sous notre direction : chaque plan a été relu, chaque fonctionnalité testée par l'équipe.

**Bande-annonce :** [vidéo sur YouTube](https://www.youtube.com/watch?v=D5BWiWJ1ntU), chaîne [Khaïma 2046](https://www.youtube.com/channel/UCgPSP6rp_65wpqFHZlGAWMQ). Voix off générée avec Piper TTS (voix `fr-siwis-medium`, CC BY 4.0).

**Licence :** le code est publié sous licence [MIT](LICENSE). Les images restent sous la licence de leurs auteurs (voir la section 9).

<div align="center">

**Khaïma 2046** — équipe Nebrase · La Nuit de l'Info 2026 · Nouakchott

</div>
