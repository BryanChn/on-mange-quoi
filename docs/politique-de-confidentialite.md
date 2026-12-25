# Politique de confidentialité — On mange quoi ?

Dernière mise à jour : 25 décembre 2026 (rapports de plantage).

On mange quoi ? aide un groupe (un foyer, des amis) à décider ensemble de ce qu'il mange, à organiser un repas à plusieurs, à tenir sa liste de courses et son carnet de recettes. Cette page explique, simplement, quelles données l'app utilise, pourquoi, avec qui elles sont partagées et comment les effacer.

**En bref**

- On garde le minimum : ton email, ton nom, ton avatar, tes groupes, et ce que tu fais dans l'app (votes, repas, liste de courses, recettes).
- Invité d'un repas, sans compte : seulement un pseudo, effacé avec le repas (au plus tard 24 h après son jour).
- Pas de publicité, pas de pistage, pas de revente de données, pas d'outil de mesure d'audience.
- Tu peux supprimer ton compte à tout moment, dans l'app ou par email.

## Qui est responsable de tes données

L'app est développée et éditée par **Bryan Chaine**, développeur indépendant, responsable du traitement au sens du RGPD.

Contact pour toute question sur tes données : **omq.app@gmail.com**.

## Les données utilisées, et pourquoi

| Donnée | À quoi elle sert | Qui la voit |
| --- | --- | --- |
| Adresse email | Te connecter avec un code à 6 chiffres (pas de mot de passe) | Personne d'autre que toi |
| Nom affiché | Montrer aux membres de tes groupes qui propose, qui vote, qui apporte quoi | Les membres de tes groupes |
| Avatar (un dessin choisi dans une liste, ou ton initiale) | T'identifier d'un coup d'œil | Les membres de tes groupes |
| Photo de profil (facultative), prise avec l'appareil photo ou choisie dans ta galerie | T'identifier d'un coup d'œil. Réduite à 512 px sur ton téléphone avant l'envoi, ce qui efface ses métadonnées (dont la position GPS) | Les membres de tes groupes et de tes repas seulement (stockage privé, liens temporaires) |
| Groupes et appartenance (date d'arrivée, rôle de responsable) | Faire fonctionner les groupes et transmettre le rôle de responsable si celui-ci part | Les membres du groupe |
| Votes : plats proposés, plats approuvés, plat décidé, moment (midi ou soir), avec leur date | Le cœur de l'app : décider ensemble. **Les votes ne sont pas anonymes** : chaque membre voit qui a approuvé quoi | Les membres du groupe |
| Repas à plusieurs : nom, date, resto ou menu choisi, lignes de commande (article, quantité, remarque), ce que chacun apporte | Organiser un repas et passer une commande groupée | Les participants du repas |
| Invité sans compte : pseudo, avatar facultatif, identifiant technique de connexion anonyme | Participer à un repas sans créer de compte (aucun email demandé) | Les participants du repas (pseudo et avatar) |
| Liste de courses : articles (nom, quantité, rayon, indispensable), qui l'a ajouté et qui l'a pris, avec l'heure | Faire les courses à plusieurs, sans acheter deux fois la même chose. Les articles déjà achetés et rangés servent de suggestions (« Souvent acheté ») | Les membres du foyer |
| « Je pars faire les courses » : qui part, et quand | Prévenir les autres membres du foyer, puis prévenir celui qui fait les courses de ce qu'ils ajoutent pendant une heure | Les membres du foyer |
| Recettes : titre, parts, ingrédients, étapes, photo facultative, auteur | Le carnet de recettes du foyer. Les calories affichées sont des estimations calculées à partir de la table publique Ciqual (Anses), pas un conseil de santé | Les membres du foyer |
| Réglages de notification (par type, et par repas) | Ne t'envoyer que les notifications que tu as gardées | Personne (utilisé uniquement par le serveur) |
| Jeton de notification du téléphone | T'envoyer les notifications : vote lancé, nouveaux plats proposés, rappel unique, idée de vote (à 11 h et 18 h si personne n'a lancé le vote), plat décidé, nouvelles d'un repas, liste de courses | Personne (utilisé uniquement par le serveur) |
| Signalements : la personne ou la recette signalée, la raison, quelques mots facultatifs, qui signale | Permettre au développeur d'agir contre un contenu ou un comportement inacceptable | Le développeur seulement ; la personne signalée n'est pas prévenue |
| Tentatives de code de repas (date seulement) | Bloquer les essais en rafale de codes d'invitation | Personne (utilisé uniquement par le serveur) |
| Journaux techniques (adresse IP, date des requêtes) | Sécurité et résolution de pannes | Notre hébergeur, conservés quelques jours au plus |
| Rapports de plantage : l'erreur, l'écran concerné (sans identifiant), les étapes qui l'ont précédée, le modèle et la version du téléphone et de l'app, le pays de connexion | Trouver et corriger les bugs. Aucun nom, email, adresse IP, ville ni contenu (plats, recettes, articles) n'y est joint | Le développeur seulement |

Sur ton téléphone (ou dans ton navigateur, pour un invité), l'app garde seulement ta session de connexion (pour ne pas te redemander un code à chaque ouverture), les aides que tu as déjà vues et le numéro de la dernière mise à jour qu'elle t'a annoncée.

L'app ne demande **ni ta position, ni tes contacts**. Elle n'accède à l'appareil photo ou à ta galerie que si tu choisis d'ajouter une photo (de profil, ou d'une recette), et seulement à la photo que tu sélectionnes. Pendant le mode cuisine, elle garde l'écran allumé, sans rien enregistrer. Elle n'utilise aucun traceur publicitaire.

## Sur quelle base légale

- **Le fonctionnement du service** (exécution du contrat, art. 6.1.b du RGPD) : compte, groupes, votes, repas, liste de courses, recettes et notifications liées.
- **Notre intérêt légitime** (art. 6.1.f) : journaux techniques et blocage des essais en rafale, pour sécuriser le service ; rapports de plantage, pour corriger les bugs.
- **Les notifications** demandent en plus ta permission sur le téléphone : tu peux la retirer à tout moment dans les réglages du téléphone, ou couper chaque type de notification dans Mon compte, sans perdre ton compte.

## Avec qui elles sont partagées

Tes données ne sont **jamais vendues**. Elles passent seulement par les prestataires techniques indispensables :

| Prestataire | Rôle | Lieu |
| --- | --- | --- |
| Supabase | Hébergement de la base de données, des photos, de la connexion et du serveur | Union européenne (Irlande) |
| Google (Gmail) | Envoi de l'email contenant ton code de connexion | Peut être hors de l'UE |
| Expo (650 Industries) | Acheminement des notifications et des mises à jour de l'app, hébergement de la page web des repas (sur Cloudflare) | États-Unis |
| Google (Firebase Cloud Messaging) | Livraison des notifications sur les téléphones Android | Peut être hors de l'UE |
| Sentry (Functional Software) | Réception des rapports de plantage | Union européenne (Allemagne) |

Quand un prestataire traite des données hors de l'Union européenne, ce transfert est encadré par les garanties prévues par le RGPD (clauses contractuelles types de la Commission européenne ou Data Privacy Framework, selon le prestataire). Le contenu d'une notification se limite à ce qui sert à agir : le nom du groupe ou du repas, le nom affiché des personnes concernées, et les plats ou articles en question (par exemple « Léa apporte : le pain » ou « À prendre aussi : lait, œufs »).

## Combien de temps elles sont gardées

| Donnée | Durée |
| --- | --- |
| Compte, nom, avatar, photo de profil | Tant que ton compte existe. Une photo remplacée ou retirée est supprimée tout de suite |
| Groupes et votes | Tant que le groupe existe : l'historique sert au groupe. Supprimé avec le groupe |
| Liste de courses | Tant que le foyer existe : les articles rangés servent de suggestions. Un article retiré avec la croix est supprimé tout de suite |
| « Je pars faire les courses » | Effacé un jour après la fin des courses |
| Recettes et leurs photos | Tant que le foyer existe, ou jusqu'à ce qu'un membre retire la recette |
| Repas à plusieurs, sa commande, ses apports et ses votes | 24 h après « Commande passée », ou au plus tard 24 h après le jour du repas ; 7 jours après sa création pour un repas sans date |
| Compte invité (pseudo, avatar) | Effacé avec le repas, ou dans les 2 heures s'il le quitte (tâche de nettoyage horaire) |
| Réglages de notification | Avec ton compte ; « Me tenir au courant » d'un repas, quand tu le quittes |
| Jeton de notification | Effacé à la déconnexion ou à la suppression du compte |
| Suivi d'envoi d'une notification | Effacé dans l'heure qui suit l'envoi |
| Tentatives de code de repas | Effacées avec ton compte |
| Signalements | Supprimés avec le foyer concerné ; ton nom en est retiré si tu supprimes ton compte |
| Journaux techniques | Quelques jours au plus |
| Rapports de plantage | 90 jours au plus |

## Supprimer ton compte

Dans l'app : **Mon compte → Supprimer mon compte**. Avant de confirmer, l'app te montre ce qui va se passer. Puis, immédiatement et définitivement :

- ton compte, ton email, ton nom, ton avatar, ta photo de profil, tes réglages et tes jetons de notification sont effacés ;
- tes votes, tes lignes de commande et ce que tu apportais aux repas sont effacés ;
- les plats que tu as proposés et que personne n'a approuvés sont effacés ; ceux qui ont reçu des votes restent dans l'historique du groupe, **sans ton nom** ;
- les recettes que tu as écrites et les articles de la liste de courses restent au foyer, **sans ton nom** ;
- dans un groupe dont tu es responsable, le rôle passe au membre le plus ancien ; si tu y es seul, le groupe est supprimé avec tout son contenu.

Sans l'app, tu peux demander la suppression par email à **omq.app@gmail.com**, depuis l'adresse de ton compte : voir [Supprimer mon compte](supprimer-mon-compte.md).

## Tes droits

Tu peux à tout moment accéder à tes données, les corriger, les effacer, en recevoir une copie (portabilité), t'opposer à un traitement ou en demander la limitation. Le nom, l'avatar et les réglages de notification se modifient directement dans Mon compte ; pour le reste, écris à **omq.app@gmail.com** : réponse sous un mois au plus.

Si tu estimes que tes droits ne sont pas respectés, tu peux adresser une réclamation à la CNIL (www.cnil.fr).

## Âge minimum

L'app s'adresse aux personnes de 16 ans et plus.

## Sécurité

Les échanges entre l'app et le serveur sont chiffrés (HTTPS). Dans la base, chaque table est protégée par des règles d'accès : un membre ne voit que les groupes dont il fait partie, un invité que son repas. Aucun mot de passe n'est stocké : la connexion se fait par un code à usage unique.

## Modifications

Si cette politique change, la date en haut de la page est mise à jour. En cas de changement important (nouvelle donnée collectée, nouveau prestataire), tu en seras informé avant qu'il s'applique.
