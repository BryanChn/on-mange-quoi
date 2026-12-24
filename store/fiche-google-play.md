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
« On mange quoi ce soir ? » Une question, dix réponses, et au bout de vingt minutes, toujours rien. On mange quoi ? transforme ce débat en décision collective : de « on mange quoi ? » à « c'est réglé » en moins de deux minutes.

LE VOTE DU FOYER
• Chacun propose des plats, puis coche tous ceux qui lui font envie (vote par approbation).
• Les votes s'affichent en direct sur tous les téléphones.
• Le plat qui a le plus de votes gagne. En cas d'égalité, une roulette tire au sort, la même pour tout le monde : personne n'impose son choix.
• Ce midi ou ce soir : chaque vote dit pour quel repas il compte.
• Les notifications vont à l'essentiel : un vote commence, de nouveaux plats arrivent, il manque ton vote avant le repas, le plat est choisi. Et si personne n'a lancé le vote à 11 h ou 18 h, l'app vous le rappelle. Chaque type de notification se coupe dans Mon compte.

LES REPAS À PLUSIEURS
• On se commande un truc : vote du resto, puis chacun écrit sa commande, en direct. Le responsable a le récapitulatif pour le comptoir.
• On va au resto : le vote du resto, et c'est décidé.
• On mange chez quelqu'un : un vote par sujet (apéro, entrée, plat, dessert) et « qui apporte quoi », visible par tous.
• Les invités n'ont pas besoin de l'app : un lien partagé sur WhatsApp ou par SMS s'ouvre dans le navigateur, avec un simple pseudo.
• Le repas et les comptes invités sont effacés après le repas.

LA LISTE DE COURSES DU FOYER
• Une liste partagée, suivie en direct, rangée par rayon dans l'ordre de votre magasin.
• On coche ce qu'on a pris, les autres le voient tout de suite.
• « Je pars faire les courses » : le foyer est prévenu, et ce qu'il ajoute pendant que tu es au magasin t'est envoyé.
• Les articles habituels reviennent en un toucher, les indispensables passent en tête.

LE CARNET DE RECETTES
• Un carnet par foyer, partagé et modifiable par tous.
• Des recettes de base écrites pour l'app, à copier dans le carnet et à adapter.
• Calories et macros par part, estimées à partir de la table Ciqual de l'Anses (une estimation, jamais un conseil de santé).
• Une recette gagne le vote ? Ses ingrédients passent sur la liste de courses (tu décoches ce que tu as déjà), et le mode cuisine affiche une étape par écran.

TES DONNÉES
• Pas de publicité, pas de pistage, pas de revente de données.
• Chaque foyer ne voit que ses propres données.
• Tu peux supprimer ton compte à tout moment, dans l'app.

On mange quoi ? est développée par un développeur indépendant, pour sa famille d'abord. Une idée, un souci ? Écris à omq.app@gmail.com.
```
