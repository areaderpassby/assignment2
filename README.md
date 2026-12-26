# Lumenfall — The Last Greenhouse

**BTH012 Assignment 2 · A web adventure game · Vanilla JavaScript + HTML5 DOM + CSS**

> The Heartbloom has gone dark. Take up your lantern, chart a procedurally generated glass garden, recover three Aurora Shards, and wake the sleeping Heartbloom before the last light goes out.

![Lumenfall welcome screen](docs/screenshots/welcome-desktop.png)

| A journey through the glass garden | The Heartbloom awakens |
| --- | --- |
| ![Mid-expedition game screen](docs/screenshots/game-journey.png) | ![Victory dialogue](docs/screenshots/victory-dialog.png) |

More screenshots, including the built-in guide and the touch layout, are in [docs/screenshots](docs/screenshots).

## Highlights

- **A complete, original game** — explore an 11 × 9 maze, manage vitality, fight or outwit Gloomlings, clear Thornveil, cross Mirepools, find three Aurora Shards and carry them to the Heartbloom.
- **A new garden every run** — a seeded, deterministic generator builds a connected maze, names its locations, places three shards, two extra tonics, Dawn Thread, ten hazards and the Heartbloom.
- **Advanced gameplay without a framework** — fog-of-war exploration, turn-based movement, bump combat, a two-item crafting puzzle, optional total map reveal, risk/reward path choices and autosave/resume.
- **Graphical throughout** — 31 hand-authored SVG illustrations and textures, a fully responsive layout, and no bitmap art or UI framework. The DOM map is built tile by tile from JavaScript.
- **Keyboard, touch and typed commands** — WASD/arrow keys, a touch compass pad, clickable inventory actions and a command line that accepts `move north`, `interact`, `use tonic`, `attune prism`, `unveil`, `inspect shard` and `help`.
- **Designed for the rubric** — a welcome screen, objective before play, Fullscreen API, external stylesheets only, multiple CSS animations, semantic HTML, live-region announcements, focus styles and reduced-motion support.
- **Tested and lint-clean** — 125 Vitest assertions across 11 spec files, Web API mocks, zero ESLint errors or warnings, and a solvability fuzz check that plays hundreds of generated gardens automatically.

## Play the game

### 1. Run it locally

Requirements: **Node.js 20 or newer** and npm. The project was verified with Node.js 24.22.0; the GitHub Actions workflow uses Node.js 22.

```bash
npm install
npm run dev
```

Open **http://127.0.0.1:4173/** in a modern browser.

There is **no build step**: the game is native HTML, CSS and ES modules. Serving over HTTP is required because browsers do not load ES modules from `file://`.

### 2. Run it from the command line

```bash
npm install
npm test           # 125 Vitest tests
npm run lint       # ESLint, zero errors / zero warnings
npm run check      # lint + tests
npm run test:seeds # automated solvability check across generated gardens
```

Optional: `npm run watch` starts Vitest in watch mode. The local server accepts another port with `npm run dev -- 8080` (or `PORT=8080 npm run dev`), though the examples above use 4173.

### 3. Publish with GitHub Pages

The repository includes [.github/workflows/static.yml](.github/workflows/static.yml). It runs linting, unit tests and the solvability check, then deploys the contents of `src/` through GitHub's official Pages actions.

1. Create a **public** repository on GitHub (for example `bth012-a2`). Do not add another README or `.gitignore` on GitHub, because this project already contains them.
2. From this project folder, push the existing local repository:

   ```bash
   git status
   git push -u origin main
   ```

   If you downloaded a fresh copy without a `.git` folder, run:

   ```bash
   git init -b main
   git add .
   git commit -m "Complete Lumenfall web adventure game"
   git remote add origin https://github.com/<your-username>/<your-repository>.git
   git push -u origin main
   ```

3. On GitHub open **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions**.
4. Open the **Actions** tab and wait for **Deploy Lumenfall to GitHub Pages** to finish. If the workflow did not start automatically, choose **Run workflow** on the `main` branch.
5. The playable URL has the form `https://<your-github-username>.github.io/<your-repository-name>/`. Open it, complete the game once, and confirm there are no 404s in the browser Console.

The deployment job only runs for the `main` branch after the verification job passes. Pull requests run verification only. No secrets or environment variables are needed.

## How to play

### Objective

The Heartbloom's three sockets are cold. Explore the glass garden, recover the **three Aurora Shards**, then step onto the Heartbloom at the far north-east edge and press **Interact**. You win only when you offer all three shards.

### Controls

| Action | Keyboard | Touch / mouse | Typed command |
| --- | --- | --- | --- |
| Move north / east / south / west | `W` / `D` / `S` / `A` or arrow keys | Compass pad under the map | `move north`, `move east`, `go south`, `walk west` |
| Interact: take items, inspect the Heartbloom, observe surroundings | `E`, `Enter` or `Space` | **Interact** button / item action button | `interact`, `take`, `collect`, `look` |
| Drink a Sunpetal Tonic | Click **Drink** | Tap **Drink** | `use tonic`, `drink` |
| Clear adjacent Thornveil | Click **Cut briar** | Tap **Cut briar** | `cut`, `clear briars`, `use moon sickle` |
| Combine the prism and thread | Click **Attune** on the Cracked Prism | Tap **Attune** | `attune`, `attune prism` |
| Use the crafted lens | Click **Unveil** on the Starlight Lens | Tap **Unveil** | `unveil`, `use lens` |
| Inspect a key item | Click **Inspect** | Tap **Inspect** | `inspect shard` / `inspect thread` |
| Toggle fullscreen | **Fullscreen** button | Tap the fullscreen icon | — |
| Close the guide / return to play | `Esc` | Tap the close button | — |

Keyboard shortcuts are ignored while you type in the command field or while a dialog is open. Holding a key does not auto-repeat moves, so each turn is a deliberate choice.

### The garden's rules

| Element | Behaviour |
| --- | --- |
| **Aurora Shard** ×3 | Hidden in early, middle and far distance bands. Collect all three. Each uses one inventory slot. |
| **Heartbloom** | The north-east goal. Interacting without three shards explains what is missing; interacting with 3/3 wins the run. |
| **Sunpetal Tonic** | Restores 3 vitality, up to the maximum of 8. You start with one and can find two more. A tonic is not consumed at full health. |
| **Moon Sickle** | Reusable. Clears **every adjacent Thornveil** in one action and never costs vitality. |
| **Cracked Prism + Dawn Thread** | Use **Attune** on the prism while carrying Dawn Thread. Both are consumed and a one-use **Starlight Lens** is created. |
| **Starlight Lens** | Use **Unveil** once to banish every remaining Gloomling and reveal the whole garden. If everything is already revealed and every Gloomling is gone, the lens is kept. |
| **Mirepool** | Passable. Every entry drains 1 vitality, including re-entering the same tile. It is often worth taking a longer route. |
| **Thornveil** | Blocks entry. Stand on an adjacent tile and use the Moon Sickle; the briar itself costs no vitality to clear. |
| **Gloomling** | Blocks entry. Moving into it strikes with your lantern. Hit 1 reduces it to 1 of 2 vitality and it counterattacks for 1; hit 2 defeats it with no counterattack. |
| **Reaching 0 vitality** | Ends the run immediately. You can retry the same garden seed or grow a new garden. |

### Useful strategy (optional spoilers)

- Explore methodically: stepping next to a tile uncovers it, and the journal tells you when an item lies underfoot.
- Dawn Thread is optional, but finding it lets you turn the Cracked Prism into the Starlight Lens. The Lens removes three potential counterattacks and uncovers every Shard.
- Mirepools are the main vitality tax. A slightly longer loop around one is often cheaper than walking straight through it.
- Because the generator always carves a spanning maze, every walkable tile is reachable. Thornveil can always be cleared from an adjacent tile with the reusable Sickle.

## Project structure

```text
bth012-a2/
├─ .github/workflows/static.yml   # lint + test + solvability check → GitHub Pages
├─ docs/
│  ├─ DESIGN.md                   # written design specification (Part A material)
│  ├─ Lumenfall-Design-Document.pdf
│  ├─ VIDEO_WALKTHROUGH.md        # timed 10–20 minute presentation plan
│  ├─ SUBMISSION_GUIDE.zh-CN.md   # 中文推送、录屏和 Canvas 提交清单
│  └─ screenshots/                # real browser captures used in this README
├─ scripts/
│  ├─ serve.js                    # tiny zero-dependency static server
│  └─ check-solvability.js        # deterministic planner; proves generated gardens are winnable
├─ src/
│  ├─ index.html                  # welcome screen, game screen, guide, confirm & result dialogs
│  ├─ assets/
│  │  ├─ images/                  # hand-authored SVG items, hazards, Heartbloom, player, title art
│  │  ├─ tiles/                   # six SVG terrain/fog textures
│  │  └─ ui/                      # SVG interface icons
│  ├─ styles/                     # external stylesheets only: tokens, base, welcome, game, dialogs, animations
│  └─ js/
│     ├─ app.js                   # DOM event wiring, rendering, keyboard/touch, autosave, dialogs
│     ├─ core/
│     │  ├─ constants.js          # world size, directions, ids, health/reward constants
│     │  ├─ random.js             # SeededRandom (Mulberry32), Web Crypto run seed, formatSeed
│     │  ├─ item.js               # Item: properties + frozen action map + perform()
│     │  ├─ items.js              # Item definitions and factories (actions are arrow functions)
│     │  ├─ player.js             # Player: position/location, health, inventory, helpers
│     │  ├─ location.js           # Location: terrain, items[], hazards[], discovery state
│     │  ├─ hazards.js            # Hazard + Thornveil, Mirepool, Gloomling subclasses
│     │  ├─ world.js              # World: maze generation, placement, generators, reveal / BFS helpers
│     │  ├─ commands.js           # parseCommand, resolveItemQuery, commandForKey
│     │  └─ game.js               # Game: flow, movement, combat, item effects, win/loss, snapshot
│     ├─ platform/
│     │  ├─ save-store.js         # localStorage wrapper with graceful failure
│     │  └─ fullscreen.js         # FullscreenController around the Fullscreen API
│     └─ ui/
│        └─ presenter.js          # pure string-rendering functions + escaping, no DOM globals
├─ tests/                         # 11 spec files / 125 tests
├─ eslint.config.mjs              # the course-provided ESLint config (unchanged)
├─ vitest.config.js               # test globals + node environment
├─ package.json / package-lock.json
└─ README.md
```

## Design and architecture

### Required classes and their roles

| Class | File | Responsibility |
| --- | --- | --- |
| **Game** | `src/js/core/game.js` | Owns play state (`ready → playing → won/lost`), the World, Player, turns and journal. Exposes `start`, `move`, `interact`, `useItem`, `command`, `strikeGloomling`, `unveilGarden`, `cutAdjacentThornveil`, `snapshot` and `Game.fromSnapshot`. Every state change is processed here before the DOM is refreshed. |
| **World** | `src/js/core/world.js` | Builds the 2D `Location` array, carves a connected randomized depth-first maze and four loops, names locations, assigns terrain and places all items and hazards. Exposes iterator/generator helpers (`[Symbol.iterator]`, `neighbors`, `passableNeighbors`, `distanceEntries`) and fog helpers. |
| **Location** | `src/js/core/location.js` | Stores coordinates, terrain style, feature, name/description, `items` array, `hazards` array, `discovered` and `visited`. Provides item/hazard helpers and blocking/monster getters. |
| **Item** | `src/js/core/item.js` + `items.js` | Holds id/name/description/icon/kind and an `actions` map of arrow functions. `perform(action, context)` invokes an action. Factories produce independent instances; definitions include tools, consumables, a material, a craftable and the quest shards. |
| **Hazard** | `src/js/core/hazards.js` | Base class plus subclasses. `apply(context)` implements entry effects: Thornveil blocks, Mirepool drains 1 vitality, Gloomling delegates to Game combat. Gloomlings serialize current HP. |
| **Player** | `src/js/core/player.js` | Holds current location/coordinates, health/max health, inventory array and shard count, with damage/heal clamping and add/remove/find helpers. |

### Gameplay loop

```text
welcome screen
  └─ user presses Enter the greenhouse (Game.start)
       status ready → playing; initial journal vow; first 3 × 3 area revealed
            │
            ├─ key / pad / command → Game.command → move | interact | useItem
            │      ├─ move: validate direction/tile → blocked briar/water/thicket or
            │      │        Gloomling bump → otherwise Player.moveTo; hazard effects;
            │      │        reveal 3 × 3; lose if health reaches 0
            │      ├─ interact: take all items OR check Heartbloom (win at 3/3) OR observe
            │      └─ useItem: invoke arrow action → consume/produce → turns → win/loss check
            ├─ App computes newly discovered tiles → presenter renders map, HUD, quest,
            │  inventory and journal → localStorage autosave (only while playing)
            └─ won/lost → clear save → result dialog → new garden / retry seed / review map
```

`Game` never queries the document. `presenter.js` is also pure: it returns HTML strings and receives plain state. `app.js` is the only place that reads the DOM and attaches listeners. `SaveStore` and `FullscreenController` are isolated so browser APIs can be replaced with mocks in Node tests.

### Advanced JavaScript demonstrated

- **ES modules** split by responsibility (`core`, `platform`, `ui`), with no bundler or transpiler.
- **Classes, inheritance and encapsulation** for the domain model and browser adapters.
- **Arrow functions** for item actions, array pipelines and event listeners.
- **Generators** in `World`: `[Symbol.iterator]`, `neighbors`, `passableNeighbors` and `distanceEntries` are used in production code (rendering, pathfinding, Sickle clearing, lens banishing), not just written for show.
- **Iterators** consumed with `for…of` and spread in `World`, `Game`, `presenter.js` and tests.
- **Functional style** for rendering, grouping inventory with `reduce`/`Map`, filtering hazard types, computing stat rows with `map`/`join`, and for collecting newly discovered tiles. Generator BFS uses a queue while `presenter.js` uses a mostly declarative style.
- **Regular expressions and template literals** for command parsing and safe HTML construction.
- **Immutability where it matters**: `Item.actions`, `DIRECTIONS`, constants, item IDs and hazard types are frozen. Runtime game state remains explicitly mutable through methods.
- **Web platform APIs**: DOM, `KeyboardEvent`, `HTMLElement.dataset`, `<dialog>` modal, Fullscreen API, `localStorage`, Web Crypto `getRandomValues` (with fallback) and CSS animations.

### Procedural generation and winnability

1. Start from a 5 × 4 node lattice (odd coordinates inside an 11 × 9 grid).
2. Randomized depth-first search (iterative stack, shuffled neighbours) carves a spanning maze. Four additional walls are removed to make loops and give alternate routes.
3. Terrain and names are drawn from a seeded Mulberry32 stream, so the same seed recreates the same garden exactly; different seeds give different layouts and content.
4. Shards are selected from low, middle and high distance bands measured by BFS from the start. Extra tonics and Dawn Thread use separate bands. Hazards are placed only on the remaining, unoccupied walkable tiles, with Gloomlings at least four moves from the gate.
5. All walkable tiles are connected by construction. Sickle is reusable, so Thornveil never creates an unwinnable block. The deterministic QA planner in `scripts/check-solvability.js` solved **503 / 503** tested seeds with zero failures (minimum finishing vitality 4; longest run 85 turns).

### Persistence

`Game.snapshot()` records the seed, status, turns, player position/health/inventory ids, discovered and visited tiles, each tile's remaining items and hazards (including damaged Gloomling HP), and the recent journal. `Game.fromSnapshot()` validates the version and structure, regenerates the static maze from the seed, then restores dynamic state. Because generation is deterministic, saves stay small and reloads are exact.

`SaveStore` writes to `localStorage` under `lumenfall.save.v1`, fails silently if storage is missing/blocked/full (the game remains playable), and the welcome screen offers **Continue journey** only for a valid, still-playing snapshot. Ended runs clear the save. Starting a new garden asks for confirmation if a run is already in progress.

## Testing and quality

### Test suite

Run `npm test`. Vitest is configured with `globals: true` and the `node` environment. All application logic, presentation strings and platform adapters are testable without a browser. Browser-level checks were separately performed with headless Chrome at 1920×1080, 1440×900, 1366×768 and 390×844; no runtime, console or network errors were reported.

| Spec file | Tests | What it protects |
| --- | ---: | --- |
| `tests/game.test.js` | 30 | Lifecycle, movement, fog, blocked tiles, pickups, Heartbloom victory, mire death, Sickle, two-hit combat, tonic, prism crafting, Lens, typed commands, snapshot round-trips and corrupt-save rejection |
| `tests/world.test.js` | 14 | Dimensions, deterministic seeds, start/goal, connectivity, unique named terrain, exact content counts, distance bands, generators and reveal helpers |
| `tests/player.test.js` | 7 | Inventory copies, shard counting, damage/heal clamps, location movement |
| `tests/item.test.js` | 7 | Item metadata/actions, arrow-function catalogue, independent instances, starting kit |
| `tests/hazards.test.js` | 8 | Hazard polymorphism, each hazard effect, HP clamping, serialization/factory |
| `tests/location.test.js` | 3 | Location state and collection helpers |
| `tests/random.test.js` | 11 | Seeded sequence, bounds, pick/shuffle immutability, seed normalization, mocked Web Crypto and fallback |
| `tests/commands.test.js` | 10 | Text parsing, item aliases, keyboard mapping, unknown/incomplete input |
| `tests/presenter.test.js` | 22 | 99-cell map, fog non-leakage, tokens/Heartbloom states, HUD pips, quest tips, grouped inventory, journal escaping, result markup |
| `tests/save-store.test.js` | 7 | **Mocked `localStorage`**: save/load/clear, malformed JSON, quota/blocked failures, `Game` integration |
| `tests/fullscreen.test.js` | 6 | **Mocked Fullscreen API**: enter/exit, custom target, unsupported/rejected promises |

### Web API mocks

- `tests/save-store.test.js` installs a mocked global `localStorage` with `vi.stubGlobal` and `vi.fn()` storage methods, then round-trips a real `Game.snapshot()` through it and resumes.
- `tests/fullscreen.test.js` drives a fake `document` with `requestFullscreen`/`exitFullscreen` mocks and a mutable `fullscreenElement`, covering resolved and rejected permission paths.
- `tests/random.test.js` mocks `crypto.getRandomValues` with `vi.stubGlobal`, proving run-seed creation is deterministic under test and falls back safely.

### Styling / accessibility notes

- Every style is in `src/styles/*.css`; there are **no `style=""` attributes, no `.style` assignments and no inline event handlers**.
- Animations are external CSS rules: aurora drift, stars breathing, hero float, orbiting rings, firefly motes, tile discovery flash, explorer bob, hazard hover/flicker, item shimmer, shard float, Heartbloom breathing/glow, spark rotation, dialog rise/backdrop and toast slide. Decorative motion is disabled or minimised under `prefers-reduced-motion: reduce`.
- The map uses `role="grid"`/`gridcell` with descriptive per-tile labels; unknown tiles say only “Unexplored ground”, preventing screen-reader leakage of fog contents.
- Keyboard focus is visible, buttons have labels, dialogs are native modal `<dialog>` elements, and an `aria-live` announcer reads the result of each action.
- Layout uses semantic landmarks (`header`, `main`, `aside`, `section`, `footer`), fluid `clamp()` sizing and narrow-screen breakpoints at 1240, 920, 700 and 410 px.

### Code style

- The course `eslint.config.mjs` is left unchanged. `npm run lint` reports zero errors and zero warnings over source, tests and scripts.
- Code uses two-space indentation, single quotes, no semicolons, `const`/`let`, strict equality, small focused functions and no production dependencies.
- The only packages are the five `devDependencies` supplied by the course template (Vitest, ESLint and their supporting packages).

## Documentation for submission

- [docs/DESIGN.md](docs/DESIGN.md) and [docs/Lumenfall-Design-Document.pdf](docs/Lumenfall-Design-Document.pdf) — Part A design description: game/gameplay, class/function plan, planned `describe`/`it` specs for the six major classes, and the gameplay loop.
- [docs/VIDEO_WALKTHROUGH.md](docs/VIDEO_WALKTHROUGH.md) — a timed 10–20 minute walkthrough plan in the required topic order, starting with the Game tests, then linking tests to implementation. It is a guide: record with your own voice and honest reflections, and use your own name/course details in the introduction.
- [docs/SUBMISSION_GUIDE.zh-CN.md](docs/SUBMISSION_GUIDE.zh-CN.md) — 中文提交指南：本地运行、推送到 GitHub、获取 commit URL、启用 GitHub Pages、录制视频和 Canvas 检查清单。

## Known boundaries and honest notes

- A browser game cannot import Node's `fs` module. Persistence is therefore implemented with the browser-appropriate **`localStorage`** rather than the optional Node file-system variant. It is still real state persistence with reload/resume and failure handling.
- The playable game is static; there is no backend, login, telemetry or external network request at runtime.
- Sound is intentionally not included; the brief makes no audio requirement, and the project avoids autoplay/accessibility surprises.
- GitHub publication, the personal introduction in the video and the Canvas submission must be done by the student from their own accounts. See the Chinese submission guide for the exact remaining steps.

## License

`UNLICENSED` — coursework template; all original game code and SVG art were created for this assignment. Check your course's policy on AI assistance and make sure you can explain every part in the video walkthrough.
