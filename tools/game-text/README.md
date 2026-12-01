# Vérifier les noms officiels

`data/glossary.json` donne le nom de chaque terme du jeu par langue, et sa source (`Feuille/CLE`) dans les fichiers du jeu.
Ces outils le comparent à **ta** copie du jeu. Aucun texte extrait ne doit être ajouté au dépôt.

```sh
pip install UnityPy
python tools/game-text/dump.py "C:\Program Files (x86)\Steam\steamapps\common\Hollow Knight" dump.json
node tools/game-text/check-glossary.mjs dump.json
```

Pour ajouter une langue : ajoute-la à chaque terme de `data/glossary.json`, copie `data/locales/en` vers `data/locales/xx`,
traduis, puis lance `npm test`. Les jetons comme `{GREENPATH}` restent tels quels.
