"""Extrait les textes du jeu (encore chiffrés) d'une installation locale. Lecture seule."""
import json
import os
import re
import sys

import UnityPy


def main(game_dir, output, languages):
    env = UnityPy.load(os.path.join(game_dir, "hollow_knight_Data", "resources.assets"))
    pattern = re.compile(r"^(%s)_" % "|".join(languages))
    sheets = {}
    for obj in env.objects:
        if obj.type.name != "TextAsset":
            continue
        asset = obj.read()
        if pattern.match(asset.m_Name):
            text = asset.m_Script
            sheets[asset.m_Name] = text if isinstance(text, str) else text.decode("utf8", "replace")
    with open(output, "w", encoding="utf8") as file:
        json.dump(sheets, file)
    print(f"{len(sheets)} feuilles")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit("Usage : dump.py <dossier du jeu> <sortie.json> [EN FR ...]")
    main(sys.argv[1], sys.argv[2], sys.argv[3:] or ["EN", "FR"])
