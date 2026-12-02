# Tracker Hallownest

[English](README.md) · **Français**

Un tracker **112 %** en temps réel pour **Hollow Knight**. Il lit ta sauvegarde et se met à jour tout seul à chaque enregistrement du jeu. Projet de fan non officiel, non affilié à Team Cherry.

## Installer

**Windows :** télécharge le zip dans *Releases*, décompresse-le, lance `Hallownest Tracker.exe`. Rien d'autre à installer. Windows peut prévenir que le programme n'est pas signé : *Informations complémentaires* → *Exécuter quand même*.

**Tout système :** installe [Node.js](https://nodejs.org) 20.15+, puis lance `npm start` (ou `Lancer le tracker.bat` sous Windows, `./start.sh` sous Linux/macOS).

Le navigateur s'ouvre sur http://localhost:4112. Laisse la fenêtre ouverte pendant que tu joues.

## Fonctions

- Le pourcentage recalculé depuis la sauvegarde, et celui que le jeu affiche.
- Le **prochain objectif conseillé** : le plus facile parmi ce qui est faisable tout de suite. Les achats chez un même PNJ sont regroupés.
- Ce qui est bloqué et pourquoi, des conseils de ressources, le plan Essence, les capacités manquantes.
- 1102 éléments en 8 onglets : 112 %, collection, secrets, boss, journal du chasseur, Maison des Dieux, fins, succès Steam.
- Clique un élément pour ouvrir sa fiche : où il est, ce qui le bloque, et la carte du [Hollow Knight Wiki](https://hollowknight.wiki) (Internet requis).
- **Autour de toi** : ce qu'il reste dans ta zone actuelle, en un clic. `/` pour chercher, flèches pour parcourir.
- **Succès Steam** : les 63 succès de ton compte Steam, lus dans le client Steam de ton ordinateur, avec ta progression d'après la sauvegarde et ceux qui demandent une nouvelle partie.
- Français et anglais, avec les noms officiels du jeu.
- Les icônes du jeu, lues dans ta propre copie au premier lancement (quelques secondes). Si le jeu n'est pas trouvé, la page demande son dossier ou son `.exe`. Elles ne sont pas distribuées ici.

## Vie privée et sécurité

- Lecture seule : le tracker n'écrit jamais dans le dossier de sauvegarde.
- Il n'écoute que sur ton ordinateur (`127.0.0.1`) et n'envoie rien. Les seules requêtes sortantes cherchent les pages et images du wiki, quand tu ouvres un élément ou une carte.
- Le dossier du jeu et les fichiers de succès de Steam (`Steam/appcache/stats`) sont seulement lus. Les icônes et les résultats du wiki sont gardés dans le dossier de cache de ton utilisateur.

Le jeu enregistre au banc, en quittant et après certains événements : le tracker suit ce rythme.

## Réglages

| Variable | Rôle | Par défaut |
|---|---|---|
| `PORT` | Port | `4112` |
| `HK_SAVE_DIR` | Dossier de sauvegarde | celui du jeu |
| `HK_GAME_DIR` | Dossier du jeu, pour les icônes | Steam, GOG ou Xbox, trouvé tout seul |
| `HK_CONFIG_DIR` | Dossier des réglages | celui du système |
| `HK_CACHE_DIR` | Dossier de cache | celui du système |
| `HK_NO_OPEN` | `1` pour ne pas ouvrir le navigateur | |

Si le jeu est introuvable ou sa version non prise en charge, des icônes neutres s'affichent. Les icônes sont testées avec la version Steam 1.5.12620 (Unity 6).

Windows est la plateforme testée. Linux et macOS utilisent les chemins standards du jeu, sans avoir été testés.

## Développement

Voir [CONTRIBUTING.md](CONTRIBUTING.md). `npm test` lance les tests, `npm run release` construit le zip Windows (Windows, Node.js 25.5+).

## Licence

Code et données : [GPL-3.0](LICENSE). Les icônes et les noms du jeu appartiennent à Team Cherry et ne sont pas couverts. Voir [CREDITS.md](CREDITS.md).
