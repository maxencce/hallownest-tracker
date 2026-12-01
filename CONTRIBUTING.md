# Contributing

```sh
npm run dev    # restarts on code changes; open http://localhost:4112
npm test       # no dependency to install
```

## Layout

| Path | Role |
|---|---|
| `src/main.mjs`, `src/app.mjs` | Entry point and wiring (the only place that knows every part) |
| `src/save/` | Reading and decoding saves (read-only) |
| `src/tracker/` | Pure evaluation: save + catalog → statuses, advice, stats |
| `src/catalog/` | Catalog, glossary and translations |
| `src/wiki/` | Wiki images: download, parsing, ranking, cache |
| `src/game/` | Finding the game and reading its icons (read-only) |
| `src/http/` | Server, API, security, live events |
| `public/js/` | Page: one module per view |
| `data/` | Language-neutral catalog, glossary, `locales/<lang>/` |

## Rules

- The tracker never writes to the save folder.
- No runtime dependency.
- Evaluation returns message keys, never text: text lives in `data/locales/`.
- Game names are written as tokens (`{GREENPATH}`) and resolved by `data/glossary.json`, so they always match the game. See [tools/game-text](tools/game-text/README.md) to check them or add a language.
- A new kind of check is a new entry in `src/tracker/checks.mjs`.
- Do not add assets extracted from the game.
