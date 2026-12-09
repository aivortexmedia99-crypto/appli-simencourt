# Appli d'équipe Simencourt Féminin FC : design

*9 décembre 2026. Statut : à valider par le coach.*

## 1. Pourquoi

Le coach de Simencourt Féminin FC (seniors, District Artois) utilise aujourd'hui SportEasy en version Premium. Il veut une appli à lui qui fasse tout ce que fait SportEasy en mieux, et qui ajoute ce que SportEasy n'a pas :

- le classement de la poule et tous les résultats du District Artois, mis à jour automatiquement ;
- une feuille de match en direct, qui alimente toute seule les stats des joueuses.

L'appli doit aussi rester gratuite.

**Réussite :** toute l'équipe (coach, arbitres du club, joueuses, parents) utilise l'appli à la place de SportEasy. Plus personne n'a besoin d'aller chercher le classement ou les résultats ailleurs.

## 2. Utilisateurs et rôles

| Rôle | Ce qu'il peut faire |
|---|---|
| **Coach** (admin) | Tout : membres, calendrier, convocations, compo, feuille de match, annonces, corrections de stats et de résultats |
| **Arbitre du club** | Remplir la feuille de match en direct ; recevoir ses convocations d'arbitrage ; voir le reste comme une joueuse |
| **Joueuse** | Répondre aux convocations, voir la compo, ses stats et celles de l'équipe, le classement, les résultats et le direct |
| **Parent** | Lecture seule : calendrier, résultats, classement, direct, annonces. Il ne répond pas à la place d'une joueuse (ce sont des seniors) |

Chacun rejoint l'équipe par un **lien d'invitation par rôle**, que le coach envoie sur WhatsApp. Le coach peut changer le rôle d'un membre ou le retirer.

## 3. Fonctions de la V1

1. **Calendrier** : matchs (championnat, coupe, amical) et entraînements, avec date, heure de rendez-vous, heure du coup d'envoi, lieu (lien vers la carte) et domicile/extérieur. Les matchs de championnat sont créés automatiquement à partir des données du District (voir 7).
2. **Convocations et présences** : le coach convoque les joueuses et l'arbitre. Chacune répond *Présente / Absente / Incertaine* en un clic, depuis l'appli ou depuis le lien reçu. Le coach voit la liste en direct. Une **relance automatique** part vers celles qui n'ont pas répondu (la veille au soir, puis le matin du match).
3. **Compo sur terrain** : glisser-déposer des joueuses convoquées et présentes sur un terrain. Le système de jeu est au choix (football à 11 ou à 8, le coach choisit pour chaque match). La compo se partage en image, par exemple sur le groupe WhatsApp, et elle est envoyée dans la feuille de match.
4. **Feuille de match en direct**
   - Chrono (1re et 2e mi-temps, temps additionnel possible).
   - Actions pour **les deux équipes** : but, passe décisive, carton jaune, carton rouge, changement. Côté adverse, on note le numéro de maillot et le nom si on le connaît.
   - La minute est prise sur le chrono et reste modifiable.
   - Un bouton **annuler la dernière action** permet de corriger une erreur.
   - Score et fil des actions **en temps réel** pour tous les membres.
   - Au coup de sifflet final, le résultat est enregistré et les stats des joueuses se mettent à jour. Le coach peut corriger après coup.
5. **Stats des joueuses** : matchs joués, minutes, buts, passes décisives, cartons, taux de présence (matchs et entraînements). Classements internes : meilleure buteuse, meilleure passeuse, la plus assidue.
6. **Annonces du coach** : un fil de messages du coach vers l'équipe (avec possibilité de réagir), et une notification à chaque annonce.
7. **Classement et résultats du District Artois**
   - Classement de la poule (points, matchs joués, victoires/nuls/défaites, buts pour/contre, différence de buts) et **tous les résultats de la poule** journée par journée, en plus des matchs de Simencourt.
   - Source : les données de compétition de la FFF (service `api-dofa.fff.fr`, celui qu'utilisent epreuves.fff.fr et myFFF). Elles sont récupérées automatiquement plusieurs fois par jour, et plus souvent le dimanche.
   - Ce service n'est pas une interface officielle ouverte aux autres applis et peut changer. **Plan B obligatoire :** si la récupération échoue, le coach saisit le score à la main, le classement se recalcule dans l'appli, et le coach est prévenu que la synchro est en panne.
8. **Notifications** : nouvelle convocation, relance, changement d'horaire, annonce, début de match, but en direct (cette dernière peut être coupée par chaque membre).
9. **Covoiturage** pour les matchs à l'extérieur : « je propose X places » ou « je cherche une place ».
10. **Messagerie de groupe** (demandée par le coach)
    - Salons : **Équipe** (tous les membres), **Joueuses** (joueuses, coach et arbitres, sans les parents) et **Staff** (coach et arbitres).
    - Les messages arrivent en temps réel, avec réactions, photos, et pastilles « non lu ».
    - Une notification part à chaque message, et chaque membre peut couper un salon.
    - Le coach peut supprimer un message.
11. **Cotisations** (demandées par le coach)
    - Le coach fixe le montant de la saison, et un échéancier s'il veut un paiement en plusieurs fois.
    - Chaque joueuse voit ce qu'elle a payé et ce qui reste à payer. Le coach voit le tableau de toute l'équipe et peut relancer.
    - Le coach marque les paiements reçus en espèces, par chèque ou par virement.
    - Paiement en ligne par un lien **HelloAsso**, la plateforme de paiement des associations, sans frais pour le club (elle se finance par un pourboire facultatif du payeur). Le coach peut aussi coller un autre lien de paiement.
    - Le club doit avoir un compte HelloAsso (association déclarée). Si HelloAsso le permet, les paiements sont récupérés automatiquement ; sinon le coach les coche à la main.

12. **Fonctions ajoutées le 9 décembre pour égaler SportEasy** (validées par le coach)
    - **Tâches** : assigner lavage des maillots, goûter, buvette… par match, avec rotation équitable.
    - **Vote de la joueuse du match** après chaque rencontre (joueuses présentes seulement).
    - **Sondages** (date, tenue, sortie d'équipe…).
    - **Fiches joueuses** : poste, numéro de maillot, contact d'urgence (visible coach/dirigeants).
    - **Albums photos** par match.
    - **Gestion des membres** : un coach/dirigeant change les rôles et retire des membres ; il reste toujours au moins un coach/dirigeant (fait).

## 4. Hors V1

- Messages privés entre deux membres.
- Publication sur le Play Store et l'App Store.
- Plusieurs équipes du club : la base de données le permet, mais l'interface V1 ne gère qu'une équipe.

## 5. À éviter absolument

- Un coût mensuel, même petit.
- Une appli plus compliquée que SportEasy pour les joueuses. Répondre à une convocation doit rester à un clic.
- Des données personnelles (téléphones, stats nominatives) visibles par des personnes hors de l'équipe. L'appli n'a aucune page publique.
- Un classement faux affiché sans avertissement. Si la synchro est en panne, l'appli affiche « mis à jour le … ».

## 6. Contraintes

- **Budget : 0 €.** Tout doit tenir dans les offres gratuites de Supabase et de Cloudflare.
- Le coach travaille sur le projet le soir ; il faut donc livrer par étapes utilisables.
- Écran de téléphone d'abord, interface en français.
- Couleurs du club : bleu marine et rose (logo SF), logo du club comme icône.
- iPhone : les notifications ne fonctionnent que si l'appli a été ajoutée à l'écran d'accueil. L'appli doit guider ce geste dès la première ouverture.

## 7. Façons de la construire (choix fait)

| Option | Avantages | Inconvénients |
|---|---|---|
| **1. Appli web installable (PWA)** ✅ choisie | 0 €, mises à jour instantanées, direct et synchro FFF possibles avec des services gratuits | Notifications iPhone seulement si ajoutée à l'écran d'accueil |
| 2. Appli native sur les stores | Notifications les plus fiables, visible dans les stores | 25 $ chez Google + 99 $ par an chez Apple, validation à chaque mise à jour, beaucoup plus long à construire |
| 3. Outil sans code (Glide, FlutterFlow) | Première version rapide | Limite d'utilisateurs sur les offres gratuites ; direct et synchro FFF quasi impossibles |

Le coach a choisi l'option 1.

## 8. Comment c'est construit

Décidé avec le coach :

- Appli web installable (PWA), code sur GitHub, hébergement sur Cloudflare Pages.
- Supabase pour les comptes, la base de données et le temps réel (le direct). C'est un nouveau projet, séparé du projet « dashboard ». La région est Paris.

Choix de Claude, que le coach peut contester :

- React + Vite + TypeScript pour l'interface, Tailwind pour le style.
- Sécurité ligne par ligne dans Supabase (RLS) : chaque membre ne voit que les données de son équipe, et les droits suivent son rôle.
- Connexion : lien d'invitation, puis connexion par lien e-mail (sans mot de passe) ou par Google. On reste connecté sur l'appareil.
- Un Cloudflare Worker planifié récupère les données FFF : toutes les 6 h en semaine, toutes les 15 min le dimanche de 12 h à 20 h. Il envoie aussi les notifications push (Web Push) et les relances.
- La feuille de match est un journal d'actions. Score et stats sont *calculés* à partir des actions, ce qui rend l'annulation et la correction fiables.
- Import des joueuses : saisie manuelle ou fichier CSV (export SportEasy si disponible).

## 9. Laissé au développeur

- Le détail des écrans, dans le style du club.
- Le format exact des données FFF et la manière de retrouver la poule de Simencourt (numéro de club, de compétition, de phase et de poule).
- Les quotas exacts de Supabase et de Cloudflare, et l'organisation des tâches planifiées pour rester dedans.

## 10. Ordre de livraison proposé

1. Base : comptes, rôles, invitations, calendrier, convocations et présences (fait).
2. Classement et résultats du District (avec le plan B manuel).
3. Feuille de match en direct, puis stats.
4. Messagerie de groupe, annonces, notifications et relances.
5. Compo sur terrain, tâches, vote de la joueuse du match.
6. Cotisations, covoiturage, sondages, fiches joueuses, albums photos.

*Statut : validé par le coach le 9 décembre 2026, avec la messagerie de groupe et les cotisations ajoutées à la V1.*
