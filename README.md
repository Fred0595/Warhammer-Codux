# Tyranids Field Manual

A static, single-page army reference for Warhammer 40,000 (11th edition Tyranids): datasheets, detachment rules, keyword popups, and an add/remove roster builder. No build step and no dependencies.

## Run it
- **Locally:** open `index.html` in a browser. (Quick Look / Google Drive previews don't run scripts, so use a real browser.)
- **Live-reload:** in VS Code, install *Live Server* and choose "Open with Live Server".
- **Publish:** repo Settings > Pages > Deploy from branch `main` / root. The site works in Safari on iPad.

## Layout
| File | What it holds |
|---|---|
| `index.html` | Page skeleton and section headings |
| `style.css` | All styling (colours are CSS variables at the top) |
| `data/keywords.js` | Keyword popups: `[id, title, category, rule, example]` |
| `data/units.js` | Datasheets: stats, weapons, abilities, points |
| `data/options.js` | Loadout choices (weapon swaps, special weapons) per unit |
| `data/detachments.js` | Detachments, rules, Hyper-adaptations |
| `data/enhancements.js` | All enhancements: points, restrictions (`req`), effects |
| `data/stratagems.js` | All detachment stratagems: CP, phase, target, effect |
| `js/app.js` | Rendering and interaction (rarely needs editing) |
| `tools/import_new_recruit.py` | Rebuilds `data/units.js` from a New Recruit export |
| `tools/import_detachment_sheet.py` | Rebuilds `data/enhancements.js` and `data/stratagems.js` from the detachment spreadsheet |

Script order in `index.html` matters: data files first, `app.js` last.

## Common edits
- **Fix a stat or points value:** edit that unit in `data/units.js`. The `Unit` profile row is `[name, M, T, Sv, W, LD, OC, InSv, Base]`.
- **Add a weapon row:** copy a row in the unit's `Ranged Weapons` / `Melee Weapons` group: `[name, range, A, BS/WS, S, AP, D, keywords]`. Keywords are comma separated and become tappable when a matching id exists in `keywords.js`.
- **Add a keyword popup:** add a row to `KW`. Link it from any rule text with `[[id|label]]`.
- **Add a detachment rule:** copy an entry in `DET` (`data/detachments.js`). Rule lines are `[label, text]`.
- **Add a loadout choice:** copy the `termagants` entry in `data/options.js`.
- **New roster export:** `pip install beautifulsoup4 lxml`, then
  `python3 tools/import_new_recruit.py my_list.html data/units.js` (overwrites `units.js`).

After editing, check the browser console (F12) for errors; a missing comma or bracket will stop the page.

## Known gaps
Stratagem text outside the Command phase, enhancements, Singular Purpose, the Pistol and Hunter Organism keyword rules, and squad sizes above 10 are not added yet. Stats and points were transcribed from rosters and screenshots, so verify against your own codex or app.
