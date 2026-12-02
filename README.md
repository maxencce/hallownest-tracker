# Hallownest Tracker

**English** · [Français](README.fr.md)

A real-time **112 %** completion tracker for **Hollow Knight**. It reads your save and updates itself every time the game saves. Unofficial fan project, not affiliated with Team Cherry.

## Install

**Windows:** download the zip from *Releases*, extract it, run `Hallownest Tracker.exe`. Nothing else to install. Windows may warn that the program is not signed: *More info* → *Run anyway*.

**Any system:** install [Node.js](https://nodejs.org) 20.15+, then run `npm start` (or `Lancer le tracker.bat` on Windows, `./start.sh` on Linux/macOS).

Your browser opens on http://localhost:4112. Keep the window open while you play.

## Features

- Completion computed from your save, next to the value shown by the game.
- **Suggested next goal**: the easiest thing you can do right now. Purchases from the same NPC are grouped into one trip.
- What is blocked and why, resource tips, Essence plan, missing abilities.
- 1102 items in 8 tabs: 112 %, collection, secrets, bosses, Hunter's Journal, Godhome, endings, Steam achievements.
- Click an item to open its sheet: where it is, what blocks it, and the map from the [Hollow Knight Wiki](https://hollowknight.wiki) (needs Internet).
- **Around you**: what is left in your current area, in one click. Search with `/`, browse with the arrow keys.
- **Steam achievements**: the 63 achievements of your Steam account, read from the Steam client on your computer, with your progress from the save and the ones that need a new run.
- English and French, using the game's official names.
- Game icons, read from your own copy of the game at first launch (a few seconds). If the game is not found, the page asks for its folder or `.exe`. They are not distributed here.

## Privacy and safety

- Read-only: the tracker never writes to your save folder.
- It only listens on your own computer (`127.0.0.1`) and sends nothing anywhere. The only outgoing requests fetch wiki pages and images, when you open an item or a map.
- The game folder and the Steam achievement files (`Steam/appcache/stats`) are only read. Icons and wiki results are cached in your user cache folder.

The game saves at benches, on quit, and after some events: the tracker follows that pace.

## Settings

| Variable | Role | Default |
|---|---|---|
| `PORT` | Port | `4112` |
| `HK_SAVE_DIR` | Save folder | the game's folder |
| `HK_GAME_DIR` | Game folder, for the icons | Steam, GOG or Xbox, found automatically |
| `HK_CONFIG_DIR` | Settings folder | the system's settings folder |
| `HK_CACHE_DIR` | Cache folder | the system's cache folder |
| `HK_NO_OPEN` | Set to `1` to not open the browser | |

If the game is not found, or its version is not supported, neutral icons are shown instead. Icons are tested with the Steam version 1.5.12620 (Unity 6).

Windows is the tested platform. Linux and macOS use the game's standard save paths but have not been tested.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). `npm test` runs the tests, `npm run release` builds the Windows zip (Windows, Node.js 25.5+).

## License

Code and data: [GPL-3.0](LICENSE). The game's icons and names belong to Team Cherry and are not covered. See [CREDITS.md](CREDITS.md).
