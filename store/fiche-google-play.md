# Fiche Google Play — On mange quoi ?

Textes et visuels de la fiche du store (Play Console → Grow users → Store presence → Main store listing).
Chaque phrase décrit ce que l'app fait aujourd'hui : rien de promis qui n'existe pas encore.

## Visuels

| Élément | Fichier | Format demandé |
| --- | --- | --- |
| Icône | `store/icone-512.png` (depuis `assets/images/omq-icon.png`) | PNG 512 × 512 |
| Image de présentation | `store/presentation-1024x500.png` | PNG ou JPEG 1024 × 500 |
| Captures d'écran | `store/captures/vote-1080x1920.png`, `store/captures/courses-1080x1920.png` (à compléter : résultat, recette) | 2 à 8, rapport 9:16 au plus 1:2 |

Régénérer l'image de présentation après un changement de `store/presentation.html` (Chromium headless de Playwright) :

```bash
chrome=$(ls -d ~/.cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell | head -1)
"$chrome" --headless --disable-gpu --hide-scrollbars --allow-file-access-from-files \
  --window-size=1024,500 --screenshot="$PWD/store/presentation-1024x500.png" "file://$PWD/store/presentation.html"
```

Captures d'écran : la capture du téléphone, **floutée** (pseudos, photos de profil) et **sans les barres du système**, va dans `store/captures/sources/<nom>.png` ; jamais l'original dans Git (le dépôt est public). Le cadre (accroche, téléphone) est dans `store/captures/cadre.html`, une entrée par capture :

```bash
for n in vote courses; do
  "$chrome" --headless --disable-gpu --hide-scrollbars --allow-file-access-from-files --virtual-time-budget=2000 \
    --window-size=1080,1920 --screenshot="$PWD/store/captures/$n-1080x1920.png" "file://$PWD/store/captures/cadre.html#$n"
done
```

## Nom de l'app (30 caractères au plus)

```text
On mange quoi ?
```

## Description courte (80 caractères au plus)

```text
Le vote du foyer pour décider quoi manger, plus les courses et les recettes.
```

## Description complète (4 000 caractères au plus)

```text
« On mange quoi ce soir ? » La question qui tourne en rond tous les soirs. Avec On mange quoi ?, ton foyer décide ensemble en deux minutes, sans débat et sans que personne n'impose son choix.

ON VOTE, C'EST RÉGLÉ
Chacun propose ses idées et coche tout ce qui lui fait envie. Les votes s'affichent en direct et le plat préféré gagne. Égalité ? Une roulette tranche, la même sur tous les téléphones.

PERSONNE N'EST OUBLIÉ
Une notification quand un vote commence, un petit rappel avant le repas si tu n'as pas voté, et le plat choisi dès qu'il est décidé. Chaque notification se règle dans ton compte.

LES REPAS ENTRE AMIS
Commande groupée, resto ou repas chez quelqu'un : on vote, chacun note sa commande ou ce qu'il apporte, et tout le monde suit en direct. Tes invités n'ont même pas besoin de l'app : un lien WhatsApp suffit.

LA LISTE DE COURSES PARTAGÉE
Une seule liste pour tout le foyer, rangée par rayon. Tu coches ce que tu prends, les autres le voient tout de suite. Et quand tu pars au magasin, ce qu'ils ajoutent t'arrive directement.

LE CARNET DE RECETTES
Tes recettes de famille au même endroit, plus des recettes de base à adapter. Une recette gagne le vote ? Ses ingrédients filent sur la liste de courses.

SANS PUB, SANS PISTAGE
Tes données restent dans ton foyer : aucune publicité, aucune revente. Tu peux supprimer ton compte quand tu veux.

Une idée, un souci ? Écris à omq.app@gmail.com.
```
