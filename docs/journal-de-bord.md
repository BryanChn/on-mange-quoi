# Journal de bord

État du projet au **2026-12-22**, pour reprendre dans une nouvelle session sans rien perdre.
À lire avec `CLAUDE.md` (règles du projet), `docs/schema.md` (base de données) et `docs/backlog.md` (idées hors MVP).

## Reprendre ici

### Prochaine conversation : par où commencer

#### ⏭️ Prochaine session : ce qui reste à faire

Tout est mergé et en ligne (#122 à #187) : migrations jusqu'à `vote_ideas`, fonctions `notify-vote`, `notify-vote-idea` et `purge-photos` déployées, mise à jour EAS du 22/12 (groupe `5137cdca…`, runtime `bebbdad…`, l'APK `63ec05ef` la reçoit, aucun nouvel APK nécessaire). Mise en ligne quand une migration et l'app changent ensemble : la fonction appelée par un nouveau cron d'abord, puis la base, puis `npm run update` (jamais l'app avant la base). Claude écrit tout, je relis les PR ; il lance `db:push` et `npm run update` quand je le lui demande (migration d'abord, JavaScript ensuite). Au travail : 5G (le Wi-Fi bloque le serveur).

**0. À vérifier : les notifications de vote du 22/12** (#186, #187), après redémarrage de l'app (« Idée de vote » doit apparaître dans Mon compte → Me prévenir).
- **Idée de vote** : sans vote lancé, une notification vers 11 h et 18 h ; le toucher ouvre le foyer avec la bonne pastille.
- **Rappel** à 11 h / 18 h pour qui n'a pas voté (proposer ne suffit pas).
- **Nouveaux plats** : voter, puis un plat proposé depuis un autre téléphone → une notification environ 10 min après, une seule même si d'autres plats suivent.
- À juger à l'usage : 18 h assez tôt pour le soir ? l'idée du midi en semaine utile ou du bruit ?

**0 ter. Liste de courses validée par l'usage** (#178 à #181) : on s'en sert tous les jours depuis le 30/11 (indispensables, feuille « Ajouter », nom barré, récap). Les recettes servent peu pour l'instant : leurs tests du 27 et du 28/11 (ci-dessous) restent à faire.

**0 bis. Fait le 28/11 : « Écrire une recette »** (#175, #176), validé sur le téléphone. Il reste à tester : le message d'erreur au-dessus d'« Enregistrer » (nom vidé, enregistrer depuis le bas) et la confirmation du retrait (un seul bouton principal).

**1. Tester sur le téléphone ce qui est sorti le 27/11 au soir**
- Courses : rayons en accordéon (« 2/5 », un rayon fini se replie avec une coche verte), emoji des rayons, bouton ⋯ et fiche Article (le bouton « Enregistrer » au-dessus de la barre), « Ordre des rayons », un article inconnu rangé grâce à Ciqual.
- Aide : un encadré la première fois, puis un « ? » pour la revoir (accueil avec plusieurs groupes, vote, repas, recette, courses).
- Correctifs de l'audit (#172) : « ½ oignon » et « 25 g » en mode cuisine à 4 parts, 6 segments pour 6 étapes, placeholders plus pâles, idées du carnet qui ne sont pas déjà dans le carnet, explication de « Supprimer mon compte » entière.
- Recettes : temps total et budget dans « Écrire une recette », filtres « ≤ 30 min » et « Petit budget ».

**2. Suites de l'audit du 27/11** (rapport : https://claude.ai/artifact/Eh1bizVbU3p5g1j2v3si5K)

| # | Tâche | Quand |
| --- | --- | --- |
| 1 | **Sentry** (remontée des crashs) : il me faut un compte ; module natif, donc nouvel APK | Avec le build groupé d'avant les stores |
| 2 | **CAPTCHA** (Cloudflare Turnstile) sur la connexion et la page invité : compte Cloudflare à créer | Avant les stores |
| 3 | **En-têtes de sécurité** de la page web des invités (CSP, `X-Frame-Options`, `Referrer-Policy`). Vérifié le 22/12 : l'option `headers` d'`expo-router` est **sans effet** avec `web.output: "single"` (les en-têtes finissent dans le JavaScript, aucun fichier serveur ne les porte). Il faut passer à `output: "server"` (à tester sur un aperçu : `AsyncStorage` côté serveur, liens `/rejoindre/…`) ou trouver une autre voie | Avant la production, sur une branche dédiée |
| 4 | Retirer le script `reset-project` de `package.json` (il vise un fichier supprimé) | Au prochain build : les scripts comptent dans l'empreinte |
| 5 | Découper les gros écrans (`recette/ecrire.tsx` 1 131 lignes, `session/[id].tsx` 938, `courses/[groupId].tsx` 876) en hooks et sous-composants | Après les stores |
| 6 | Essayer **TanStack Query** sur la liste de courses (le motif « charger, s'abonner, recharger » est écrit six fois) | Après les stores |
| 7 | Boutons d'en-tête collés au bord droit sur la version web | À vérifier : invisible pour les invités |
| 8 | « ½ jaune d'œuf » : arrondir à l'unité les ingrédients qui ne se coupent pas | Si ça gêne à l'usage |

**3. Avant de déclarer la V1 livrée**

| # | Tâche | Qui |
| --- | --- | --- |
| 1 | Test réel avec des invités sans l'app, test des 5 secondes sur l'accueil | Moi, avec des proches |
| 2 | Retirer les données de test du foyer Maison | Moi ou Claude |

Réglé le 27/11 parmi les notes du 26/11 : étiquettes en pastilles et code couleur (badges et filtres, #161), carnet trop long (idées repliées à trois, « Voir tout »), plusieurs repas à venir (« Bientôt » en petites cartes glissables, #155). Reste à trancher :
- **Historique « Mes repas passés »** dans le profil : **à trancher**, car il contredit l'effacement 24 h après le repas (décidé pour les données minimales, RGPD, et pour effacer les comptes invités). Piste compatible : garder pour les membres un résumé léger (nom, date, menu ou resto choisi), sans commande ni invités.

Plus tard : filtres par régime et difficulté, peu calorique, protéines (V2) ; « spaghetti » propose d'abord « Courge spaghetti » (autocomplétion) ; minuteur dans le mode cuisine ; « Retirer de la liste les articles d'une recette » ; une galerie de photos par recette (non décidé).

**Données de test dans le vrai foyer Maison** (ajoutées le 26/11, à retirer quand je veux) : 5 recettes (Pot-au-feu, Gratin dauphinois, Quiche lorraine, Soupe de légumes, Chili con carne) reliées à Ciqual, leurs photos et celle de ma Bolognaise (Wikimedia Commons : Quiche, Chili, Bolognaise en CC0 ; Pot-au-feu CC BY-SA 4.0 Tsaag Valren, Gratin CC BY-SA 3.0 Ludovic Péron, Soupe CC BY-SA 2.0 Scott Teresi : ne jamais les reprendre dans les recettes de base ni sur les stores), et 5 votes clos datés du 16 au 22/11 (insérés déclencheurs coupés : aucune notification). Retrait : supprimer les recettes depuis l'app ; les votes : `delete from vote_sessions where group_id = '3e055308-…' and created_at < '2026-11-23'` (après accord).

**4. Les stores, en trois phases** (plan du 28/11, démarches reportées à quand j'aurai l'élan). Google Play : un compte **personnel** créé après le 13/11/2023 doit faire un test fermé avec **12 testeurs inscrits sans interruption pendant 14 jours** avant de demander la production (vérifié le 28/11 dans l'aide de la Play Console). Les nouvelles apps doivent cibler **Android 16 (API 36)** à partir du 31/08/2026 : à vérifier sur le premier build de production.

| Phase | Contenu |
| --- | --- |
| **A. Pour ouvrir le test fermé** | 1. Compte Play Console (https://play.google.com/console/signup, compte `omq.app@gmail.com`, type personnel, 25 $, vérification d'identité de plusieurs jours : à lancer en premier). 2. **Projet Supabase** : ✅ 25/12, le projet en ligne devient la prod (la famille garde ses données) ; pas de second projet. Nettoyé le 25/12 : « Groupe de test », le compte « Testeur », deux comptes sans foyer, 21 votes d'essai de Maison. Gardés : les 5 recettes et les 5 votes de test du 26/11. Les essais se font en local (`npm run db:start`) ; les notifications se testent sur le téléphone, donc en prod. 3. Profil `production` prêt dans `eas.json` (22/12 : AAB, numéro de version automatique, canal et environnement `production`, empreinte inchangée). Au moment du build : variables de l'environnement `production` sur EAS (URL et clé publique du Supabase de prod, `GOOGLE_SERVICES_JSON`), Sentry et retrait de `reset-project` (ces deux-là changent l'empreinte : nouvel APK preview aussi). 4. Pages web publiques : ✅ 22/12, politique à jour de la V1 avec le nom du responsable, et `docs/supprimer-mon-compte.md` (lien de suppression demandé par Google : `https://github.com/BryanChn/on-mange-quoi/blob/main/docs/supprimer-mon-compte.md`). **Bloquant avant le test fermé** : les photos de recettes d'un foyer supprimé restent dans le stockage (la base ne peut pas effacer un fichier ; seul le retrait d'une recette efface sa photo, côté app) ; la politique promet leur effacement. Avec le build de production : le texte de la permission photos (`app.json`) ne parle que de la photo de profil, les recettes l'utilisent aussi (change l'empreinte). Plus tard : `private.join_attempts` n'est purgée que si la personne réessaie (ajouter à la purge horaire). 5. **Compte vérificateur** : ✅ code prêt le 24/12 (fonction `review-sign-in`, pas de connexion par mot de passe dans Supabase). Mise en service sur le projet de production : (a) `supabase secrets set REVIEW_PASSWORD=…` avec le mot de passe tapé dans la Play Console (16 caractères au moins, à taper soi-même, jamais dans le code ni dans le chat), (b) `supabase functions deploy review-sign-in`, (c) une connexion dans l'app avec `omq.app+review@gmail.com` et ce mot de passe (elle crée le compte), (d) `supabase/scripts/seed-review-account.sql` dans l'éditeur SQL (foyer de démo : un vote du soir, six articles). Play Console → Sign in details : ✅ rempli le 24/12. 6. Fiche du store (icône 512, bannière 1024×500, captures, textes), « Sécurité des données », classification, public cible. |
| **B. Pendant les 14 jours** | Suivi des crashs (Sentry), canal de retours des testeurs, corrections par mise à jour EAS, revue des notifications et explication avant la demande d'autorisation, finitions du design. |
| **C. Avant la production** | CAPTCHA, signaler ou bloquer, nom de domaine et service d'envoi d'emails, code de connexion valable 10 min au lieu de 1 h (`mailer_otp_exp` = 3600), coûts à l'échelle, modèle économique, version anglaise (décidé le 28/11 : bêta en français seulement). |

**Sécurité Auth vérifiée le 28/11** (config du projet en ligne, lecture seule par l'API de gestion) : « Confirm email » est actif (`mailer_autoconfirm = false`), donc personne ne peut créer de compte avec mot de passe sans prouver son email. En local, la confirmation est coupée (normal pour développer). **À tester en local avant le compte vérificateur** : un compte créé avec mot de passe et non confirmé, puis la vraie personne se connecte par code ; le mot de passe de départ marche-t-il encore ? (risque de prise de compte anticipée, *pre-account takeover*).

**5. Indicateur** : requête `private.feu_vert` le lundi 30/11.

**6. Petit outil** : installer `ffmpeg` (`sudo apt install ffmpeg`) pour que Claude puisse lire mes vidéos d'écran.

#### 🗓️ Session du 2026-12-22 : Google Play lancé, notifications de vote

| PR | Contenu |
| --- | --- |
| #182 | Journal du 30/11, liste de courses validée par l'usage |
| #183 | Profil de build `production` (`eas.json`) |
| #184 | Politique de confidentialité à jour de la V1 (responsable nommé, 16 ans et plus) et `docs/supprimer-mon-compte.md` (lien de suppression pour Google) |
| #185 | **Photos orphelines** : `orphan_photos` + Edge Function `purge-photos` chaque nuit (foyer supprimé, envoi abandonné) |
| #186 | **Nouveaux plats** (une fois par vote et par personne) et **rappel à 11 h / 18 h** pour ceux qui n'ont pas voté |
| #187 | **Idée de vote** à 11 h et 18 h, interrupteur dans Mon compte |

**Mis en ligne le 22/12** : `notify-vote`, `notify-vote-idea` et `purge-photos` déployées, migrations jusqu'à `vote_ideas`, mise à jour EAS (« Idée de vote » dans Mon compte). **Play Console** : compte personnel créé (`omq.app@gmail.com`, nom du développeur : le mien), vérification d'identité en cours, statut non-trader, nom de package à enregistrer : `com.bryanchn.onmangequoi`.

**Décisions du jour**
- **Le store pour avoir de vrais retours** : le test fermé (12 testeurs, 14 jours) est ma source de retours ; les recettes servent peu (j'ai déjà les miennes), question à poser aux testeurs.
- **Notifications** : pas une par plat, une par vote et par personne ; le rappel suit l'heure du repas ; l'idée de vote seulement pour les foyers actifs.
- **Âge minimum 16 ans**, tranches 16-17 et 18+ dans la Play Console, catégorie « Cuisine et boissons ».

**Pièges trouvés le 2026-12-22**
- **L'option `headers` d'`expo-router` ne fait rien en `web.output: "single"`** : vérifier l'effet (export, en-têtes reçus), pas seulement que la config est acceptée.
- **`pg_cron` tourne vraiment sur le Supabase local de la CI** : une donnée antidatée dans le passé peut partir en plein test. Dater dans le futur (2030) ce que le vrai cron ne doit pas toucher.
- **`startSession` sans moment** : la base déduit midi ou soir de l'heure réelle, donc un test qui en dépend doit donner le moment.
- **`gh pr update-branch`** peut échouer en silence : vérifier que la branche contient `main` (`git merge-base --is-ancestor`) avant d'attendre la CI.
- **Mettre en ligne les fonctions avant la base** quand une migration envoie un nouvel événement ou programme un cron qui appelle une nouvelle fonction : sinon l'ancienne fonction refuse l'événement, ou l'appel se perd alors que la base le croit fait.
- **CI en échec au démarrage de Supabase** (« Rate exceeded » du registre Docker, port déjà pris) : rien n'a été testé, relancer le job (`gh run rerun --failed`).
- **`close_session` refuse un vote sans plat** : une aide de test qui clôture doit d'abord proposer un plat.
- **Merge** : un « go » donné avant qu'une PR existe ne la valide pas ; attendre la validation de cette PR-là.

#### 🗓️ Session du 2026-11-30 : liste de courses refaite après mes tests

| PR | Contenu |
| --- | --- |
| #178 | **Indispensables retenus par le foyer** (migration `shopping_essentials`) : l'étoile était posée sur la ligne et disparaissait quand l'article revenait. Table `(group_id, label_key, label)`, fonction `set_shopping_item_important` (seule porte : `update (is_important)` retiré), reprise des étoiles existantes (3 en ligne) |
| #179 | **Feuille « Ajouter »** (maquette https://claude.ai/artifact/3d4wbA5CQYBW2c8i9HGtco, comme Bring! et Todoist) : bouton flottant, un champ qui cherche et crée (quantité en tête, `parseShoppingEntry`), tuiles à l'emoji du rayon, indispensables qui manquent en tête. Titre « Ma liste de courses » |
| #180 | Bouton « Ajouter » à 48 (il couvrait « Ordre des rayons »), liens du bas à gauche |
| #181 | Nom barré au milieu des minuscules (`onTextLayout`), récap « Courses faites ! » (`shoppingRecap`) et « Ranger la liste » |

**Décisions du jour**
- **L'étoile décrit « le lait chez nous »**, pas une ligne de la liste (*entity vs value object*) : retenue par nom, comme le rayon.
- **Ajouter est un moment à part** : en magasin, la liste prend tout l'écran ; l'ajout s'ouvre dans une feuille. Le champ Qté disparaît : « 500 g farine » (nombre en tête seulement, « Coca 0 » garde son nom).
- **Récap sans prix** : nombre d'articles, durée, qui a pris quoi. Les dépenses restent en V4.

**Pièges trouvés le 2026-11-30**
- **`npm run db:types` avec Docker arrêté** écrase `database.types.ts` avec le message d'erreur (le `>` crée le fichier même en cas d'échec). Remettre le fichier avec `git restore`.
- **Sans Docker, la CI teste quand même** : migrations appliquées sur un Supabase neuf, tests d'intégration. Les types de la base s'écrivent alors à la main, au format généré.
- **Relancer toute la vérification après le dernier changement** : `npm test` (qui vérifie aussi les types de `tests/integration`) avait tourné avant le changement de signatures ; la CI a vu les appels oubliés.
- **Test d'intégration** : ne compter que ce que le test a créé (un indispensable laissé par le test précédent faussait le compte).
- **Typed routes** : `.expo/types/router.d.ts` n'est pas suivi par Git et se régénère au lancement d'Expo ; une nouvelle route y manque jusque-là (`tsc` refuse le lien).
- **Trait d'un texte barré à la main** : le milieu de la boîte du texte n'est pas le milieu des lettres sur Android (marge de police) ; mesurer avec `onTextLayout`.
- **Bouton flottant** : il passe sur le contenu pendant le défilement ; rien d'important centré dans sa zone, et une marge en bas de la liste pour la fin du défilement.

#### 🗓️ Session du 2026-11-28 : « Écrire une recette », tests graphiques, plan des stores

| PR | Contenu |
| --- | --- |
| #174 | Journal : courses par rayon, aide, audit du 27/11 |
| #175 | **« Écrire une recette » refait** (maquette https://claude.ai/artifact/Fib37nyL3VH8SykZG4Bvf2) : `FormSection` (titre Bricolage 22, compteur, « Facultatif », aide en caption), l'essentiel d'abord puis l'astuce et « Pour le carnet », la photo depuis l'encart, « Enregistrer » dans un sticky footer masqué pendant la saisie ; `useSheetBottomInset` devient `useBottomInset`, plus `useIsKeyboardVisible` (`useSyncExternalStore`) ; même marge pour la recette, le mode cuisine et les courses |
| #176 | Tests graphiques : l'erreur s'affiche au-dessus d'« Enregistrer » (elle était hors de vue), le footer est masqué pendant la confirmation du retrait, « Retirer cette recette ? » si le nom est vide |
| (cette PR) | Journal et outil de captures `e2e/captures/` |

**Captures de l'app connectée** : `bash e2e/captures/run.sh` (Supabase local démarré). Il exporte l'app web vers la base locale, crée un jeu de données (deux membres, un foyer, une recette, un vote, des courses), pose la session dans `localStorage` et capture les écrans en clair et en sombre dans `e2e/captures/shots/` (ignoré par Git), avec deux cas : l'erreur du nom et la confirmation du retrait. Si le Chromium de Playwright manque : `CHROMIUM_PATH=~/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell`.

**Décisions du jour**
- **Maquette validée** pour « Écrire une recette » : plus épurée. Trois niveaux de texte qui ne se confondent plus, 32 px entre les sections.
- **Stores** : on suit la roadmap, en trois phases (voir « Reprendre ici », point 4). Base de production séparée, bêta en français seulement. Démarches reportées.

**Pièges trouvés le 2026-11-28**
- **Marge basse d'Android** : juste sur les écrans normaux (capture de l'écran de vote sur mon téléphone, barre à 3 boutons), **0 seulement dans les form sheets**. Inutile de passer tous les écrans sur `useBottomInset`.
- **Sticky footer** : il remplace un bouton qui défilait avec la page. Penser à ce qui était à côté de l'ancien bouton : le message d'erreur (hors de vue en haut) et la confirmation de retrait (deux boutons principaux).
- **Clavier et `useSyncExternalStore`** : sur iOS, `keyboardWillShow` arrive avant que `Keyboard.isVisible()` change ; garder l'état venu de l'événement. Sur le web, `Keyboard.isVisible()` vaut toujours `false`.
- **Captures web** : une ScrollView est une `div` qui défile, `fullPage` ne la voit pas (faire défiler la div). Les emoji s'affichent en carrés (pas de police emoji dans Chromium headless) et un champ multiligne ne grandit pas : défauts du test, pas de l'app. Pas de barre Android dans un navigateur.
- **`Alert` sur Android** : trois boutons au plus ; avec quatre choix, on retire « Annuler » et on ferme en touchant à côté (`cancelable`).
- **Type narrowing** : dans un bloc rendu seulement si `deleteStep === "idle"`, TypeScript refuse `deleteStep === "deleting"` (comparaison toujours fausse, code mort).
- **Lire la config Auth en ligne sans dashboard** : `curl -H "Authorization: Bearer $(cat ~/.supabase/access-token)" https://api.supabase.com/v1/projects/<ref>/config/auth`, en n'affichant que les clés utiles (jamais le jeton).

#### 🗓️ Session du 2026-11-27 (fin de soirée) : courses par rayon, aide, audit complet

| PR | Contenu |
| --- | --- |
| #162 | Journal : session du 27/11 au soir |
| #163 | Recettes : **temps total et budget** dans « Écrire une recette » (migration `recipe_time_budget`) ; « ≤ 30 min » et « Petit budget » marchent aussi pour les recettes du foyer |
| #164 | Courses : **liste rangée par rayon** (migration `shopping_aisles`), étoile « indispensable » en tête, ordre des rayons du magasin du foyer, « Choisir le rayon » mémorisé par le foyer |
| #165 | Rayons calés sur les enseignes (13, dont Charcuterie et traiteur, Bébé, Animaux), dictionnaire testé sur ~140 articles courants ; articles existants rangés par une migration générée depuis le dictionnaire TypeScript (`scripts/aisle-backfill-to-sql.ts`, une seule source de vérité) |
| #166 | **Rayons en accordéon** (« 2/5 », un rayon fini se replie avec une coche), fiche Article en feuille native (bouton ⋯ ou appui long), **Ciqual en renfort** du dictionnaire (64 sous-groupes rangés dans les 13 rayons) |
| #167 | Emoji pour les rayons (comme la maquette, validés sur le téléphone), marge du bas des feuilles |
| #168 | Aide des courses plus légère, avec un « ? » pour la revoir (`useHelp`, AsyncStorage) |
| #169 | Aide partagée (`HelpCard`, `HelpButton`) sur l'accueil, le vote, le repas et la recette |
| #170 | Feuilles : les boutons ne passent plus sous la barre Android (sticky footer dans la fiche Article, hook `useSheetBottomInset`) |
| #171 | **Écran de secours en cas de crash** : `ErrorBoundary` du layout racine, « Réessayer » ou « Retour à l'accueil » au lieu d'un écran blanc |
| #172 | Correctifs UX de l'audit : quantités cuisinables (½, grammes au 5 près au-delà de 20 g), un segment par étape, token `placeholder`, idées du carnet, redites retirées |
| #173 | Test `meal-digest` stable : horloge du test en 2099 pour ne plus croiser la vraie tâche `pg_cron` |

**Audit du 27/11** (https://claude.ai/artifact/Eh1bizVbU3p5g1j2v3si5K)
- **Sécurité** : 71 attaques sur la base locale avec quatre personnages (inconnue, membre, invité anonyme, rafales), toutes bloquées. Realtime étanche, fonctions Edge protégées par le secret partagé. Ouvert : CAPTCHA, en-têtes web.
- **Design** : 17 écrans en clair et en sombre ; 10 points, corrigés dans #170 et #172, sauf le bord droit sur le web.
- **Architecture** : patterns en place (functional core / imperative shell, logique côté serveur, defense in depth, optimistic UI, single source of truth, design tokens). Dettes : pas de remontée des crashs, écrans trop longs, motif de chargement répété.

**Décisions du jour**
- **Liste de courses toujours par rayon** (le tri « par ajout » est retiré) ; l'ordre de décision d'un rayon : choix du foyer, puis dictionnaire, puis Ciqual, puis « Autres ».
- **Emoji pour les rayons** : essayés à ma demande, gardés (lisibles, colorés, comme la maquette).
- **Aide** : un encadré la première fois (*push*), puis un « ? » pour la revoir (*pull*).
- **Merge** : la protection de `main` exige une branche à jour ; quand plusieurs PR attendent, Claude intègre `main` dans la suivante et attend la CI avant de merger.

**Pièges trouvés le 2026-11-27 (fin de soirée)**
- **Form sheet Android** : la marge basse vaut souvent 0 alors que la barre à 3 boutons fait ~48 dp. Prendre `initialWindowMetrics` (hook `useSheetBottomInset`).
- **Les scripts de `package.json` comptent dans l'empreinte runtime** : en ajouter ou en retirer un coupe les mises à jour EAS des APK installés.
- **Test et tâche planifiée** : un test qui antidate des données dans le passé croise la vraie tâche `pg_cron` locale (*race condition*). Dater dans le futur.

#### 🗓️ Session du 2026-11-27 (après-midi et soir) : mode cuisine, audit, refonte v4, courses, étiquettes

| PR | Contenu |
| --- | --- |
| #149 | Journal : carnet du chef et fin des recettes de base |
| #150 | Mode cuisine : la mise en place devient claire |
| #151 | Mode cuisine (option A) : « Avant de commencer » (astuce du chef, ingrédients pour les parts choisies, à lire sans rien cocher), puis « Ingrédients » depuis chaque étape |
| #152 | Haptique : repli Android selon le niveau d'API (`playFirstSupported`), tic d'horloge sur la roulette, appui long |
| #153 | **Audit de sécurité** de fin de V1 : droits de table resserrés (`truncate`, `trigger`, `references` retirés ; rien pour `anon`), `join_group` limité à 10 codes faux en 15 min (`private.join_attempts`) ; rapport `docs/audit-securite-2026-11-27.md` |
| #154 | **Refonte v4** (maquette https://claude.ai/artifact/Urnh3dx331ZmK2oxcaWipx), tokens : contrôles 48 / 40 / 36, coins 12 / 16 / 20, une ombre courte ; `PrimaryButton` en trois tailles (`lg`, `md`, `sm`), police système demi-grasse ; champs et lignes allégés |
| #155 | Accueil : pastilles de groupes avec point d'état, une carte « Ce soir » par groupe à faire glisser (`PeekCarousel`), « Bientôt » (repas par date), outils du groupe affiché ; « Salut Bryan, » gardé en tête, toutes les cartes en couleur |
| #156 | Refonte v4 de tous les écrans, un commit par écran ; composants partagés `Section`, `HeaderButton`, `SearchField`, `IconButton`, `IngredientList` ; feuille native (`formSheet`) pour les ingrédients du mode cuisine |
| #157 | Accueil : le carrousel se recale quand une carte disparaît (plus de carte vide après la suppression d'un groupe) |
| #158 | Courses : premier essai d'animation (l'article voyageait jusqu'à « Déjà pris ») ; jugé pas intuitif, remplacé par #159 |
| #159 | **Courses refaites** (recherche Things 3, Bring!, Keep, Listonic ; maquette https://claude.ai/artifact/YPfGj11em5YcWXtLSsjtrW) : coche en place, nom barré, temps de pose de 0,7 s par article, puis la ligne se replie (`CollapsingRow`) ; « Déjà pris » en accordéon ; anneau de progression en `View` (pas de `react-native-svg` dans l'APK) ; composer en bas ; « Je vais aux courses » dans l'en-tête |
| #160 | Courses : plus de retour à l'état décoché juste après une coche (course entre la mise à jour optimiste et le rechargement) |
| #161 | **Type de plat et filtres du carnet**, entrés en V1 (maquette https://claude.ai/artifact/Pg5e2H8YsqvDJYxgzz4dSS) : migration `recipe_category`, les 20 recettes typées, badge en line icon sur les vignettes, filtres type / ≤ 30 min / petit budget, type et régimes dans le formulaire |

**Décisions du jour**
- **Toute l'app suit la maquette v4** : boutons 48 px en bas d'écran, 36-40 px ailleurs ; listes groupées plutôt que cartes ; Bricolage pour les titres seulement ; en-têtes et feuilles natifs.
- **La carte qui dépasse à droite reste** dans les carrousels : elle montre qu'on peut faire glisser.
- **Courses** : on coche sur place puis la ligne se replie (comme Things 3, Google Keep), plutôt qu'un article qui traverse l'écran. Temps de pose 0,7 s, à ajuster après un passage en magasin (`ROW_SETTLE_DELAY_MS`).
- **Filtres du carnet en V1** (validé le 27/11, CLAUDE.md à jour) ; **line icons** plutôt qu'emoji (même famille que l'app, suivent les couleurs, identiques Android / iPhone).
- **Maquette interactive avant tout gros changement d'écran** : on compare au toucher, puis on code.
- **Vocabulaire** : Claude nomme chaque élément par son terme technique (primary button, accordion, bottom sheet, filter chip…), traduit à la première apparition.

**Pièges trouvés le 2026-11-27 (soir)**
- **Mise à jour optimiste** : ne retirer la valeur affichée en avance qu'à l'arrivée d'une liste rechargée **après** la confirmation du serveur (numéro de requête), pas dès la réponse « OK » ; sinon l'écran montre un instant l'ancien état (#160).
- **Animation entre deux listes** : un élément ne glisse d'une liste à l'autre que s'il garde sa `key` **sous le même parent** ; entre deux parents, React le détruit et le recrée.
- **Animations Reanimated** : partir d'une `useSharedValue` à la bonne valeur et lancer l'animation dans un effet au changement de prop ; `useDerivedValue(() => withTiming(…))` peut animer dès le montage. Le lint du React Compiler refuse `sharedValue.value = …` dans un handler : `sharedValue.set(…)`.
- **`ScrollView` horizontal dans une colonne en `flexGrow`** : il s'étire en hauteur ; `style={ flexGrow: 0 }`.
- **Pas de `react-native-svg` dans l'APK** : un anneau de progression se dessine avec deux demi-cercles en `View` masqués qui pivotent ; masquer une moitié vide (sinon un trait d'un pixel à la jonction).
- **Merge de plusieurs PR** : `main` exige une branche à jour ; après un merge, la suivante est « BEHIND ». `gh pr update-branch` n'a rien fait ici : fusionner `main` dans la branche en local, pousser, attendre la CI.
- **Heredoc** : les backticks sont exécutés par le shell (*command substitution*) ; `<<'EOF'` garde le texte tel quel.
- **`gh pr edit` en erreur** (GraphQL, Projects classic retiré) : `gh api -X PATCH repos/<owner>/<repo>/pulls/<n> -F body=@fichier`.
- **Captures de l'app connectée** : jeu de données local (script de seed), export web vers la base locale, session injectée dans `localStorage` (`sb-127-auth-token`), Playwright. Penser à `npx supabase migration up --local` et à déposer les photos de base dans le stockage local.
- **Mesurer un clignotement sans vidéo** : relever toutes les 40 ms le nom accessible d'une ligne (qui change avec son état) dans Playwright, réseau ralenti ; avant et après la correction.
- **Test instable** : lire l'erreur avant de relancer ; ici la valeur « actual » tombait sur l'heure réelle, signe de la tâche planifiée.

#### 🗓️ Session du 2026-11-27 : photos et carnet du chef

| PR | Contenu |
| --- | --- |
| #143 | Dossier `base/` du bucket `recipe-photos` : lisible par les comptes (pas les invités), aucun envoi ni retrait depuis l'app ; la contrainte accepte `base/<uuid>.jpg` pour une recette de base ou sa copie ; `copy_base_recipe` copie la photo ; l'app n'efface jamais une photo de base (`isBaseRecipePhoto`) ; la liste « Des idées pour commencer » montre les photos |
| #144 | Photos du lot 1 : 9 sur 10 (CC0 ou domaine public, Wikimedia Commons), source et licence en commentaire de la migration ; la blanquette sans photo ; les copies sans photo reçoivent celle de base |

| #147 | **L'astuce du chef** : `recipes.chef_tip` (300 caractères, jamais vide), copiée avec la recette, `save_recipe(…, recipe_chef_tip)` ; encadré `ChefTip` avec le chat à la toque (`assets/images/chat-toque.svg`) ; champ facultatif dans « Écrire une recette » ; lot 1 revu (tutoiement, astuces) depuis `scripts/base-recipes/lot1.json`, reconstruit de la migration en ligne |
| #146 | Recettes de base, lot 2 (dernier) : 10 recettes (soupe, salade, dessert, poisson, 4 vegan), astuces comprises ; générateur `scripts/base-recipes-to-sql.ts` commité ; `scripts/` vérifié avec `tsconfig.test.json` |
| #148 | Photos du lot 2 : 7 sur 10 (velouté, wok, cabillaud sans photo) |

**Décisions du jour**
- **Une photo de base est partagée, jamais dupliquée** : la copie pointe vers le même fichier ; le foyer peut la remplacer par la sienne. Pas de « remettre la photo d'origine » en V1.
- **Choisir une photo** : licence CC0 ou domaine public, « Own work », puis à l'œil : aucun logo, enseigne, emballage ni visage, et un plat qui ressemble à la recette. Sans photo propre, pas de photo (la blanquette : toutes portaient un nom de restaurant).
- **Format** : celui des photos de l'app (4:3, 1200 × 900, JPEG 75), pas un carré.
- **20 recettes de base, pas 50** : deux lots couvrent les régimes et les envies du quotidien ; la suite viendra des carnets des foyers.
- **L'astuce du chef** : une par recette de base, signée par le chat cuisinier ; étapes au tutoiement avec des repères concrets. **Jamais une phrase prêtée à un vrai chef** (faux, et risqué sur les stores) ; un chef n'est nommé que pour un fait vérifiable (« la purée de Robuchon »). Recherche avec le skill cuisine, textes originaux.
- **Une photo qui contredit la recette est refusée** : pas de viande sur un plat vegan, pas de fromage sur un velouté vegan, même en CC0.

**Pièges trouvés le 2026-11-27**
- **`create or replace function` : partir de la dernière version** (`grep -l nom supabase/migrations/*`). `copy_base_recipe` avait été réécrite par `recipe_tags` ; repartir de la première version aurait perdu les étiquettes sans erreur.
- **Envoyer un fichier dans le stockage en ligne** : `npx supabase storage cp --experimental --linked --content-type image/jpeg <fichier> ss:///recipe-photos/base/<id>.jpg` (la clé admin reste dans la CLI) ; `storage ls … ss:///recipe-photos/base/` pour vérifier. Les fichiers d'abord, la migration qui les référence ensuite.
- **API de Wikimedia Commons** : erreur 429 si les requêtes s'enchaînent ; attendre `Retry-After` et espacer de quelques secondes.
- **Recadrer une image sans Pillow ni ImageMagick** : `jimp-compact` est déjà dans `node_modules` (dépendance d'Expo).
- **Changer la signature d'une fonction SQL** (`save_recipe` + un paramètre) : `drop function` de l'ancienne signature d'abord, sinon les deux coexistent (surcharge) et l'appel devient ambigu ; reposer `revoke`/`grant` sur la nouvelle.
- **Prettier sur tous les fichiers du diff** : un `sed` sur `tsconfig.json` a cassé le format et la CI (`npx prettier --check $(git diff --name-only)`, sans les `.svg` et `.sql`).
- **`tsconfig.json` et l'empreinte** : sortir `scripts/` de la config de l'app ne change pas l'empreinte (vérifié par `check-fingerprint.sh`).
- **Deux PR liées sans force push** : fusionner la branche du dessous dans celle du dessus (`git merge`), merger celle du dessous, puis `update-branch` sur celle du dessus. Un `cherry-pick` commun aux deux se résout en gardant la version la plus récente.
- **Quantités en mots** (« au goût », « 1 morceau de 3 cm ») : `fieldsFromIngredient` ne retrouve pas la ligne d'origine ; le nom vient du libellé, la quantité est ce qui le précède dans `raw`. Vérifier toute conversion par un aller-retour ligne à ligne.
- **`jimp` refuse une photo de 8160 px** (limite mémoire) : demander à Commons une miniature (`iiurlwidth=3000`).
- **Voir un SVG sans outil d'image** : Playwright de `e2e/` avec le Chromium déjà installé (`executablePath` vers `~/.cache/ms-playwright/chromium_headless_shell-1248`).
- **`gh pr checks --json` n'existe pas dans cette version** : lire l'id du job dans la sortie texte, puis `gh run view <run> --job <id> --log` pour vérifier qu'un nouveau test a bien tourné.

#### 🗓️ Session du 2026-11-26 : les recettes de bout en bout, Ciqual, le réseau

| PR | Contenu |
| --- | --- |
| #122 | Journal du 25/11, design à la fin de la V1 au backlog |
| #123 | `CLAUDE.md` à jour (audit de configuration : photo, App Links et APK livrés, purge cohérente) ; ce projet : Claude code, la règle globale d'apprentissage reste pour les autres |
| #124 | Fonctions pures : lire une ligne d'ingrédient, adapter aux parts (arrondis mesurables, pièce entière pour les courses), macros par part |
| #125 | Carnet, une recette (parts, macros), ligne « Recettes » de l'accueil, écran de choix |
| #126 | Écrire, modifier, retirer une recette ; quitter sans enregistrer demande confirmation (`usePreventRemove`) |
| #127 | Refonte de la saisie après le premier test (critique de design, maquette écran 5) : ingrédients comme les courses (nom, quantité, +), liste aérée, étapes en cartes ; ligne « Recettes » sur l'écran du groupe |
| #128 | Ciqual 2025 (Licence Ouverte Etalab 2.0 vérifiée, source citée) : 3 484 aliments, `scripts/ciqual-to-sql.mjs`, `search_foods` |
| #129 | Poids moyen de 13 pièces courantes (œuf 50 g, carotte 100 g…) |
| #130 | « Souvent cuisiné » : une recette qui gagne au moins 2 votes du foyer |
| #131 | Réseau : réessai 1 s, 2 s, 4 s au démarrage (profil, accueil), relance au premier plan, message selon la cause (`network-errors.ts`) |
| #132 | Autocomplétion des ingrédients ; recherche mot par mot et classée (mots entiers, début du nom, débuts de mots) |
| #134 | Types de la base régénérés (Docker relancé le soir) ; tests d'intégration en local : 171 réussis |
| #135 | Photo d'une recette : encart en tête (le livre par défaut), ajout en bas de l'écriture et après coup depuis la recette, vignettes ; `getPhotoUrl` générique, `usePhotoUrl` partagé, `photo-picker.ts` |
| #136 | « Ajouter aux courses » : parts du foyer, on décoche ce qu'on a, sans doublon, le pris revient ; la liste du foyer de la recette |
| #137 | Le carnet dans le vote (« Du carnet » sous « Proposer un plat », nom exact relié) ; « Voir la recette » et « Ajouter aux courses » au résultat |
| #138 | Mode cuisine : ingrédients à cocher, une étape par écran, écran allumé (`expo-keep-awake`, déjà dans l'APK), photo du plat à la fin |
| #139 | Les 62 messages « vérifie ta connexion » disent la vraie cause (`failureMessage`, `loadErrorMessage`) |
| #140 | Recettes de base lot 1 (10, reliées à Ciqual) ; étiquettes `diets`, `total_minutes`, `budget` ; « non comptés » ignore le « au goût » |

Maquette des recettes : https://claude.ai/artifact/8Ei7qPU2mWkKyABtFjBNRw

**Décisions du jour**
- **Un carnet par foyer** confirmé (question du test) : il sert la boucle du foyer (vote, courses).
- **Saisie d'un ingrédient = le geste des courses** : nom, quantité libre (« 1 kg », « 3 gousses »), +. La quantité est lue (nombre et unité) ; ce qu'elle dit de plus reste lisible à côté du nom (« Ail (gousses) »). Pas de changement en base.
- **Ciqual** : « traces » et « < x » comptent pour 0, non mesuré → null. Les poids des pièces sont des ordres de grandeur, toujours « ≈ … estimation ».
- **Pas de choix automatique d'aliment** : sans suggestion touchée, l'ingrédient reste en texte libre (pas de calories fausses à l'insu de l'utilisateur).
- **Souvent cuisiné** = gagner un vote du foyer, au moins 2 fois : la seule trace fiable sans rien demander.
- **Un réseau qui filtre le serveur ne se contourne pas** : l'app le dit (« essaie en données mobiles »).
- **Une étude du marché avant de trancher** : la boucle carnet → vote → courses vient des apps de vote familial ; pas de planning à la semaine (notre promesse est la décision du soir, à plusieurs). Le vrai concurrent est le sondage WhatsApp.
- **Recettes de base rédigées par Claude, relues par moi dans l'app** ; 10 pour la fin de la V1, ~50 par lots de 10, tous régimes. Étiquettes posées à l'écriture, filtres en V2.
- **Une recette a une seule photo** (galerie : plus tard, non décidé) ; sans photo, le livre sur la couleur de la recette.
- **Remote Control plutôt que le cloud** pour ce projet : base locale, mises à jour EAS, mémoire et règles globales restent sur le PC ; pas de jetons Supabase ou Expo dans un environnement cloud.

**Pièges trouvés le 2026-11-26**
- **Le Wi-Fi de l'entreprise bloque `supabase.co`** (et sans doute `expo.dev`), **confirmé le soir : le Wi-Fi de la maison marche** : l'app ne charge plus et les mises à jour n'arrivent pas. Tester en 5G au travail ; une mise à jour publiée ne se récupère qu'avec un réseau qui laisse passer Expo.
- **Un `count` embarqué et un tri sur la même table** (`recipe_ingredients(count)` + `.order(..., { referencedTable })`) : Postgres refuse (42803). Le compte reste dans les listes, `fetchRecipe` le déduit des lignes lues. Trouvé par les tests d'intégration en CI, pas par le typage.
- **Docker éteint** : pas de base locale ; la CI lance les tests d'intégration. `database.types.ts` complété à la main pour `search_foods`, puis régénéré le soir (#134). Base locale en retard : `npx supabase migration up --local` applique les migrations manquantes sans rien effacer.
- **Types des refs avec React Native 0.88** : `useRef<ScrollViewInstance>` et `useRef<TextInputInstance>`, pas `useRef<ScrollView>`.
- **`usePreventRemove`** : dans son rappel, `setIsDirty(false)` puis `repeat()` (la fonction renvoyée ne peut pas servir dans son propre rappel, règle du linter) ; `disablePrevention()` avant de quitter après un enregistrement.
- **`gh pr update-branch` n'existe pas dans cette version de `gh`** : `gh api -X PUT repos/BryanChn/on-mange-quoi/pulls/N/update-branch`.
- **`tidy_text` remplace aussi les retours à la ligne** (`\s+`) : une étape s'enregistre sur une ligne.
- **Ciqual écrit « Oeuf », pas « Œuf »** ; `unaccent` change « œ » en « oe ». « boeuf » contient « oeuf » : classer les mots entiers d'abord.
- **Données de test en ligne sans notification** : `set local session_replication_role = replica;` dans la transaction (coupe déclencheurs et clés étrangères), et poser à la main ce que les déclencheurs posaient (`moment`, `topic`).
- **Prospection automatique** : un robot lit les PR du dépôt public et envoie des e-mails « personnalisés ». Rien à faire ; rappel : rien de privé dans le dépôt.
- **Un module natif déjà apporté par `expo`** (`expo-keep-awake`) : `npx expo-modules-autolinking resolve --platform android` le montre ; le déclarer ne change pas l'empreinte (vérifié par `scripts/check-fingerprint.sh`). Toujours vérifier avant de conclure à un nouvel APK.
- **Droits par colonne** : `checked_at` ne s'écrit pas à l'insertion (« permission denied ») ; un test ajoute puis coche, comme l'app.
- **`gh pr edit` échoue** (GraphQL, Projects classic retiré) : `gh api -X PATCH repos/BryanChn/on-mange-quoi/pulls/N -F body=@fichier`.
- **Ordre de mise en ligne** : quand l'app lit de nouvelles colonnes, `db:push` avant `npm run update` (#140).
- **Recette de base par migration** : ids fixes `00000000-0000-4000-8000-…` + `on conflict do update`, les lignes passent par `ingredientFromFields` (enregistrées comme tapées) ; vérifier les calories par part avec `macrosPerServing` avant de livrer.
- **Remplacement par script sur 22 fichiers** : script pour les cas simples, à la main pour les cas particuliers, puis relire le diff ; un type strict signale les objets écrits à la main à mettre à jour (`Proposal` dans `votes.test.ts`).

#### 🗓️ Session du 2026-11-25 : notifications, midi ou soir, recettes

| PR | Contenu |
| --- | --- |
| #110 | Votes d'un repas : la notification parle du sujet (« où on mange ? », « quel dessert ? »), « Le menu est décidé » une seule fois au dernier vote (`menuIfLast`) |
| #111, #115 | Réglages dans Mon compte (« Me prévenir ») : table `notification_settings`, visible par soi seul, activée par défaut ; le serveur ne prévient pas qui a coupé |
| #112, #116 | Résumé d'un repas (`notify-meal`) : arrivées et apports, chacun lit ce que les AUTRES ont fait ; l'organisateur en ~1 min, les autres au plus toutes les 30 min dès 2 nouveautés ; rien de 22 h à 8 h ; tâche `meal-digests` toutes les 30 s |
| #113 | Un ajout réussi vibre comme cocher un plat (`hapticAdded`) |
| #114 | « Partager le resto » / « Partager le menu » sur WhatsApp : le canal des invités, qui n'ont pas de notification |
| #117 | « Me tenir au courant » sur l'écran d'un repas : couper un seul repas (`meal_notification_mutes`) |
| #118 | « C'est commandé » aux participants ; rappel du jour d'un repas chez quelqu'un à 10 h (`meal-day-reminders`) |
| #119 | « Je pars faire les courses » : annonce au foyer (au plus une par 30 min, pas la nuit), puis les ajouts envoyés à celui qui y est, regroupés sur 30 s (`notify-shopping`, `shopping-additions`) ; réglage « Liste de courses » |
| #120 | Midi ou soir : pastille au lancement (avant 15 h : midi), `vote_sessions.moment`, l'accueil, le résultat et la notification suivent ; un midi décidé s'efface à 15 h |
| #121 | Recettes, PR 1 : la base |
| #109 | Journal du 24/11 et note « le midi aussi » (réglée par #120) |

**Décisions du jour**
- **Notifications** : jamais une par événement ; regrouper, et toujours une porte de sortie (réglages activés par défaut : une notification à activer soi-même, personne ne l'active). **Pas de notifications aux invités sans l'app** (Web Push : page ouverte une fois, permission souvent refusée, iPhone seulement si le site est sur l'écran d'accueil) : WhatsApp à la place.
- **Midi ou soir**, choisi au lancement (option C) : déduit de l'heure, il se trompait dès qu'on planifie le dîner le matin. Deux moments seulement, pour les foyers.
- **Recettes** : un carnet par foyer modifiable par tous, recettes de base écrites pour l'app (seule la rédaction d'une recette est protégée ; pas d'import d'un site), autocomplétion Ciqual, calories et macros « estimation ». Partage communautaire en V2 (modération), recettes qui connaissent le stock en V3.
- **Stores après la V1** : Android d'abord ; un compte Google personnel récent impose un test fermé à 12 testeurs pendant 14 jours (à vérifier dans la Play Console).

**Pièges trouvés le 2026-11-25**
- **Ordre de mise en ligne d'une fonction et d'une migration** : la fonction d'abord quand la migration l'appelle avec un nouveau champ (sinon elle refuse l'appel) ; la migration d'abord quand la fonction lit une nouvelle table ou colonne (sinon plus aucune notification). L'écrire dans chaque PR.
- **`gh pr merge` échoue si la branche n'est pas à jour** (règle du dépôt) : `update-branch`, attendre la CI, puis merger. Ne pas masquer sa sortie avec un `grep`.
- **GitHub en 502 sur GraphQL** : `gh pr create` peut avoir créé la PR malgré l'erreur (`gh pr list --head <branche>`) ; merger par l'API REST : `gh api -X PUT repos/BryanChn/on-mange-quoi/pulls/N/merge -f merge_method=merge`.
- **Lectures en base en ligne** : `npx supabase db query --linked "select …"` (cron, `net._http_response`, marques de résumé). C'est ainsi qu'on a vu que le résumé était parti (`sent 1`).
- **Un module testé par node ne peut pas importer une valeur d'un autre module** sans extension, et la config principale refuse `.ts` : la logique pure partagée vit dans le même fichier (le moment est dans `tonight.ts`).
- **Tests qui dépendent de l'heure** : `Intl` en `fr-FR` écrit « 13 h » (`Number` donne `NaN`) ; lire l'heure en `en-GB` avec `hourCycle: "h23"`. Une valeur posée selon l'heure (le moment d'un vote) se vérifie à part, pas dans un `deepEqual`.
- **`startSession` rejoint le vote déjà ouvert** du foyer : un test qui veut un vote neuf prend un foyer neuf.
- **Migration modifiée après son application en local** (pas encore en ligne) : réappliquer la fonction à la main (`psql`), sinon la base locale garde l'ancienne version.
- **pg_cron 1.6** accepte `'30 seconds'` comme planning.
- **Données de test à la main en local** : un `auth.users` ne crée pas son `profiles` ; insérer les deux, puis tout retirer.

#### 🗓️ Session du 2026-11-24, après-midi : les repas en trois façons

| PR | Contenu |
| --- | --- |
| #96 à #103 | Liste de courses d'un foyer : base, écran, modifier (appui long), pas de doublon, « Souvent acheté », refonte dans la DA |
| #100, #99 | « Repas » au lieu de « soirée » dans toute l'app (le code garde `soiree`), « Quitter le repas » |
| #104 | Base des trois façons : `soiree_mode` (commande, resto, maison), `meal_date`, `vote_sessions.topic` (plat, resto, apéro, entrée, dessert), un vote ouvert par sujet, `create_soiree(nom, mode, sujets, date)`, table `soiree_contributions` (qui apporte quoi), purge 24 h après la date, un seul rappel par repas. 13 tests, contre-épreuve faite |
| #105 | Écrans : création en deux questions, carte « Le menu », « Qui apporte quoi », resto décidé (« On va Chez Momo »), phrases du vote accordées au sujet, message d'invitation selon le repas |
| #106 | Retour du téléphone : rien de choisi d'office (cartes du plan identiques, l'icône blanche sur crème était illisible en clair ; aucun sujet coché), « Proposer » sur un vote vide |
| #107 | Texte libre rangé côté serveur (trigger `tidy_text`) : un seul espace entre les mots. Corrige un vrai bug : « Pizza  Roma » n'était pas le doublon de « Pizza Roma » |
| #108 | Accueil : une seule ligne « Liste de courses » (une liste → directe, plusieurs → écran de choix `/courses`) |

**Décisions de l'après-midi**
- **Une valeur par défaut seulement quand un choix est obligatoire** (la date : aujourd'hui). Pré-cocher plat et dessert obligeait à décocher pour un repas « dessert » : piège retiré (`CLAUDE.md`).
- **Le toucher sur un groupe reste le vote** : pas de sous-menu vote / courses, il ajoutait un toucher à l'action de tous les soirs.
- **Règles de texte côté serveur** : l'app, la page web et tout futur client écrivent pareil.

**Pièges trouvés l'après-midi**
- **Le site en production a un cache** : après `deploy-web.sh --prod`, l'adresse de production sert l'ancienne version quelques minutes. Vérifier que `index.html` en ligne référence le même `entry-….js` que `dist/index.html` avant d'annoncer « en ligne ». Le web non déployé = invités sur l'ancien code (le vote dessert disait « resto »).
- **Les écrans web sont chargés à la demande** : un texte d'écran n'est pas dans `entry-….js` mais dans un fichier par route (`new-….js`, `[id]-….js`).
- **`alter type … add value`** doit vivre dans sa propre migration, avant celle qui utilise la valeur.
- **Tests d'intégration en série** (`--test-concurrency=1`) : la purge d'un fichier effaçait les repas d'un autre.
- **`case … end` dans un `update`** d'une colonne enum : caster (`::public.soiree_step`), sinon erreur 42804.
- **Routes typées** : après un nouvel écran, `tsc` échoue tant que `.expo/types/router.d.ts` n'est pas régénéré (lancer `expo start` quelques secondes) ; la CI n'a pas ce fichier.

#### 🗓️ Session du 2026-11-24, matin : ce qui a été fait

| PR | Contenu |
| --- | --- |
| #81 | Récap partagé en texte WhatsApp : « Pour le comptoir » sans noms, « Qui prend quoi », état, vrais prénoms (jamais « toi »), lien pour commander tant que c'est ouvert. Bouton visible, remarques en pastille |
| #82 | Temps réel : rechargement à chaque (re)connexion confirmée (`SUBSCRIBED`) sur la soirée, l'accueil et les votes du groupe. Cause des lignes de commande qui n'arrivaient pas après un passage par WhatsApp |
| #83 | Accessibilité : vert de confirmation à 6,5:1, « Je choisis le resto » à 48 dp, `accessibilityLiveRegion` sur les erreurs, ligne du récap lue d'un bloc |
| #84 | Tests de bout en bout Playwright en CI (`e2e/`, paquet séparé) : deux invités, commande en direct, coupure du WebSocket puis retour, récap copié. Contre-épreuve faite |
| #86 | « Ajouter » du premier toucher (`keyboardShouldPersistTaps="handled"`) |
| #87 | La carte de confirmation défile à l'écran (soirée, groupe) |
| #88 à #91 | Nouveaux textes, voix « pote qui organise » : plus de genre supposé, « Terminer le vote », erreurs « ce qui n'a pas marché + quoi faire », notifications (`notify-vote` redéployée) |
| #92 | README à jour (soirées, invités, choix techniques) avec captures actuelles, photo floutée |
| #93 | Nom de soirée en `placeholder`, plus à effacer |
| #80 | Journal du build `63ec05ef` |

**Décisions du jour**
- **Pas d'image pour le récap** (ni carte story) : une image perd le lien cliquable, or le récap sert à faire venir les retardataires (feu vert V1). Texte gardé. Spec : https://claude.ai/artifact/Q84DB4DTzw8NTHwoUEQKa7
- **Voix de l'app : « pote qui organise »** (tutoiement, phrases courtes, complicité sur les moments forts seulement, aucune exclamation sur une erreur, pas d'emoji dans l'app).
- Badge « invité » et bouton « C'est décidé » gardés tels quels.

**Pièges trouvés le 2026-11-24**
- **Le `.gitignore` racine compte dans l'empreinte runtime** : le modifier coupe les APK des mises à jour EAS. Les sorties de `e2e/` sont ignorées depuis `e2e/.gitignore`. Le `package.json` racine aussi : Playwright vit dans `e2e/package.json`.
- **PR empilée** : rebasculer la PR du dessus sur `main` *avant* de merger celle du dessous avec `--delete-branch`, sinon GitHub la ferme (#83 rouverte en recréant la branche de base). `gh pr edit --base` plante (Projects classic) : passer par `gh api -X PATCH …/pulls/N -f base=main`.
- **CI rouge « port 54322 already in use »** : incident de la machine GitHub, pas le code. `gh run rerun <id> --failed`.
- **Le dépôt exige des branches à jour** : après chaque merge, `gh api -X PUT …/pulls/N/update-branch`, attendre la CI, puis merger.
- **Contre-épreuve incomplète** : l'écran de la soirée a deux abonnements qui rechargent (soirée et votes du groupe) ; retirer un seul rattrapage ne casse pas le test.
- **Un test peut se tromper** : `"comptoir"` contient `"toi"` ; chercher le mot entier (`/\btoi\b/`).
- **Espaces insécables** autour des « » dans le code : un remplacement exact les rate ; vérifier « exactement une occurrence » avant de remplacer.
- **`ScrollView` en React Native 0.88** : composant fonction, la référence se type `ScrollViewInstance`.
- `routeWebSocket` de Playwright coupe le seul WebSocket Realtime (reste du réseau intact) ; l'option `trace` ne vaut que pour le contexte par défaut.

#### 📦 Build `63ec05ef` du 2026-11-23 : à installer sur les deux téléphones

- **Lot APK mergé** (#76 à #79, pile repliée par le haut : une seule CI), migration `profile_photo` en ligne, site publié avec `/.well-known/assetlinks.json` (validé par l'API Digital Asset Links de Google sur le domaine de production).
- **Build `63ec05ef` réussi** (commit `c21e6c9`, empreinte `bebbdad…`, 49 min de file et de build). APK : https://expo.dev/artifacts/eas/vyfuHSylw8oaAvQz00_x5Y3p7gIQaE7aKkX5eujuPfk.apk. Vérifié dans l'APK : même certificat que dans `assetlinks.json`, filtre `/rejoindre/`, permission caméra, pas de micro.
- **À tester après installation** (par-dessus, comptes gardés) : lien de soirée envoyé sur WhatsApp → l'app s'ouvre et on rejoint avec son compte ; vibrations (cocher, roulette, refus) ; photo prise, visible sur l'autre téléphone, puis retirée ; Mon compte affiche la version. Si un lien rouvre le navigateur : Réglages Android → Applications → On mange quoi ? → Ouvrir par défaut → liens vérifiés.
- Depuis le merge du lot, les mises à jour EAS n'atteignent plus l'ancien APK (`fc288ef…`).

#### 🚀 V1 lancée le 2026-11-23 : les soirées

- **Décision** : le feu vert ne bloque plus la suite (#70). Le projet sert d'abord à apprendre ; la mesure reste un indicateur.
- **Première fonctionnalité de la V1 : les soirées** (commande groupée + invités sans compte). Périmètre dans `CLAUDE.md` (section V1), étude : https://claude.ai/artifact/7GqZQEu78cCoVNV2refUQ7. Première version de l'étude fausse (j'avais compris « des invités qui votent ») : refaite après ma description d'une vraie soirée kebab.
- **5 PR prévues** : (1) base de données, (2) app web en ligne (EAS Hosting), (3) créer et rejoindre une soirée, (4) où on mange puis la commande, (5) le lien ouvre l'app (avec le lot APK : photo de profil, haptique, #44). L'APK attend plusieurs fonctionnalités.
- **PR 1 (`feat/soirees-base`)** : migration `soirees`, 23 tests d'intégration, contre-épreuve faite. **Mise en ligne, dans l'ordre** : `npm run db:push` (la migration bloque les anonymes), **puis seulement** activer la connexion anonyme dans le tableau de bord (Authentication → Sign In / Providers → « Allow anonymous sign-ins »). Dans l'autre ordre, un anonyme pourrait rejoindre un foyer avec un code. Rien ne presse : l'app n'utilise pas encore les soirées (activer avant la PR 3).
- **Mise en ligne de la PR 1 faite le 2026-11-23** : `db:push` lancé par moi (le garde-fou de Claude Code bloque toute écriture sur la base en ligne : `! npm run db:push` dans la conversation), vérifié en lecture (6 fonctions, tâche `purge-soirees`, foyers en `kind = 'foyer'`), puis connexion anonyme activée dans le tableau de bord (vérifié : `GET /auth/v1/settings` → `anonymous_users: true`).
- **PR 2 (`feat/app-web`)** : l'app faisait un **écran blanc sur le web** (`getLastNotificationResponse` n'existe pas dans un navigateur) → `src/lib/notifications.web.ts`. `public/index.html` (français, `noindex`, `no-referrer`), `public/robots.txt` (exploration autorisée pour que Google lise le `noindex`). Site : **`on-mange-quoi.expo.app`** (nom réservé définitivement par Expo). Lien profond vérifié sur un aperçu : `/rejoindre/<jeton>` sert l'app (200), pas de 404. Mise en ligne : `bash scripts/deploy-web.sh` (aperçu) ou `--prod`. Tester une page web sans téléphone : export, puis Chromium headless de Playwright (`~/.cache/ms-playwright/chromium_headless_shell-*/…/chrome-headless-shell --screenshot`).
- **PR 3 (`feat/soirees-ecrans`)** : créer une soirée (« Organiser une soirée » sur l'accueil, partage ouvert tout de suite), page du lien `/rejoindre/<jeton>` (aperçu sans compte, pseudo + avatar, ou un toucher avec un compte), écran de la soirée (étapes, « Où on mange ? » : lancer le vote ou choisir le resto, qui vient avec badge « invité », retirer quelqu'un, quitter, supprimer), carte de la soirée sur l'accueil. Maquette : https://claude.ai/artifact/KAEWkdv3HUimxHEDTWMf4a. Migration `soirees_preview_and_guests` (aperçu, `is_guest`, temps réel). **Ne pas publier de mise à jour EAS avant la PR 4** (la carte « Commande ouverte » annonce une liste qui n'existe pas encore). **Mise en ligne** : `! npm run db:push` (migration), puis `bash scripts/deploy-web.sh --prod`.
- **PR 4 (`feat/soirees-commande`)** : le vote d'une soirée parle de **restos** (`isSoiree` dans `fetchSession`, même texte avec « resto » à la place de « plat », deux mots masculins), et son résultat mène à « Écrire ma commande ». Commande (`src/components/soiree-order.tsx`) : ajouter une ligne (article, remarque), + / − / retirer, récap pour le comptoir (`summarizeOrder` : mêmes article et remarque additionnés, majuscules et espaces ignorés, remarque différente = ligne à part), « Pas encore commandé : … », « Partager le récap » (copie sur le web, partage sur téléphone : pas de presse-papiers natif sans APK), « Commande passée » (responsable, avec confirmation). Dossier `src/app/s/` renommé **`src/app/rejoindre/`** (URL `/rejoindre/<jeton>`) : un dossier d'une lettre ne disait rien à la lecture ; fait avant tout lien partagé. Parcours complet dans un navigateur, à deux en même temps : 16 vérifications vertes.
- **Piège PostgREST** : on n'embarque une table liée (`groups → order_items`) que s'il existe une clé étrangère directe ; `order_items` pointe vers `group_members`. Deuxième requête en parallèle (`Promise.all`).
- **Piège shell** : `pkill -f "motif"` tue aussi le shell dont la ligne de commande contient ce motif (code 144).
- **Mise en ligne des PR 3 et 4 faite le 2026-11-23** : migration `soirees_preview_and_guests` poussée (vérifiée en lecture), mise à jour EAS `60909dca` (« Soirées : … », runtime `fc288ef…`), site en production (`/rejoindre/<jeton>` vérifié sur la vraie base).
- **Premier retour d'usage des soirées (2026-11-23)** : (1) le partage ouvert d'office à la création n'est pas intuitif → « Créer la soirée » ouvre la soirée, carte « Invite tes amis » tant qu'on est seul ; (2) quelqu'un qui a déjà l'app → le code de la soirée (affiché, et dans le message partagé) dans « Rejoindre avec un code », qui mène à la soirée (migration `join_group_soirees`). Le lien qui ouvre l'app viendra avec l'APK (PR 5, App Links).
- **Lot APK (2026-11-23), en PR empilées, toutes en brouillon jusqu'au jour du build** : A App Links (`feat/app-links`, depuis `main`), B haptique, C photo de profil, D #44. Chaque PR part de la précédente et met à jour `.runtime-fingerprint` (cumulatif, pas de conflit). Le jour du build : merger dans l'ordre (GitHub rebranche la suivante sur `main`), publier les mises à jour EAS en attente **avant**, puis build, installation sur les deux téléphones, test complet.
- **App Links (PR A)** : `android.intentFilters` (https, `on-mange-quoi.expo.app`, `/rejoindre/`, `autoVerify`) et `public/.well-known/assetlinks.json` (paquet `com.bryanchn.onmangequoi`, empreinte SHA-256 du certificat EAS `BD:05:00:…:6A:B5`, lue dans l'APK `71c4ac98` : signature v2/v3 seulement, pas de `META-INF/*.RSA`, lue avec un petit script Python faute d'`apksigner`). Vérifié sur un aperçu : 200, `application/json`, sans redirection, et validé par l'API Digital Asset Links de Google. **Ne pas régénérer le keystore EAS** : l'empreinte changerait et les liens rouvriraient le navigateur. Le site de production doit servir ce fichier avant l'installation du nouvel APK (Android vérifie à l'installation).
- **Haptique (PR B, `feat/haptique`, empilée sur A)** : `expo-haptics`, `src/lib/haptics.ts` (4 fonctions : `hapticToggle`, `hapticTick`, `hapticConfirm`, `hapticReject`). Android : `performAndroidHapticsAsync` (réglage du téléphone respecté, pas de permission). Branché sur : cocher / décocher (avec la case optimiste), chaque cran de la roulette puis son arrêt, une clôture vue en direct, « Commande passée », toute action refusée. Rien sur le web.
- **Photo de profil (PR C, `feat/photo-profil`, empilée sur B)** : « Prendre une photo » et « Choisir dans la galerie » dans Mon compte (galerie seule sur le web), recadrage carré, réduction à 512 px en JPEG (`expo-image-picker`, `expo-image-manipulator`), stockage privé (voir `docs/schema.md`), `Avatar` affiche la photo par lien temporaire mis en cache (vidé à la déconnexion : téléphone partagé). Choisir un avatar dessiné retire la photo. Contre-épreuve faite sur la règle de lecture. Pour reporter `main` dans la pile : merger `main` dans A, puis A dans B, puis B dans C (pas de rebase, pas de force push) ; conflit du journal résolu à la main le 2026-11-23.
- **Dépendances (PR D, `chore/dependances`, empilée sur C, remplace #44)** : `npx expo install --fix` (correctifs du SDK 58 : Expo 58.0.26, React Native 0.88.1, Expo Router 58.0.32…) et `npm audit fix` sans `--force`. Restent 3 failles modérées dans l'outillage (`@expo/fingerprint`), acceptées comme dans #44. `expo-doctor` : 20/20. #44 refaite au sommet de la pile plutôt que rebasée (conflit sur un `package-lock.json` généré).
- **Navigation des invités** (`_layout.tsx`) : `isGuest = session.user.is_anonymous`. Membres seulement : accueil, groupes, compte, créer une soirée. Membres et invités : soirée et vote. Invité sans lien → `/guest`, qui le renvoie à sa soirée. `/rejoindre/[token]` sans garde, et **jamais démontée** pendant l'arrivée (`isJoinRoute`, dossier `src/app/rejoindre/`, renommé le 2026-11-23 : un dossier `s` ne disait rien à la lecture) : sinon la connexion anonyme remplace la navigation par l'écran de chargement et le pseudo tapé est perdu.
- **Pièges de la PR 3** : (1) `reload()` du profil lit la session courante, pas la closure (appelée juste après la connexion anonyme, elle aurait lu `userId = null`) ; (2) un module testé avec node ne doit pas importer `react-native` (`SyntaxError: Unexpected token 'typeof'`) : le partage est dans `share-soiree.ts` ; (3) routes typées locales : `.expo/types/router.d.ts` n'est régénéré que par `expo start` (la CI n'en a pas) ; (4) un test qui compte « les soirées de Bea » dépend des tests précédents : un compte neuf par test d'état global.
- **Test de bout en bout dans un navigateur** (hors dépôt, dossier temporaire) : export web pointé sur Supabase local (`EXPO_PUBLIC_SUPABASE_URL=…` devant `expo export`), petit serveur avec repli sur `index.html`, `playwright-core` + Chromium de `~/.cache/ms-playwright`. 11 vérifications du parcours invité, toutes vertes. À intégrer au dépôt un jour (backlog).
- **Piège pour la PR 3** : `fetchGroups` (`src/lib/groups.ts`) lit tous les groupes ; une soirée y apparaîtrait comme un foyer. Filtrer `kind = 'foyer'` dans la liste des groupes.
- **Piège Postgres** : un trigger `BEFORE` passe avant le `WITH CHECK` de la RLS. Un non-membre qui écrit une ligne est refusé par le verrou (`ordering_closed`, message neutre) avant la RLS.
- **Piège des tests** : `createUser` numérote ses emails ; en parallèle (`Promise.all`), deux comptes auraient le même email. Créer les comptes un par un.

#### 🟢 Point du lundi 2026-11-23

- **Feu vert, semaine 1 réussie** : semaine du 16 (partielle, 19 au 22) = **4 soirs sur 4** (votes clôturés les 19, 20, 21 et 22). Encore **2 semaines réussies de suite** (du 23/11 au 6/12) : feu vert au plus tôt le dimanche 6 décembre. Même requête chaque lundi (date de départ `2026-11-19`).
- **Rappel unique : pas encore de cas réel, mais pas de panne.** La tâche `pg_cron` `vote-reminders` tourne (393 exécutions réussies). Le 21/11 (lancé à 13 h 35), l'autre membre a proposé et voté à 14 h 01, avant l'heure du rappel ; les 20 et 22, le vote a été clos dans la minute. À observer encore.
- **Déconnexion et jeton push : vérifié.** `signOut()` (`src/lib/notifications.ts`) supprime le jeton *avant* de déconnecter (après, la RLS filtrerait la ligne sans erreur) ; la suppression du compte l'efface en cascade. Scénario SQL `test-push-tokens` n°11 et 13 OK ; en base, un seul jeton par membre.
- **Types régénérés** (`npm run db:types`) : la base locale était en retard de 2 migrations (`supabase migration up --local`, sans `reset`). Avatar et rappel identiques à la version écrite à la main ; ajout de `push_tickets` et `call_edge_function`, oubliés depuis le 17/11 (dans `public` mais fermés à l'app par `revoke` : types seulement, aucun accès). Le fichier est de nouveau 100 % généré. `tsc`, lint, 55 tests unitaires, 46 tests d'intégration, scénarios SQL : tout vert.
- **Piège** : avant `db:types`, toujours `supabase migration up --local`. Sinon on génère les types d'une base ancienne et le diff montre de fausses suppressions.

**Tâches restantes (sans nouvel APK)**

| # | Tâche | Détail |
| --- | --- | --- |
| 1 | Feu vert | Un vote **clôturé** chaque soir ; requête `private.feu_vert` les lundis 30/11 et 7/12. |
| 2 | Observer le rappel unique | Premier cas réel : un membre ne fait rien pendant 1 h après le lancement (avant 21 h). Vérifier `reminder_sent_at` et `net._http_response`. |
| 5 | Test avec 3 à 5 proches | Groupe « Test » (jamais « Maison »), test des 5 secondes + 6 tâches (lancer, proposer, voter, décider, roulette, changer d'avatar), ne pas aider, noter ; corriger ce qui bloque au moins 2 personnes. Puis un **test en temps réel à plusieurs**. |
| 6 | Captures du README | Elles montrent l'ancien design (avant la carte signature et les avatars) : c'est la première chose que voit un recruteur. |
| 7 | Politique de confidentialité | ✅ Rédigée le 2026-11-23 (`docs/politique-de-confidentialite.md`), liens dans Mon compte et sur l'écran de connexion (`Linking`, sans APK). Reste avant les stores : vider le dossier « Envoyés » de `omq.app@gmail.com` (il garde chaque adresse et chaque code) ou passer à un service d'envoi transactionnel (backlog) ; ajouter le nom du responsable (exigé par le RGPD ; retiré pour l'instant, il sera de toute façon affiché sur la fiche du store) ; relire la politique à chaque nouvelle donnée (photo de profil : Storage, à ajouter au tableau). |
| 8 | Réglage des notifications | Au backlog « avant les stores » (tout couper / groupe par groupe) ; à avancer si le besoin revient. |

**Prochain build (APK) : à mettre en place après le feu vert, en un seul APK**

Tout ce qui change l'empreinte runtime est regroupé pour ne réinstaller qu'une fois sur les deux téléphones.

| Contenu | Pourquoi un APK | À prévoir |
| --- | --- | --- |
| **#44** `npm audit fix` + `expo install --fix` | Empreinte `fc288ef…` → `5615415…` | Déjà prête en brouillon. |
| **Retours haptiques** (`expo-haptics`) | Module natif | 4 moments seulement (étude du 20/11) : cocher / décocher (`TOGGLE_ON` / `TOGGLE_OFF`), roulette (petit clic par plat, puis succès), résultat (`CONFIRM`), action refusée (`REJECT`). `performAndroidHapticsAsync` sur Android (respecte le réglage du téléphone, pas de permission `VIBRATE`). Même image que le visuel, jamais seul. |
| **Photo de profil perso** (`expo-image-picker`, et redimensionnement) | Module natif | Supabase Storage : bucket privé, chacun écrit sa photo, les membres de ses groupes la lisent (RLS). Colonne `profiles.avatar_url` (ou équivalent) à côté de `avatar`. Taille limitée côté serveur, image réduite avant envoi. Photo supprimée avec le compte (exigé par Apple, RGPD). Case « Photo » déjà réservée dans le sélecteur. |

Marche à suivre du build :
1. Une branche par sujet, mergées **ensemble** le jour du build : après le merge d'une PR qui change l'empreinte, une mise à jour EAS publiée depuis `main` n'atteint plus les APK installés.
2. Dans la PR : mettre à jour `.runtime-fingerprint` (la CI compare via `scripts/check-fingerprint.sh`).
3. `npx --yes eas-cli build:list --limit 3 --non-interactive` (aucun build en cours), puis `npx --yes eas-cli build -p android --profile preview --non-interactive --no-wait`. File d'attente parfois > 4 h sur le plan gratuit.
4. Installer l'APK sur les **deux** téléphones (par-dessus, comptes gardés), puis tester : parcours complet, notifications (lancement, rappel, résultat), haptique, photo, mises à jour (Mon compte affiche la version).


État au 2026-11-20 (fin de journée), à lire avant tout le reste.

- 🟢 **Feu vert** (départ 2026-11-19) : le 19 compte (vote clôturé à 19 h 51 ; ceux du matin et de midi étaient des tests de la roulette). Semaine partielle du 19 au 22 : il faut 4 soirs, donc un vote **clôturé** chaque soir jusqu'à dimanche. ⚠️ **Le rappel unique est en ligne depuis le 2026-11-20 vers 11 h 40** : il peut faire monter la mesure, en tenir compte en lisant les semaines.
- **Livré le 2026-11-20, tout publié par mise à jour EAS (runtime `fc288ef…`, aucun APK)** :
  - #54 : quand tout le monde a voté, « à toi de clôturer ! » / « Camille peut clôturer ».
  - #55 : **vote optimiste** (`useOptimistic`) : la case se coche au toucher, file d'envoi `createSerialQueue` pour garder l'ordre des touchers. Tests : contre-épreuve sans file (état faux), touchers rapides sur la vraie base (CI).
  - #56 et #57 : **design « carte signature »** (maquette validée : https://claude.ai/artifact/PnYH5QfGK8mWswvxy9zo9X). Clair : chat crème sur tomate (icône « inverse ») ; sombre : chat corail sur `chipBg` (icône « nuit »), palette sombre inchangée. Tokens `signature*` dans les deux palettes (le type commun impose le sombre). Le chat : deux SVG fixes avec `expo-image` (pas de `react-native-svg`, qui demanderait un APK). Écran du vote : avatars des votants, le bouton principal suit l'étape (« Proposer » tant qu'on attend, « Clôturer » quand tout le monde a voté). Groupe : code d'invitation dans une ligne, quitter et supprimer en liens discrets.
  - #58 : suivi des mises à jour : bandeau « Téléchargement… » / « Redémarrer » sur l'accueil, version qui tourne dans Mon compte, vérification au retour au premier plan.
  - #59 : « C'est décidé » et « Bon appétit ! » partout, notification comprise (`notify-vote` **redéployée** le 20/11, répond toujours `401` sans secret).
  - #60 : **mises à jour sans intervention** : au retour dans l'app après ≥ 10 min d'absence, si une mise à jour est déjà téléchargée, rechargement immédiat ; sinon vérification et bandeau « Redémarrer ». Jamais de rechargement en arrière-plan (expérimental chez Expo) ni en plein geste. Puis « L'app vient d'être mise à jour », une fois (identifiant annoncé dans AsyncStorage). `useEffectEvent` pour lire « mise à jour téléchargée ? » depuis l'écouteur `AppState`. Modèle : CodePush `ON_NEXT_RESUME`, Google Play « flexible ». **Vérifié sur téléphone** : la mise à jour des avatars s'est appliquée seule (Mon compte : « Mise à jour du 20/11 à 13:46 »).
  - #62 : **animations légères** (`src/lib/motion.ts`) : coche 150 ms, compteur en fondu, plat ajouté ou retiré en fondu (rien au chargement : `LayoutAnimationConfig skipEntering`), avatar qui se remplit. `transform`, opacité et couleurs seulement ; « réduire les animations » garde fondus et couleurs.
  - #64 : **rappel unique** (validé et ajouté au MVP le 2026-11-20, CLAUDE.md point 7) : migration `vote_reminders` (`reminder_sent_at`, `send_vote_reminders(reference_time)`, tâche `pg_cron` `vote-reminders` toutes les 10 min), `notify-vote` événement `reminder` (relit qui n'a ni proposé ni voté, jamais l'organisateur). Fenêtre 1 à 3 h après le lancement, 10 h à 21 h (Paris), une seule fois (marque + appel dans la même transaction). Mis en ligne dans l'ordre : fonction d'abord, migration ensuite (sinon un rappel marqué mais refusé par l'ancienne fonction serait perdu). Vérifié en base : tâche active, `service_role` seul autorisé.
  - #65 et #66 : **avatars prédéfinis** (ajoutés au MVP le 2026-11-20, CLAUDE.md point 8 ; maquette : https://claude.ai/artifact/SPMHDVTEdmRc8syXJU7EFy) : chat, spaghetti, pizza, burger, avocat, ramen ou l'initiale. Migration `profile_avatar` : `profiles.avatar` en liste fermée (`check`), `grant update (avatar)`, RLS sur son propre profil. SVG dans `assets/images/avatars`, identiques en clair et en sombre. Membre attendu : dessin estompé en pointillé. Mis en ligne dans l'ordre : migration d'abord, mise à jour EAS ensuite (sinon l'app lirait une colonne absente). #66 : alignement de la dernière ligne du sélecteur (`flex-start` au lieu de `space-between`).
  - #61, #63 : journal ; réglage des notifications au backlog.
- **Ouvert** : seulement #44 (attend le feu vert). Dernière mise à jour publiée : `6a08ca13` (alignement des avatars).
- **À faire avec Docker Desktop lancé** : `npm run db:types` pour régénérer `src/lib/database.types.ts`, complété **à la main** pour #64 et #65 (Docker arrêté) ; le diff doit être nul. En profiter pour `npm run db:test`. Constat : les scénarios SQL de `supabase/scripts/` ne tournent pas dans la CI (ils affichent « attendu : X », sans échec automatique) ; les nouvelles fonctions SQL sont donc testées en intégration (`tests/integration/`), qui tourne en CI.
- **Études du jour** : design et prise en main (https://claude.ai/artifact/QtnjnomscochHuCVNtPWYM) : haptique oui mais sur 4 moments (cocher, roulette, résultat, refus), `expo-haptics` = APK, à regrouper avec #44 ; « simple à comprendre ? » ne se sait qu'en testant avec 3 à 5 proches, dans un **groupe de test** (jamais « Maison », qui compte dans le feu vert).
- **Retour d'usage du 2026-11-20** : « elle ajoute des plats, aucune notification ». Pas un bug : seuls le lancement et la clôture notifient (vérifié en base : `notify-vote` a envoyé `sent 1` à 8 h 16, reçu confirmé par `push-receipts`). Décision : **pas de notification pour les plats**. Rappel unique : validé puis livré (#64).
- **Autres retours d'usage du 2026-11-20** : pouvoir couper les notifications, pour tous les groupes ou groupe par groupe (au backlog, « avant les stores » ; à avancer si le besoin revient) ; photo de profil perso (avec le prochain APK, `expo-image-picker`) ; faire un **test en temps réel avec plusieurs utilisateurs** (en plus du test avec 3 à 5 proches, déroulé détaillé dans la conversation du 20/11 : test des 5 secondes, 6 tâches, ne pas aider, noter, corriger ce qui bloque au moins 2 personnes).
- **Pièges trouvés le 2026-11-20** :
  - **Décocher après la clôture ne renvoie pas d'erreur** : la politique RLS de suppression filtre `status = 'open'`, le `DELETE` touche 0 ligne et le trigger `lock_session_of_vote` (par ligne) ne se déclenche pas. Le vote reste figé (correct) ; cocher, lui, renvoie `session_closed`. Test d'intégration à jour.
  - **Mise à jour EAS « qui ne passe pas »** : canal, runtime, manifeste et les 58 fichiers vérifiés côté serveur (les fichiers exigent les en-têtes `assetRequestHeaders` du manifeste : un `curl` sans eux reçoit 403, ce n'est pas une panne). Le téléphone a fini par l'appliquer. Depuis #58, Mon compte dit quelle version tourne : regarder là d'abord.
  - Un mail « CI failed » peut viser une branche déjà corrigée : vérifier la branche et l'heure (`gh run list`) avant de s'inquiéter.
- **Contrôle fait** : `push_tickets` vidée par `push-receipts` (ticket du 20/11 8 h 16 traité à 9 h). Reste : la déconnexion supprime-t-elle le jeton de `push_tokens` ?
- **Prochaine étape** :
  1. Ce soir et chaque soir jusqu'à dimanche : un vote **clôturé** (feu vert) ; observer le premier rappel réel (un membre qui ne fait rien pendant 1 h, avant 21 h).
  2. Test avec 3 à 5 proches, puis test en temps réel à plusieurs (groupe « Test », jamais « Maison »).
  3. Captures du README (ancien design visible par les recruteurs), politique de confidentialité (avant les stores).
  4. Après le feu vert : **un seul APK** pour la photo de profil, l'haptique (4 moments) et #44.
  - Décision tranchée : couleurs d'avatar → remplacées par le choix de l'utilisateur (#65).

État au 2026-11-19 (historique).

- ✅ **Test à deux réussi le 2026-11-18** (APK `71c4ac98` sur les deux téléphones) : le lancement d'un vote notifie l'autre membre, toucher la notification ouvre le vote, la clôture envoie « C'est réglé : … » aux deux. Le correctif de #34 est confirmé à deux (l'écran du groupe passe à « Voter » puis à « Dernier vote » sans recharger). Points 3 et 4 de la liste ci-dessous : faits.
- 🟢 **Feu vert démarré : date de départ = 2026-11-19** (lendemain du test). Requête à lancer chaque semaine :
  `select f.* from public.groups g, private.feu_vert(g.id, '2026-11-19') f where g.name = 'Maison' order by f.semaine;`
  Première semaine partielle (jeudi 19 au dimanche 22, 4 soirs possibles) : elle compte si elle atteint 4 soirs, sans casser la série si elle échoue. But : 3 semaines réussies de suite.
- **Encore à contrôler une fois** (non vérifié pendant le test) : `push_tickets` vidée par `push-receipts` dans l'heure, logs des fonctions sans erreur, et déconnexion → le jeton disparaît de `push_tokens`.
- **Fait le 2026-11-19** : README réécrit pour un lecteur extérieur (#42 : architecture, choix techniques, tests, démarche produit ; emplacement des captures prévu en commentaire) ; formatage de 3 fichiers oubliés le 17/11 (#43) ; **CI GitHub Actions** (`.github/workflows/ci.yml` : `tsc`, lint, `format:check`, `npm test` à chaque PR et push sur `main`, vérifiée dans un clone propre).
- ⏸️ **PR #44 en brouillon, à merger seulement après le feu vert** : `npm audit fix` (sans `--force`, qui rétrograderait Expo en 52) + `npx expo install --fix`. 15 → 3 failles (toutes dans l'outillage, aucune dans l'APK ; les 3 restantes, `@expo/fingerprint`, sont acceptées). L'empreinte passe de `fc288ef…` à `5615415…` : **nouvel APK obligatoire**, et après le merge une mise à jour EAS publiée depuis `main` n'atteindrait plus les APK installés. Au merge : rebuild, installation sur les deux téléphones, test des parcours et des notifications.
- **Captures du README** (`docs/captures/`, 2026-11-19) : barre d'état retirée, pseudo de ma compagne effacé (dépôt public). Elles viennent d'un **vote de test clôturé le 19/11 à 7 h 40** : sans incidence si un vrai vote est clôturé le soir même (`feu_vert` compte des jours distincts), sinon retirer ce jour du décompte.
- **Tests d'intégration de `votes.ts`** (`bash tests/integration/run.sh`, Supabase local démarré) : 17 cas sur le vrai code de l'app, la vraie RLS et les vraies fonctions SQL. `tests/integration/register.ts` remplace `src/lib/supabase.ts` (React Native) par un client local et résout les imports sans extension ; les comptes de test sont créés puis supprimés à chaque exécution. Contre-épreuve faite : en cassant `closeSession`, le bon test échoue. Dans la CI depuis le 2026-11-19 : job `integration` (`supabase start` sans les services inutiles, puis `bash tests/integration/run.sh`).
- **Mode de travail depuis le 2026-11-19** : je ne code plus moi-même, je relis et je valide les PR.
- ⚠️ **Piège de l'empreinte (2026-11-19)** : Expo compte les `scripts` de `package.json` dans l'empreinte runtime. Le script `test:db` ajouté par #47 l'avait fait passer de `fc288ef…` à `20fd6ce…` : une mise à jour publiée depuis `main` n'aurait plus atteint les téléphones (rien n'a été publié entre-temps). Corrigé : commande déplacée dans `tests/integration/run.sh`, et la CI compare l'empreinte à `.runtime-fingerprint` (`scripts/check-fingerprint.sh`). Changer l'empreinte devient une décision explicite : mettre à jour ce fichier dans la PR (ex. #44), puis rebuild et réinstaller.
- **Égalité toujours tirée au sort** (retour d'usage du 2026-11-19 : « Choisir moi-même » était vécu comme un passage en force). Migration `20261119120000_tie_always_draw` : `close_session` tire au sort dès qu'il y a égalité et refuse `organisateur` ; même signature, donc les APK installés ne cassent pas. App : plus d'écran « Comment départager ? », la confirmation annonce la roulette. **En ligne et testé le 2026-11-19** (#50) : `db:push` (vérifié en base : nouvelle `close_session`), puis mise à jour EAS `c8a56c8d` sur `preview` (runtime `fc288ef…`). Testé sur téléphone : la roulette se lance d'elle-même à la clôture d'une égalité. Rappel : la mise à jour est téléchargée au lancement et appliquée au lancement suivant (fermer complètement l'app, puis rouvrir).
- **Tests d'intégration des groupes et du compte** (2026-11-19) : `groups.test.ts` (14 cas : rejoindre, code invalide, non-membre, aperçu du départ, quitter en membre / owner / seul, suppression owner seulement avec cascade) et `account.test.ts` (4 cas : aperçu, transfert de couronne, groupe solo supprimé, déconnexion, plats sans vote retirés, plats votés gardés sans auteur, vote organisé clôturable par l'owner, gagnant d'un vote clos conservé). 34 cas au total, contre-épreuve faite. Ces parcours n'avaient jamais été testés avec de vrais comptes.
- **Étude : comment les apps de vote de groupe terminent un vote** (2026-11-19), page https://claude.ai/artifact/LkjdG2ASZgWi3EkFYtxXud. Quatre familles : clôture manuelle (Doodle, Discord, Polly), échéance fixée au départ (WhatsApp, Telegram, Discord : le standard), fin quand tout le monde a voté (JustPick, seulement avec un vote par personne et une liste figée), accord unanime façon swipe (Where2Eat, Unforkd). Aucune app ne ferme seule un vote à choix multiples et propositions ouvertes : la piste « J'ai fini » est bien écartée. Notre roulette en cas d'égalité est aussi celle de Dinner Winner et Sorted. Peu d'avis utilisateurs exploitables (apps récentes).
  Recommandation : (1) MVP : afficher la participation et mettre « Clôturer » en avant, sans notification ni remise à zéro. **Vérifié dans le code le 2026-11-20 : c'était déjà fait** (« 2 sur 3 ont voté · Léa n'a pas encore voté » sur le vote et l'accueil, « Clôturer » en bouton principal dès le premier plat ; l'étude avait été rédigée sans relire l'écran). Seul manque traité dans #54 : quand tout le monde a voté, dire qui peut clôturer ; (2) V1 : heure limite optionnelle au lancement, clôture par `pg_cron` (version privée de `close_session`, qui exige aujourd'hui un utilisateur connecté) ; (3) écartés : clôture auto quand tous ont voté, « J'ai fini », swipe.
- **Prochaine étape** : utiliser l'app chaque soir et noter les retours d'usage ; pendant ce temps, les petites tâches (point 7) et la politique de confidentialité (point 5). On ne passe pas à la V1 avant le feu vert.

Historique du 2026-11-18 (après-midi) :

- **#39 mergée, build `71c4ac98` réussi** (commit `814f57c`, empreinte `fc288ef…` = celle du PC : le `.fingerprintignore` marche aussi sur EAS). APK : https://expo.dev/artifacts/eas/mmDEOA-J3nmH5yvQOi4dbfdKh7Lw77ZvrafhqugnRSY.apk. **Installé sur mon téléphone**, pas encore sur celui de ma compagne : le test des notifications à deux (point 3 ci-dessous) attend ça.
- **Mesure du feu vert en ligne** (#40 mergée, `db:push` fait le 2026-11-18, vérifiée en lecture) : `private.feu_vert(groupe, date_de_départ)`, une ligne par semaine (`soirs`, `reussie`), semaines vides à 0. Testée en local (7 cas, tous les autres tests verts). Le groupe du foyer s'appelle **« Maison »** (pas « Famille »). Dans l'éditeur SQL du tableau de bord :
  `select f.* from public.groups g, private.feu_vert(g.id, '<date de départ>') f where g.name = 'Maison' order by f.semaine;`
  La série de 3 semaines se lit à l'œil. Les 14 votes clôturés actuels sont surtout des tests : **date de départ = le lendemain du test des notifications à deux**.
- ~~Prochaine étape : installer l'APK sur le téléphone de ma compagne, faire le test à deux, puis fixer la date de départ.~~ Fait (voir plus haut).
- Idées du 2026-11-18 mises au backlog : clôture quand tout le monde a voté (V1), récompenses d'usage (après le feu vert : les afficher fausserait la mesure).
- Pour relancer un build plus tard, la marche à suivre :
  - `npx --yes eas-cli build:list --limit 3 --non-interactive` : aucun build `in queue` ou `in progress`, sinon ne pas en relancer un.
  - `npx --yes eas-cli build -p android --profile preview --non-interactive --no-wait` : la commande rend la main et donne le lien du build.
  - Suivre avec `npx --yes eas-cli build:view <id>` (`Status` : `in queue` → `in progress` → `finished` ou `errored`). Sur le plan gratuit, l'attente en file peut dépasser 4 h.
  - Si `errored` : `build:view <id> --json` donne `error.message` et `logFiles` ; le log se télécharge avec `curl --compressed` (NDJSON, une phase par ligne).
  - `finished` : `Application Archive URL` = lien de l'APK à installer sur les deux téléphones.
- **Serveur des notifications : en ligne et vérifié**, rien à refaire (détail plus bas, « Mise en ligne du 2026-11-17 »). Projet Supabase `usgynyrhkbipekqrlkgv`, fonctions `https://usgynyrhkbipekqrlkgv.supabase.co/functions/v1/notify-vote` et `/push-receipts`. Le secret n'est écrit nulle part : pour le changer, en régénérer un et mettre à jour **les deux côtés** (`supabase secrets set EDGE_FUNCTIONS_SECRET=…` et `vault.update_secret` sur `edge_functions_secret`).
- **Firebase** : projet `on-mange-quoi-5dd2a` (compte `omq.app@gmail.com`, plan Spark). **EAS** : clé FCM V1 dans Credentials (ne pas toucher au keystore), variable `GOOGLE_SERVICES_JSON` (File, Secret, preview).
- **Doc de review des notifications** (flux, code commenté, critique, questions) : https://claude.ai/artifact/9CpD3KvFxSG7ZStGkQx4fU
- **Façon de travailler retenue le 2026-11-17** : ce qu'une review relève se corrige avant le merge, avec un regard de maintenance à long terme ; les vraies nouvelles fonctionnalités vont au backlog (périmètre strict du MVP).


Session du 2026-11-17 (suite le 2026-11-18) : **#35 à #38 mergées**. **Le serveur des notifications est en ligne et vérifié** ; le nouvel APK a **échoué** au build (empreinte différente entre le PC et EAS), corrigé par `.fingerprintignore` sur `fix/empreinte-build-eas`. Toujours vérifier `gh pr list` **et `eas build:list`** en début de session.

**À faire en premier, dans l'ordre :**
1. **Merger la PR de `fix/empreinte-build-eas`** (`.fingerprintignore` + ce journal), puis **relancer le build** depuis `main` : `npx --yes eas-cli build:list` (aucun build en cours), puis `npx --yes eas-cli build -p android --profile preview`. EAS envoie le projet depuis Git : un fichier non commité ne part pas au build.
2. **Installer le nouvel APK sur les deux téléphones** (par-dessus, comptes gardés). Obligatoire : `expo-notifications` et Firebase sont natifs, l'APK `0337cc07` ne peut pas les recevoir par EAS Update. Vérifier la petite icône (chat) dans la barre d'état.
3. **Test à deux** : accepter la permission au lancement ; A lance un vote → B est notifié (app ouverte, en arrière-plan, fermée, téléphone verrouillé) ; toucher la notification ouvre le vote ; clôture → les deux reçoivent « C'est réglé : … ». Contrôler `push_tokens` (deux lignes), `push_tickets` (vidée par `push-receipts` dans l'heure) et les logs des fonctions (tableau de bord → Edge Functions → Logs). Déconnexion → le jeton disparaît de la table.
4. **Tester le correctif de #34 à deux** (reporté : un seul téléphone le 2026-11-17) : A reste sur l'écran du groupe, B lance un vote → A passe à « Voter » ; B clôture → A voit « Dernier vote ».
5. Politique de confidentialité : mentionner les notifications (avant les stores).
6. 🟢 **Démarrer le feu vert** une fois les notifications installées. Règles tranchées le 2026-11-13 : un soir compte si un vote est **clôturé** ce jour-là dans le groupe du foyer ; jour en `Europe/Paris` ; semaine du lundi au dimanche ; votes de test exclus ; on commence le jour même, et la première semaine (partielle) compte si elle atteint 4 soirs, sans casser la série si elle échoue. Requête écrite et en ligne : `private.feu_vert` (voir plus haut). Le feu vert est **ma mesure**, pas un écran de l'app (l'écran « Cette semaine » reste hors MVP).
7. Petites tâches : retours d'usage notés au fil des soirs ; ~~`npm audit` avec la montée d'Expo~~ (PR #44, après le feu vert) ; captures d'écran pour le README ; revoir le design en mode clair ; tests reportés (« Mon compte » et suppression avec un compte de test, choix du nom avec un nouveau compte, vote après clôture avec le temps réel coupé).

Mise en ligne du 2026-11-17 (après le merge de #38) :
- `db:push` : `notify_vote_sessions` et `push_receipts` appliquées en ligne.
- Fonctions `notify-vote` et `push-receipts` déployées ; sans secret, elles répondent `401` (notre code, pas la passerelle : `verify_jwt = false` bien pris en compte).
- `EDGE_FUNCTIONS_SECRET` (fonctions) et Vault (`edge_functions_url`, `edge_functions_secret`, par `supabase db query --linked`) : secret généré dans une variable du terminal, jamais affiché ni écrit dans le dépôt. `supabase secrets list` montre une empreinte SHA-256, pas la valeur. Tâche `pg_cron` `push-receipts` planifiée (`*/30 * * * *`).
- **Chaîne vérifiée en ligne** : la base a appelé `push-receipts` via `call_edge_function` avec le secret de Vault → `200`. Les deux secrets correspondent.
- Tant que l'ancien APK est installé, aucun jeton n'est enregistré : la fonction tourne mais n'envoie rien, le vote marche comme avant.

**Build `aab14636` échoué** (commit `659ba50`, plus de 4 h en file d'attente sur le plan gratuit, échec à 21 h 20) à l'étape « Configure expo-updates » : `Runtime version mismatch` (PC `fc288ef…`, EAS `73da2f7…`). Cause : `app.config.ts` déclare `googleServicesFile` ; sur EAS, la variable File `GOOGLE_SERVICES_JSON` existe (`../eas-environment-secrets/…`) et le fichier entre dans l'empreinte, alors qu'il est absent du PC (variable Secret, jamais envoyée en local). Le garde-fou de la politique `fingerprint` a arrêté le build au lieu de livrer un APK incompatible avec les mises à jour. Correctif : `.fingerprintignore` avec `**/eas-environment-secrets/**`. Vérifié en simulant le dossier d'EAS à côté du projet : sans ignore → `bc0e029…` (le problème est reproduit) ; avec → `fc288ef…`, comme le PC. Le motif `**/` couvre aussi le chemin en `../`. Le second écart du diff (dossier `android` généré au build) a un `hash` nul et ne compte pas.

Fait le 2026-11-17 :
- **Firebase** : projet `on-mange-quoi-5dd2a` (plan Spark, sans Analytics), app Android `com.bryanchn.onmangequoi`. **EAS** : clé FCM V1 dans Credentials, `GOOGLE_SERVICES_JSON` (File, Secret, preview). Fichiers supprimés du PC, ignorés par Git.
- **#37** testée (13 cas), regex du jeton élargie à `ExpoPushToken[…]` (second préfixe accepté par `expo-server-sdk`), types régénérés, mergée et poussée en ligne.
- **App** (PR #38) : `expo-notifications`, `app.config.ts` qui lit `GOOGLE_SERVICES_JSON` ; permission demandée une fois le profil chargé (pas si `canAskAgain` est faux) ; jeton ré-enregistré à chaque lancement ; `signOut()` unique qui supprime le jeton **avant** la déconnexion et déconnecte même si la suppression échoue ; toucher une notification ouvre `/session/[id]` (identifiant validé avant de naviguer).
- **Serveur** (PR #38) : trigger `notify_vote_session` (`INSERT`, et `UPDATE` open → closed) → `pg_net` → Edge Function `notify-vote` (secret partagé en en-tête, comparé en temps constant ; relit la session avec la clé `service_role` ; lancement aux autres membres, résultat à tous ; jetons `DeviceNotRegistered` supprimés). URL et secret dans Vault : sans eux, le trigger ne fait rien.
- **Après la review** (même PR) : reçus d'Expo suivis (`push_tickets` + `push-receipts` toutes les 30 min par `pg_cron`) ; erreurs renvoyées en `internal_error`, détail dans les logs ; code commun des fonctions dans `_shared` (`call_edge_function` et une seule paire de secrets Vault pour toutes les fonctions internes) ; icône de notification dédiée (96 px, le chat occupait 47 % de l'ancienne image) ; une notification touchée hors connexion est effacée au lieu d'ouvrir le vote à la reconnexion. Backlog : réglage des notifications par groupe, permission expliquée avant la fenêtre d'Android, limite d'envoi.
- Tests : 31 tests `node --test` (messages, tickets, reçus, lien de notification), `test-notify-vote.sql` (9 cas), et la chaîne complète en local avec `supabase functions serve` et de faux jetons : lancement `sent 1` (organisateur exclu), clôture `sent 2`, faux jetons supprimés, lancement déjà clôturé ignoré (`stale_event`) ; `push-receipts` purge un ticket de 25 h, interroge celui de 20 min, laisse le récent.

À consolider (2026-11-17) : l'empreinte runtime ne voit que ce qui existe là où elle est calculée (une variable Secret n'existe que sur EAS) ; pourquoi un cas témoin rend un test concluant ; pourquoi un trigger + `pg_net` plutôt qu'un appel depuis l'app (le serveur décide, la requête ne part qu'après `commit`) ; pourquoi l'Edge Function relit tout en base au lieu de croire le corps reçu ; comparaison en temps constant (attaque temporelle) ; tickets et reçus d'Expo, `pg_cron` ; config dynamique `app.config.ts` ; la priorité des opérateurs `||` et `->>` en SQL (piège rencontré dans les tests).

Session du 2026-11-13 (terminée, à distance depuis le téléphone) : **PR #34 mergée** (bug du libellé), **première mise à jour EAS Update publiée** (commit `d3f8a5a`, empreinte `6a8d16cd…`). **Notifications push entrées dans le MVP** (lancement + résultat d'un vote). #35, #36 et #37 ouvertes à la fin, mergées le 2026-11-17.

Fait le 2026-11-13 :
- **Bug « Lancer un vote » alors qu'un vote est ouvert** (PR #34) : l'écran du groupe ne se chargeait qu'au focus. Abonnement Realtime `subscribeToGroupSessions` (`INSERT` et `UPDATE` de `vote_sessions` filtrés sur `group_id`) ; `loadGroup` passe à « la dernière demande gagne » (`latestRequestRef`), l'ancien `isStale` par appel ne protégeant qu'au départ de l'écran. Libellé gardé : « Voter », comme sur l'accueil. Non reproduit sur deux téléphones avant le correctif (cause trouvée en lisant le code) : le test du point 2 le confirmera.
- Build en double (`060adca5`, même commit que `0337cc07`) lancé puis annulé, faute d'avoir listé les builds.
- `npm run update` échouait (`eas: Permission denied`, pas d'`eas-cli` dans le projet) : le script passe par `npx --yes eas-cli@latest`.
- **Notifications push dans le MVP** (PR #36) : au lancement d'un vote (les autres membres) et au résultat (tout le groupe). Raison : ma compagne travaille tard et ne savait pas qu'un vote était ouvert.
- **Table `push_tokens`** (PR #37, brouillon, non testée) : clé = jeton (plusieurs téléphones par membre), RLS lecture et suppression de ses jetons seulement, `register_push_token` en `security definer` (téléphone partagé), cascade à la suppression du compte.

À consolider (2026-11-13) : « la dernière demande gagne » avec `useRef` (pourquoi un `isStale` par appel ne suffit plus dès que le temps réel relance des chargements) : à refaire seul. Empreinte runtime : savoir prédire si un changement atteindra les APK installés. Supprimer le jeton **avant** `signOut()` : après, `auth.uid()` est nul et la RLS refuse en silence (la conséquence était trouvée, pas la cause). `security definer` pour franchir une règle de façon contrôlée.

Session du 2026-11-12 (terminée) : **PR #27 à #31 mergées**, aucune PR ouverte à la fin hormis celle de ce journal. Toujours vérifier `gh pr list` en début de session.

**Fin de session (vers 18 h 30) : l'app tourne à deux.** APK avec EAS Update installé sur mon Xiaomi et sur le téléphone de ma compagne ; elle a reçu son code (SMTP Gmail), créé son compte, rejoint notre groupe, et les votes passent en direct.

Sa liste « À faire en premier » est reprise et mise à jour dans la session du 2026-11-13 ci-dessus.

Fait le 2026-11-12 :
- **APK Android** (PR #28) : EAS Build, profil `preview`, identifiant `com.bryanchn.onmangequoi`, variables Supabase dans l'environnement EAS `preview` (le `.env` n'est pas envoyé au build), keystore gardé par EAS. Vérifié sur téléphone sans le PC.
- **Quitter / supprimer un groupe** (PR #29) : entré dans le MVP. Testé sur téléphone, sauf la transmission de la couronne (pas de 2e compte), couverte par les tests SQL (14 sur 14). `deleteGroup` traite « 0 ligne supprimée » comme un échec (RLS qui filtre sans erreur).
- **Refonte design** (PR #30, maquette https://claude.ai/artifact/YKPtzb7kcq25hqW4Uv16h8) : tokens (boutons en tomate foncée pour le contraste), composants `Card`, `Chip`, `Avatar`, `ListCard` / `ListRow`, accueil avec la carte « Ce soir » et le temps réel, vote, résultat, groupe, profil avec « Changer mon nom ». Écrite par Claude à ma demande, revue sur téléphone en **mode sombre** (deux passes de retours), revue du code avec un doc récap : https://claude.ai/artifact/FT2iBmXVv1GhuwSRnGiFaZ. **Pas encore vue en mode clair.**
- Après la revue du code : un seul module `src/lib/members.ts` (il y avait deux types `Member` et quatre copies de la mise en forme), `getUserId` dans `supabase.ts`, rechargements du temps réel regroupés (300 ms), types Node réservés aux tests (`tsconfig.test.json`).
- **Premiers tests automatisés de l'app** : `npm test` (16 cas, `node --test`).
- **EAS Update** (PR #31) : canal `preview`, politique runtime `fingerprint` (une mise à jour incompatible n'atteint pas les anciens APK au lieu de les faire planter), `npm run update`. APK `eef848d8` installé sur les deux téléphones. Première mise à jour de bout en bout **pas encore testée**.
- **Envoi des codes : SMTP Gmail** à la place de Resend (compte dédié `omq.app@gmail.com`, validation en deux étapes, mot de passe d'application dans Supabase uniquement). Testé : code reçu sur mon adresse (SPF et DKIM signés par gmail.com, boîte principale) et sur celle de ma compagne.
- **Icône et écran de démarrage** (PR #33, ouverte) : chat OMQ, icône adaptative dans la zone garantie d'Android, monochrome, écran de démarrage clair et sombre. Images du modèle Expo supprimées. Demande un nouvel APK.

Reportés le 2026-11-12 : barre d'onglets, « Cette semaine », squelettes de chargement, bandeau hors ligne, photo de profil (backlog), annuler un vote ouvert et vide (question posée, non tranchée), bouton rouge pâle en mode sombre (jugé correct pour l'instant). Retour design prévu plus tard. Test toujours reporté : vote après clôture avec le temps réel coupé (voir 2026-11-10).

Session du 2026-11-10 (terminée) : **PR #21 à #26 mergées**, aucune PR ouverte. Le journal du 2026-11-05 disait #21 à #23 mergées alors qu'elles étaient encore ouvertes : toujours vérifier `gh pr list` en début de session.

Tests sur téléphone : clôture, « Retour au groupe » et nom du groupe en titre du vote validés ; carte « Dernier vote » visible sur le groupe. **Bloqués jusqu'au domaine Resend** (impossible de créer un 2e compte, voir point 7) : tout « Mon compte » (annuler, mode avion, suppression avec un **compte de test** : succession et votes effacés) et choix du nom avec un nouveau compte. Logique de suppression testée en local (12 cas sur 12), donc mergée. **Encore à faire avec ton propre compte** : « Voir le résultat » depuis la carte « Dernier vote » ; **vote après clôture** : sur le web, F12 → Network request blocking → motif `*realtime*`, F5 (le temps réel est coupé), clôturer le vote sur le téléphone, puis cocher un plat sur le web → le résultat doit s'afficher, sans erreur réseau. Un bug trouvé = une branche `fix/`.

Prochaine étape : finir les deux tests ci-dessus, puis **décider du nom de domaine** (environ 10 €/an, seul vrai bloquant avant la famille), puis trancher l'ordre : design d'abord, ou domaine + APK d'abord (proposition au point 7).

Fait le 2026-11-10 :
- enquête sur un `500` à la connexion : passerelle (`unexpected_failure`) → service d'auth → **Resend `403`** : en mode test, seule l'adresse **exacte** du compte Resend passe. `bryan.chaine@gmail.com` (point) et `bryanchaine+test1@gmail.com` (alias) sont refusées, même si Gmail les livre dans la même boîte ;
- écran de connexion : `429` → « Attends une minute », sinon « Envoi impossible pour le moment », vraie erreur en `console.warn` si `__DEV__` (PR #24) ;
- nom du groupe en titre de l'écran du vote, lu avec la session ; d'abord avec `navigation.setOptions` dans un `useEffect`, remplacé par `<Stack.Screen options>` (plus d'effet) (PR #25) ;
- flèche de retour absente sur le web après un F5 (pile de navigation vide) : `unstable_settings.initialRouteName = "index"` place l'accueil dessous ; servira aussi aux liens partagés de la V1 (PR #26).

Fait le 2026-11-05 :
- **course corrigée** entre un vote et la clôture (reproduite avant correctif : Curry 2, Pizza 1, gagnant « Pizza imposée par l'organisateur ») : verrou `for share` posé par des triggers, `npm run db:test:race` la rejoue ;
- `vote_sessions` en temps réel ; écran du vote : clôturer, départager l'égalité (tirage ou choix), résultat, **roulette** sur tous les téléphones ;
- droits `insert` / `update` limités aux colonnes écrites par l'app (assignation de masse) ;
- « Mon compte » : déconnexion, suppression du compte avec ses conséquences annoncées ;
- « Retour au groupe » sur le résultat (`router.dismissTo`), écrit par Bryan ;
- `.vscode/settings.json` impose Prettier pour `.ts` et `.tsx` (un réglage utilisateur `[typescriptreact]` reformatait les écrans).

Fiche de révision (points bloquants, exercices) : page Claude « Fiche de révision — On mange quoi ? », https://claude.ai/artifact/2tbQiqNqqRLpXF1NrTCCoG

## 1. Où on en est

Ordre de construction (`CLAUDE.md`) :

| Étape | État |
| --- | --- |
| 1. Schéma SQL + RLS, testés | ✅ Terminé |
| 2. Logique de décision en SQL, testée | ✅ Terminé |
| 3. Écrans, testés sur téléphone | ✅ Fonctionnalités et design du MVP terminés (connexion, groupes, quitter / supprimer, vote, temps réel, clôture, profil). Restent : mode clair à revoir, tests à deux comptes, puis le feu vert |

**Ce qui marche aujourd'hui sur le téléphone (APK Android, sans le PC) :** connexion par code à 6 chiffres (seule mon adresse le reçoit tant que le SMTP Gmail n'est pas en place), choix du nom, accueil avec la carte « Ce soir » (vote en cours, plat décidé, rien de prévu) mise à jour en direct, groupes (créer, rejoindre, inviter, quitter, supprimer), vote (proposer, cocher, retirer, clôturer, égalité et roulette), résultat, profil (changer de nom, déconnexion, suppression du compte).

## 2. Ce qui a été fait

| PR | Contenu |
| --- | --- |
| #1 | Socle Expo, `.env` ignoré, `CLAUDE.md` |
| #2 | Règles du vote du MVP (roulette, égalité, clôture) |
| #3 | Schéma (6 tables) et RLS sur toutes les tables |
| #4 | Fonctions SQL : `create_group`, `join_group`, `regenerate_invite_code`, `get_session_result`, `close_session`, `leave_group`, `delete_account` |
| #5 | Client Supabase typé (`src/lib/supabase.ts`), projet Supabase de dev en ligne |
| #6 | Scripts npm (`dev`, `db:*`) |
| #7 | Charte OMQ (tokens, composants `Logo`, `PrimaryButton`, `TextField`), routes protégées |
| #8 | Correctif : l'app s'ouvrait sur l'écran du code (`redirectTo` explicite) |
| #9 | Palette sombre charbon, contour de champ accessible (≥ 3:1), logo nuit recoloré |
| #10 | Prettier comme formateur commun |
| #11 | **Connexion par code (OTP) de bout en bout**, testée sur téléphone |
| #12 | Journal de bord |
| #13 | Écran du code : renvoi avec compte à rebours, « Changer d'email », composant `TextButton` |
| #14 | Clavier : le champ reste visible sur Android (`behavior="padding"`, décalage de l'en-tête) |
| #15 | Écran « Choisis ton nom », chargement du profil et aiguillage du layout ; 5 tests sur 7 passés sur téléphone au merge, les 2 derniers validés le 2026-11-02 |
| #16 | Accueil avec la liste des groupes, créer, rejoindre avec un code, partager, `ErrorScreen` |
| #17 | Session de vote : lancer, proposer, cocher / décocher, retirer son plat ; « Voter » ou « Lancer un vote » sur le groupe. Review : `wantVote`, erreurs du champ séparées des erreurs d'action |
| #18 | Temps réel : votes, ajouts et retraits de plats visibles en direct ; réponses périmées ignorées ; web rendu dans le navigateur (`output: single`) |
| #19 | Clôture : verrou contre la course vote / clôture, départage de l'égalité, roulette, résultat, dernier vote sur le groupe |
| #20 | Droits par colonne : `insert` / `update` seulement sur les colonnes écrites par l'app (assignation de masse) |
| #21 | « Mon compte » : déconnexion, suppression du compte avec ses conséquences annoncées ; variante `danger` du bouton principal |
| #22 | Bouton « Retour au groupe » sur le résultat (`router.dismissTo`) |
| #23 | Prettier imposé pour `.ts` et `.tsx` dans `.vscode/settings.json` |
| #24 | Messages d'erreur de la connexion selon le statut, vraie erreur journalisée en dev |
| #25 | Nom du groupe dans l'en-tête de l'écran du vote, sans `useEffect` (`<Stack.Screen options>`) |
| #26 | Flèche de retour après une arrivée directe sur un écran (`initialRouteName`) |
| #27 | Journal du 2026-11-10 |
| #28 | APK Android avec EAS Build (profil `preview`, variables dans l'environnement EAS) |
| #29 | Quitter un groupe (couronne au plus ancien) ; l'owner peut le supprimer pour tous |
| #30 | Refonte design : tokens, composants partagés, accueil « Ce soir », vote, résultat, groupe, profil ; `members.ts` ; premiers tests de l'app (`npm test`) |
| #31 | EAS Update : canal `preview`, runtime `fingerprint`, `npm run update` |
| #32 | Journal du 2026-11-12 |
| #33 | Icône OMQ (adaptative, monochrome) et écran de démarrage clair et sombre |
| #34 | Écran du groupe : votes lancés ou clôturés suivis en direct (Realtime), « la dernière demande gagne » |

Base : 10 migrations dans `supabase/migrations/`, toutes appliquées en ligne, 70 scénarios de test dans `supabase/scripts/` (`npm run db:test`) et la course rejouable (`npm run db:test:race`).

Hors dépôt, sur le projet Supabase en ligne (fait à la main dans le tableau de bord) :
- code OTP à **6 chiffres** (8 par défaut sur les nouveaux projets) ;
- **SMTP Gmail** depuis le 2026-11-12 (`smtp.gmail.com:465`, compte `omq.app@gmail.com`, mot de passe d'application ; validation en deux étapes sur le compte). Avant : Resend, qui n'envoyait qu'à mon adresse faute de domaine. Avant les stores : vrai domaine et service d'envoi transactionnel ;
- modèles « Confirm sign up » et « Magic link or OTP » avec `{{ .Token }}`, dans la charte ;
- **EAS** (projet `@bryanchns-team/on-mange-quoi`) : variables `EXPO_PUBLIC_SUPABASE_URL` (en clair) et `EXPO_PUBLIC_SUPABASE_ANON_KEY` (sensible) dans l'environnement `preview` ; keystore Android ; canal et branche EAS Update `preview` ;
- compte fictif gardé pour les tests : « Testeur » (`00000000-0000-0000-0000-0000000000f1`), owner du groupe `TESTJOIN`. Pour le retirer : supprimer le groupe, puis l'utilisateur dans `auth.users`.

## 3. À faire, dans l'ordre

**Décision de Bryan (2026-11-02) : d'abord toutes les fonctionnalités du MVP, ensuite le design.** Tant qu'elles ne sont pas finies, les écrans restent fonctionnels et simples.

1. ~~**Session de vote**~~ : mergée (PR #17). Les scores viennent de la requête sur `proposals` ; `close_session` reste seul à calculer le gagnant.
2. ~~**Temps réel**~~ : terminé (PR depuis `feat/realtime`).
3. ~~**Clôture**~~ : mergée (PR #19), testée sur téléphone (vote après clôture et « Dernier vote » encore à confirmer). Test d'intégration de `votes.ts` sur la base locale : 20 cas sur 20 (script hors dépôt, à transformer en vrais tests automatisés).
   - ~~**Droits par colonne**~~ : mergé (PR #20). Règle pour toute nouvelle table ou colonne dans `docs/schema.md`.
   - **`npm audit`** : 11 failles (3 hautes : `node-forge`, `zod`), toutes dans l'outillage d'Expo (CLI, Metro, ESLint), pas dans l'app embarquée. `npm audit fix` monte Expo à 58.0.23 : à faire avec la mise à jour d'Expo, sur une branche `chore/` dédiée.
4. ~~**Suppression de compte**~~ : écran « Mon compte » (PR #21), testé en local (12 cas sur 12), à tester sur téléphone. Successeur automatique ; le choix du successeur est dans `docs/backlog.md`.
4 bis. ~~**Quitter / supprimer un groupe**~~ : mergé (PR #29). Décision de Bryan (2026-11-12) : indispensable, sans lui on reste coincé dans un groupe de test. Quitter : `leave_group` (couronne au membre le plus ancien, groupe supprimé si on est seul). Supprimer pour tous : owner seulement, politique RLS existante, cascade vérifiée en local, votes de sessions fermées compris (cas 12 à 14 de `test-leave-and-delete.sql`, 14 sur 14). Notification des membres : backlog.
5. ~~**Design de toute l'app**~~ : mergé (PR #30). Reste à revoir en **mode clair** ; retour design prévu plus tard. Navigation : pas d'onglets pour l'instant (l'avatar ouvre le profil), à reprendre en V1 avec l'onglet « Cuisine ».
6. ~~**Écran de connexion**~~ : PR #24 (`429` → attendre, sinon « Envoi impossible pour le moment », `console.warn` en dev).
7. ~~**Avant d'inviter la famille** : envoi des codes à d'autres adresses~~ : **SMTP Gmail** en place le 2026-11-12 (compte dédié `omq.app@gmail.com`, mot de passe d'application), testé avec deux adresses. Le **nom de domaine** reste nécessaire avant les stores (expéditeur crédible, volume). Puis **tests reportés** : « Mon compte » et suppression avec un compte de test, choix du nom avec un nouveau compte. Et déconnexion inexpliquée à surveiller (section 5).
8. **Installer l'app sur les téléphones de la famille** : fait sur deux téléphones le 2026-11-12 (APK `eef848d8`, avec EAS Update). Reste : APK avec l'icône (PR #33).
9. **Mesurer le feu vert** : 4 soirs sur 7, trois semaines de suite. Requête : nombre de jours distincts avec une session clôturée (`closed_at`), par semaine, pour le groupe du foyer.

Plus tard : icône d'app et écran de démarrage (invisibles dans Expo Go, à faire au premier build), mise à jour Expo 58.0.21 sur une branche dédiée, tests SQL en pgTAP, tests des écrans (vote, groupes et compte sont couverts par `bash tests/integration/run.sh` ; l'accueil et le profil restent à faire), garde `isStale` dans `saveDisplayName` (cas très improbable), Supabase CLI v3 (version majeure, branche `chore/` dédiée). V1 (page web des invités) : si le rendu serveur revient (`output: server`), ne donner `AsyncStorage` au client Supabase que si `typeof window !== "undefined"`. Idées produit : `docs/backlog.md`.

## 4. À vérifier en début de session

| Vérification | Commande / endroit | Attendu |
| --- | --- | --- |
| Git propre et à jour | `git status`, `gh pr list` | Sur `main`, à jour avec `origin/main`, aucune PR oubliée |
| Types, lint, format, tests | `npx tsc --noEmit`, `npm run lint`, `npm run format:check`, `npm test` | Aucune erreur |
| L'app démarre | `npm run dev`, QR code dans Expo Go | Écran de connexion (ou accueil si déjà connecté) |
| `.env` | `.env` (non commité) | `EXPO_PUBLIC_SUPABASE_URL` = projet en ligne, clé **publishable** (jamais `service_role`) |
| Base locale (seulement pour une migration) | `npm run db:start`, puis `npm run db:test` | Les 4 scripts tournent, chaque ligne « obtenu = attendu » |
| Config auth en ligne | Tableau de bord Supabase → Authentication | OTP 6 chiffres, SMTP Gmail actif, modèles avec `{{ .Token }}` |

## 5. Pièges connus

| Piège | Ce qu'il faut savoir |
| --- | --- |
| Sous WSL, le téléphone ne voit pas le PC | Toujours `npm run dev` (tunnel). L'app vise la base **en ligne** : `127.0.0.1` sur le téléphone, c'est le téléphone |
| `Stack.Protected` sans `redirectTo` | Expo Router choisit lui-même l'écran de repli (il prenait `verify`). Toujours un `redirectTo` explicite |
| Pas de flèche de retour sur le web | Un rechargement (F5) ou une URL collée repart d'une pile vide. Corrigé par `unstable_settings.initialRouteName = "index"` (PR #26) : après F5 sur un vote, le retour mène à l'accueil, pas au groupe (accepté) |
| `KeyboardAvoidingView` sous un en-tête | Il ne compte pas l'en-tête : passer `keyboardVerticalOffset={useHeaderHeight()}`. Sur Android, sans `behavior`, rien ne remonte |
| `profile: null` ne veut pas dire « erreur » | Sans profil = demander le nom ; chargement raté = écran « Réessayer ». Les confondre redemanderait son nom à un membre déjà inscrit |
| VS Code supprime les imports inutilisés à l'enregistrement | `organizeImports` : un import pas encore utilisé disparaît. `Ctrl+.` pour le remettre |
| Une migration déjà appliquée ailleurs | Ne jamais la modifier : en créer une nouvelle (`npx supabase migration new …`) |
| Après une migration | `npm run db:reset` + `npm run db:test`, puis `npm run db:types`, puis `npx supabase db push --linked --dry-run` avant `npm run db:push` |
| Local et en ligne divergent | `supabase/config.toml` (local) ≠ réglages du projet en ligne (ex. OTP 6 contre 8). Vérifier les deux |
| Modèles d'email | Non modifiables sur le SMTP intégré de Supabase : il faut un SMTP personnalisé (Resend) |
| Docker « permission denied » | Le groupe `docker` n'est pris en compte qu'à l'ouverture de session : relancer VS Code ou `wsl --shutdown`. Jamais `sudo docker` |
| Déconnexion inexpliquée (2026-11-02) | Vue une fois en enregistrant un fichier, non reproduite au 2e essai, cause non confirmée. Piste : rechargement pendant la rotation du refresh token. Si ça revient : erreur dans le terminal et Logs → Auth de Supabase (`refresh_token_already_used`). À vérifier avant d'inviter la famille |
| Filtre Realtime et `DELETE` | Un `DELETE` ne transporte que l'id : un filtre (`session_id=eq.…`) l'écarte en silence. Écouter les `DELETE` sans filtre |
| Tester un cas de course côté app | Couper le temps réel : F12 → Network request blocking → `*realtime*`, puis F5. L'écran ne se met plus à jour en direct |
| `window is not defined` au démarrage web | Avec `web.output: server`, les pages sont rendues dans Node, sans `window` ; l'erreur tue Metro et le tunnel répond « gateway timeout » même au téléphone. On est en `single` |
| `500` sur `/auth/v1/otp` | Resend a refusé l'adresse : en mode test, comparaison **caractère par caractère** avec l'adresse du compte (`bryanchaine@gmail.com`) ; un point ou un `+alias` est refusé. Cause exacte : logs de Resend (ou Supabase → Logs → source **Auth**, pas API Gateway). Les logs Resend contiennent les codes OTP en clair : 2FA sur le compte Resend |
| « No API key found in request » | URL de Supabase ouverte dans un onglet (GET sans en-tête `apikey`) : ce n'est pas la vraie réponse. Lire la requête dans F12 → Network → Response |
| Course entre un vote et la clôture | Une écriture validée par la RLS avant la clôture, mais pas encore commitée, échappait au comptage. Corrigé par un verrou `for share` (triggers) que `close_session` (`for update`) attend. Ne pas retirer ces triggers ; `npm run db:test:race` pour vérifier |
| Trigger et cascades | Les triggers de verrou ne contrôlent que le rôle `authenticated` : la suppression d'un compte ou d'un groupe efface aussi des votes de sessions fermées, et doit passer |
| Formatage parasite des `.tsx` | Un réglage utilisateur propre à un langage (`[typescriptreact]`) passe devant `editor.defaultFormatter` du projet. Corrigé dans `.vscode/settings.json` (PR #23) ; après un changement de réglages : `Developer: Reload Window` |
| « Ça compile » ≠ « ça marche » | `<view>` (balise SVG) passe TypeScript mais plante sur Android ; un import automatique depuis `…/build/….js` est typé `any`. Toujours tester à l'écran et relire les imports ajoutés |
| « App not installed » sur Xiaomi | L'analyse de sécurité de Xiaomi bloque les APK hors store et **cache** le lien « Installer quand même » (petit, en bas). Ouvrir l'APK depuis l'app Fichiers. Ailleurs, Play Protect : « Plus de détails » → « Installer quand même ». Fichier APK sain vérifié (103,7 Mo) : le problème vient du téléphone |
| Expéditeur des emails | Dans Supabase → SMTP, « Sender email » doit être **la même adresse** que le compte Gmail (sinon refus ou spam). Le mot de passe d'application s'affiche en 4 blocs : le saisir **sans les espaces** |
| File d'attente gratuite d'EAS | Environ 40 min d'attente, et **un seul build à la fois** (« waiting for concurrency ») : annuler un build devenu inutile (`npx eas-cli@latest build:cancel <id>`) libère la place. Après l'upload, le PC peut s'éteindre |
| EAS Update : JavaScript ou natif ? | `npm run update -- --message "…"` publie le JavaScript (écrans, textes, styles) sur les APK installés. Un module natif, une permission, l'icône, le nom de l'app ou une mise à jour du SDK demandent un **nouvel APK**. Politique runtime `fingerprint` : si le natif a changé, la mise à jour n'atteint pas les anciens APK (rien ne casse, mais il faut rebuilder) |
| Une mise à jour n'apparaît pas | Fermer complètement l'app et la rouvrir **deux fois** : le 1er lancement télécharge, le 2e applique. Puis vérifier canal (`preview`), plateforme et version runtime sur expo.dev |
| Garde-fou de Claude Code | Il bloque les commandes destructives (`rm -rf`, suppression de branches distantes, modification de la config Supabase en ligne) : c'est Bryan qui les lance |

## 6. Mode de travail

- **Depuis le 2026-11-19, Claude écrit tout le code** ; Bryan relit et valide les PR (avant : Bryan écrivait la logique des écrans en `TODO(human)`).
- **Gros changement d'écran** : recherche, maquette interactive, validation, puis code ; captures en clair et en sombre à chaque PR.
- **SQL** : Bryan décide de la logique, Claude valide ou challenge, puis écrit.
- **Git** : Claude s'occupe des branches, commits, push, PR et du ménage ; il demande avant tout merge (« ok merge » ou approbation sur GitHub).
- **Périmètre strict** : toute idée hors MVP va dans `docs/backlog.md`.

## 7. Notes d'apprentissage

Acquis pendant ces sessions (2026-11-04 : cleanup de `useEffect` et ses deux déclenchements, trois sens de « session », lire une pile d'appels et l'environnement d'exécution, déboguer en comparant ce qui marche et ce qui casse, 502/504 = un intermédiaire qui attend) : relations SQL et `ON DELETE`, contraintes, RLS et `security definer`, transactions, migrations ; en React Native : state (`setState` différé, *UI = f(state)*), clauses de garde, fonctions pures, `try / catch / finally`, portée des variables, déstructuration avec renommage, design tokens et contraste WCAG ; échéance plutôt que compteur pour un délai, `Math.ceil` / `floor` / `max`, cleanup d'un timer, pureté du rendu (pas de `Date.now()`), hooks appelés dans le même ordre ; JWT et `auth.uid()` (le serveur sait qui appelle), IDOR, `.then` / `.finally`, valeur de départ d'un state, feuille de partage native (Intent Android), lire une erreur TypeScript, ne changer qu'une chose à la fois quand on teste. Le 2026-11-03 (review de la PR #17) : `.eq` = `WHERE`, `.single()` / `.maybeSingle()` = forme de la réponse, codes SQLSTATE (`23505`), RLS qui filtre en silence (`count`) contre erreur réseau (`error`), idempotence, `useFocusEffect` dans une pile d'écrans, `useCallback` pour une référence stable, route dynamique `[id]`, mise à jour optimiste vs pessimiste, **l'écran guide, la base protège**, distinguer bug et règle de la spec, vérifier l'état avant de réessayer après une erreur réseau, polling contre WebSocket.

Points à consolider : syntaxe JavaScript (une variable entre guillemets devient du texte, `return` sans valeur), adapter un exemple de doc au lieu de le copier, penser aux contraintes de chaque colonne, écrire un calcul à partir des paramètres plutôt qu'un résultat en dur, `useEffect` (timer, cleanup, tableau de dépendances : Claude l'a écrit, à refaire seul), ne changer l'état de l'écran qu'après confirmation du serveur, conditions de course (`isStale` : savoir dérouler les valeurs ligne par ligne, pas encore acquis au 2026-11-02). Au 2026-11-03 : `true` / `false` et non 1 / 0 en TypeScript, état actuel contre état voulu, un écran resté monté sous un autre n'est pas recréé (donc `useEffect` ne se relance pas), une requête qui n'arrive pas au serveur ne passe jamais par la RLS. Au 2026-11-04 : passer une fonction (`f`) ou l'appeler (`f()`), valeur contre callback (lire la signature `() => void`), `useRef` : la boîte (`ref`) contre son contenu (`ref.current`), syntaxe JavaScript à rendre fluide (exercices de la fiche de révision). `isStale` / « la dernière demande gagne » : écrit par Bryan avec un squelette à trous, à refaire seul.

Le 2026-11-05 (à revoir) : **condition de course** (*race condition*) et verrous de ligne (`for share` / `for update`), reproduire un bug avant de le corriger, trigger `before insert or delete`, `current_user` dans une fonction `security definer` ou non, assignation de masse (*mass assignment*), fonction pure testable (`buildSpin`), « latest ref » (`useRef` pour garder la dernière version d’un callback sans relancer un effet), jointures PostgREST (`!nom_de_fk`, `referencedTable`). Bouton retour écrit par Bryan : pile de navigation (`push` empile, `dismissTo` dépile), routes basées sur les fichiers, passer une fonction fléchée à `onPress`, imports automatiques et `any`, casse en JSX (`View` / `view`), lire une pile d'appels jusqu'au premier fichier à soi, priorité des réglages VS Code. À consolider : adapter un exemple au lieu de le copier (le `pathname` recopié), enregistrer le fichier avant de demander une relecture.

Le 2026-11-10 : une erreur traverse plusieurs couches (app → passerelle → service d'auth → Resend), chacune a ses logs ; remonter jusqu'à celle qui a vraiment échoué. Erreur avalée (*swallowed error*) et message qui ment. `__DEV__`. *Plus addressing* de Gmail. Dette de test : un test reporté se note, avec la condition qui le débloque. `useEffect` : seulement pour se brancher sur un système extérieur à React (abonnement, timer) ; sinon une valeur calculée, un gestionnaire d'événement ou un composant déclaratif (*You Might Not Need an Effect*). Pile de navigation et arrivée directe sur un écran (`initialRouteName`). Formuler une hypothèse et la confirmer par un test rapide avant de corriger.

Le 2026-11-12 : **build** natif contre **mise à jour** JavaScript (OTA, EAS Update), version runtime et politique `fingerprint`, canal ; variables `EXPO_PUBLIC_*` embarquées dans l'APK (lisibles par tous : seule la clé publique y va) ; identifiant d'application définitif sur les stores ; keystore (signature de l'APK). **RLS qui filtre en silence** : un `delete` refusé renvoie 0 ligne et `error: null`, donc vérifier le nombre de lignes (`.select()`) ; cascade exécutée avec les droits du propriétaire de la table (cas 13). Un état se pose **avant** l'action qu'il décrit (`leaving` avant l'`await`). Message d'erreur : ce qui a raté, puis quoi faire, sans inventer de cause (« Vous ne pouvez pas » mentait). Fonction pure et heure en paramètre (testable), union discriminée (`Tonight`), problème N+1 et jointures PostgREST, `Children.toArray`, debounce, contraste AA 4,5:1 (la tomate vive échouait à 3,98:1), tokens par rôle. Revue de code : repérer la duplication (deux types `Member`, quatre copies).

À consolider (2026-11-12) : `handleLeave` écrit avec les étapes dans le mauvais ordre (« leaving » posé après l'`await`), puis terminé par Claude : à refaire seul. La refonte et ses corrections ont été écrites par Claude à ma demande : relire `src/lib/tonight.ts` et ses tests pour pouvoir l'expliquer en entretien.

Le 2026-11-27 (soir), vocabulaire et concepts à retenir : **design tokens** et composant partagé à variantes (`size="lg" | "md" | "sm"`), un token nommé d'après son usage (`cardTitle` séparé de `button`) ; **filter chip**, **accordion**, **badge**, **header button**, **bottom sheet / form sheet**, **empty state**, **progress ring**, **strikethrough**, **settle delay**, **collapse animation** ; **shared value** et **UI thread** (Reanimated) contre JS thread ; **race condition** entre une mise à jour optimiste et un rechargement, et quand retirer la valeur optimiste ; **expand then contract** (base élargie d'abord, code ensuite : `db:push` avant `npm run update`) ; *flaky test* (lire l'erreur avant de relancer) ; *command substitution* dans un heredoc ; *merge queue* (pourquoi une PR doit être à jour avant le merge).

Mode de travail ajusté le 2026-11-03 : Bryan préfère des recommandations directes et argumentées à une série de questions ; au plus une question de vérification quand un concept est vraiment nouveau.
