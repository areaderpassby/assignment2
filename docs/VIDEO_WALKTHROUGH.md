# Lumenfall — Video Walkthrough Plan (10–20 minutes)

> **Use this as a preparation guide, not a teleprompter.** The brief asks for an honest, reflective walkthrough in your own voice. Read the code and tests before recording, replace every bracketed prompt with your own experience, and state your real name and course details in the introduction. The target below is about **17–19 minutes**.

## Before you record

- [ ] Run `npm install`, `npm test`, `npm run lint`, `npm run test:seeds` and `npm run dev` once. Confirm the last test run is green.
- [ ] Open the game at **http://127.0.0.1:4173/** in a clean browser window (no unrelated tabs, notifications or personal bookmarks).
- [ ] Open the project folder in Visual Studio Code. Close or enlarge the terminal so text is readable at 1080p; increase editor font size to about 16–18 px.
- [ ] Have these files ready in tabs: `tests/game.test.js`, `src/js/core/game.js`, `src/js/app.js`, `src/js/core/world.js`, `src/js/ui/presenter.js`, `tests/save-store.test.js`, `tests/fullscreen.test.js`.
- [ ] Use Canvas Studio if required by your course, or another recorder (e.g. OBS) with clear microphone audio and a small file size. Make a 15-second test recording to check voice and visibility.
- [ ] Keep a glass of water nearby. The recording must be **between 10:00 and 20:00 at normal speed**. Do not speed it up after recording.

## Time budget

| Time | Topic | Required-order coverage |
| --- | --- | --- |
| 00:00–01:15 | Introduction | Name, course id, game name, objective |
| 01:15–03:15 | Play the game | Game logic, controls, objective, hazards and items |
| 03:15–06:15 | Code structure | Files/folders, architecture, command flow, an example |
| 06:15–14:00 | Tests → code walkthrough | Start with Game tests, then the other classes and Web API mocks |
| 14:00–16:15 | Challenges and design changes | What was difficult and how it was handled |
| 16:15–17:45 | Learning and reflection | Insights, surprises, what to do differently |
| 17:45–18:45 | Final checks and close | Live demo/tests and summary |

---

## 00:00–01:15 · Introduction

Turn on the camera briefly if you are comfortable, then share the welcome screen or VS Code.

**Say in your own words:**

- “Hello, my name is **[your full name]**, my course id is **[your course/student id if required]**, and this is my BTH012 Assignment 2 web adventure game.”
- “The game is called **Lumenfall — The Last Greenhouse**.”
- “The Heartbloom has gone dark. The player is a lamplighter who has to recover **three Aurora Shards** from an overgrown glass garden and carry them to the Heartbloom at the far north-east edge. Losing all eight vitality ends the run.”
- “It is built only with vanilla JavaScript ES modules, HTML5 DOM APIs and external CSS. There is no runtime framework or build step.”
- “I will first show the game, then the code structure, then walk through the tests first and connect them to the implementation. I will finish with challenges, learning and reflection.”

Keep this short. Do not read a résumé.

## 01:15–03:15 · Game logic and a short play demo

Share the browser at `http://127.0.0.1:4173/`.

1. **Welcome screen (00:15).** Point out the title, the objective in the story, the three feature summaries and the **How to play** button. Open the guide briefly to show that it explains controls and hazards; close it.
2. **Start (00:15).** Press **Enter the greenhouse**. Note that this button calls `Game.start()` and changes the status from `ready` to `playing`. Point out the HUD, the fogged map, the vow tracker, the satchel and the journal.
3. **Move and explore (00:35).** Use `WASD` or arrow keys. Show that a step clears the mist around you, updates the location heading and description, increments turns and adds a journal entry. Use the on-screen compass pad for one touch-control demonstration. Type `help` or `move north` in the command field and submit it to show the third input method.
4. **Hazards and items (00:35).** Point out symbols on revealed tiles and explain what you are looking for:
   - **Aurora Shard** — collect three. Stand on it and press `E` or **Interact**.
   - **Thornveil** — blocks entry; stand beside it and click **Cut briar** on the Moon Sickle. The Sickle is reusable and clears every adjacent briar for no vitality.
   - **Mirepool** — passable but costs 1 vitality every time you enter. The player must choose whether a longer route is safer.
   - **Gloomling** — move into it to attack. Two hits defeat it; the first hit leaves it alive and it counterattacks for 1. Bumping again finishes it without another counterattack.
   - **Sunpetal Tonic** — restores 3 vitality, up to 8; it is not consumed at full health.
   - **Cracked Prism + Dawn Thread** — click **Attune** on the prism while carrying Dawn Thread. They become a **Starlight Lens**. Using **Unveil** on the Lens removes every Gloomling and reveals the whole map.
5. **Win/loss (00:15).** Explain: with `3/3` shards, interact at the Heartbloom to win; if vitality reaches 0, the run is lost. The result dialog can grow a new garden, retry the same seed after a loss, or review the map.

**Tip:** if your random run has not found the objects you want to show, keep the natural gameplay honest and use the guide dialog for hazards/items not yet encountered. You do not need to finish the game during the demo; the test and code walkthrough is the main part of the video.

## 03:15–06:15 · Code structure and command flow

Switch to VS Code and show the project tree or the structure section of `README.md`.

### Folder-by-folder narration

- **`src/index.html`** — three visual areas: welcome screen, game screen and native dialogs (guide, new-game confirmation, result). There are no inline styles and no inline event handlers. The map is an empty `#world-map` container in HTML; JavaScript fills it with the 99 Location tiles.
- **`src/styles/`** — six external stylesheets: design tokens, reset/base, welcome, game, dialogs and animations. This is where the layout, graphical polish and motion live.
- **`src/js/core/`** — the rules, with no DOM access:
  - `random.js`: seeded Mulberry32 generator; `createRunSeed()` uses Web Crypto when available.
  - `world.js`: builds the seeded maze, places stories and hazards, and provides generators/BFS/fog helpers.
  - `location.js`, `item.js`, `items.js`, `hazards.js`, `player.js`: data and behaviour for tiles, items, hazards and the player.
  - `game.js`: orchestrates state, validates commands, resolves combat/items, detects win or loss and serialises snapshots.
  - `commands.js`: parses typed commands and maps keys.
- **`src/js/platform/`** — `SaveStore` wraps `localStorage`; `FullscreenController` wraps `requestFullscreen`/`exitFullscreen`. Both contain failures so gameplay does not break.
- **`src/js/ui/presenter.js`** — pure functions that turn `World`/`Player` state into escaped HTML strings for the map, pips, quest, inventory, journal and results.
- **`src/js/app.js`** — the only file that reads and changes the live page. It caches elements, attaches click/keyboard/submit listeners, asks `Game` to process an action, asks the presenter to render, persists a snapshot and opens result dialogs.
- **`tests/`** — 11 Vitest spec files (125 tests). `scripts/check-solvability.js` is a separate QA planner that proves generated gardens are winnable.

### The command path (show, don't just tell)

Open `src/js/app.js` around `handleKeydown` and the `runAction` method, then `Game.command` → `Game.move` in `src/js/core/game.js`.

Explain this example in about 30 seconds:

> “When I press `W`, `commandForKey('w')` returns `move north`. The keydown listener skips inputs, open dialogs and modified keys, prevents the browser's default scroll, and calls `runAction(() => this.game.command('move north'))`. `Game.command` parses the text and dispatches to `Game.move('north')`. If the target tile is valid, the player moves, hazards apply, a turn is spent, a 3×3 area is revealed and win/loss is checked. `runAction` then compares which tiles are newly discovered, re-renders the DOM, saves a snapshot and announces the messages. The core never touches the document.”

Point out one generator: `World.neighbors` or `distanceEntries` in `world.js` uses `*` and `yield`, and is consumed with `for…of`/spread in `Game.cutAdjacentThornveil` and placement. Point out one arrow function in `items.js`, e.g. Tonic `use: ({ player }) => { … }`, and say why: the action map makes item behaviour data-like and injectable without `switch` statements in `Game.useItem`.

## 06:15–14:00 · Tests first, then the matching implementation

Switch to the terminal and run `npm test` once. Say the result: 11 files, 125 tests passed. Keep the terminal visible for a few seconds. Then open the test files in the order below.

### 06:15–09:30 · `tests/game.test.js` → `src/js/core/game.js`

This is the most important section and should get about three minutes. Do **not** read every line; explain groups of behaviour and map each group to the method that implements it.

1. **`describe('Game lifecycle')`**
   - “`builds a ready garden…` expects a fresh game to be `ready`, with 8 health and the starting Sickle, Tonic and prism, and 90 fog tiles. In `Game.constructor` I create the World, Player and reveal just the gate area.”
   - “`enters play only when start is called once` verifies that `start()` writes the opening lore and vow and changes status to `playing`; calling it again fails. This ensures the welcome screen is a real gate, not decoration.”
2. **`describe('Game movement and fog of war')`**
   - “The clear-neighbour test expects position, turn count, visited flag, log and newly revealed tiles to change. That is `Game.move`: look up the direction, read the target through `World.at`, call `Player.moveTo`, call `World.revealAround`, increment `turns`.”
   - “The blocked tests cover water/thicket, a missing direction and stepping off the grid; they must not spend a turn. `Game.move` returns before changing state.”
3. **`describe('Game interaction and objectives')`**
   - “Collecting shards uses `interact`: it removes `location.items`, adds them to `player.inventory`, increments shard count and writes a special journal message. The Heartbloom test calls `interact` first at 0/3 and expects refusal; after adding three shards it expects `won`. This keeps the win condition in one place.”
4. **`describe('Hazards and combat')`**
   - Mirepool test: `move` calls each non-blocking hazard's `apply`; the Mirepool subclass calls `player.takeDamage(1)`. Health clamped to zero; `_checkLife` changes status to `lost` and later commands are rejected. 
   - Thornveil test: target has `blockingHazard`, `Thornveil.apply` returns blocked; then `Game.useItem('moon-sickle','use')` runs the Sickle's arrow action `cutAdjacentThornveil`, which uses the `World.neighbors` generator and calls `world.removeHazard`. The Sickle is not consumed; the next move succeeds.
   - Gloomling test: `Gloomling.apply` delegates to `Game.strikeGloomling`. First bump reduces 2→1 HP and calls `player.takeDamage(1)`; second reduces 1→0 and removes the hazard without a counterattack; the third move enters the tile. This is why combat is bump-based and predictable.
5. **`describe('Item actions and crafting')`**
   - “The tonic test first uses it at full health and expects no consumption and no turn spent; after taking damage it restores 3 and consumes one copy. The action result object contains flags, so `Game.useItem` does not need to know about each item type.”
   - “The prism test shows the combination: without Dawn Thread, `attune` fails safely; with it, the action returns `consumeIds` for the prism and thread and `produceIds` for the Lens. `Game.useItem` performs those inventory changes. The Lens test then calls `unveilGarden`: it walks every Location using the `[Symbol.iterator]` generator, removes Gloomlings, calls `revealAll`, and `useItem` consumes the Lens. A spare lens is kept if there is nothing left to unveil.”
6. **`describe('Game textual commands')`**
   - “Typed commands go through `parseCommand`, then the same methods as clicks/keys. This test checks `move <direction>`, `help`, `drink tonic`, `attune prism` and `inspect shard`, plus unknown or incomplete input.”
7. **`describe('Save snapshots')`**
   - “The snapshot test serialises a run, passes it through JSON and restores with `Game.fromSnapshot`. It compares `snapshot()` outputs and runs the same move on both games. Another test saves after one Gloomling hit to prove partial HP survives. Validation tests feed null, wrong version, invalid status, negative turns, out-of-range health, off-map player, unknown items/hazards and expect an error.”

**Design choice to say aloud:** “Game returns small result objects rather than manipulating HTML. That made every branch testable in Node and made the browser layer replaceable.”

### 09:30–11:15 · `tests/world.test.js` → `src/js/core/world.js`

- **Generation:** `new World({ seed })` builds an 11×9 array of `Location` instances. The same seed produces the same signature; another seed differs. DFS carving visits a 5×4 lattice, opens four extra loops; every walkable tile is reachable from the start. The start is at `(1,7)`, the goal at `(9,1)`, and 43 tiles are walkable.
- **Placement:** exactly 3 shards, 2 extra tonics, 1 Dawn Thread; 3 Thornveils, 4 Mirepools and 3 Gloomlings. Items and hazards never overlap and none is on the gate or Heartbloom. Shards come from low, middle and high BFS distance bands.
- **Generators/helpers:** `[Symbol.iterator]`, `neighbors`, `passableNeighbors`, `distanceEntries`, `distancesFrom`, `revealAround`, `revealAll`.
- **Design choice:** “Because layout depends only on the seed, a save needs no map geometry. `fromSnapshot` regenerates the static garden from the seed and only restores the dynamic parts.”

### 11:15–12:15 · `world.test.js`/`player.test.js`/`hazards.test.js`/`item.test.js`/`location.test.js`

Move quickly through the smaller major-class specs, linking each expectation to one piece of code:

- **Player:** inventory counts, removal of one copy, damage floor at 0, healing cap at max, `moveTo` stores coordinates and Location.
- **Hazard:** base class no-op; Thornveil blocks; Mirepool drains exactly 1; Gloomling delegates and saves HP; `createHazard` maps type strings and rejects unknown types. This is inheritance and polymorphism rather than type checks in `Game`.
- **Item:** `Item.perform` invokes the selected arrow function with context; unknown action returns a safe failure; the catalogue creates independent instances; `STARTING_ITEM_IDS` is the starting kit. Mention `Object.freeze` on actions and constants.
- **Location:** stores terrain/name/description, `items` and `hazards` arrays, discovery/visited flags; getters expose the first blocking hazard and whether a living monster is present; add/remove helpers.

### 12:15–14:00 · Supporting tests and Web API mocks

- **`commands.test.js` / `random.test.js`:** parsing variations and aliases; deterministic Mulberry32 sequences; unsigned seed normalization; `pick`/`shuffle` do not mutate input. Show the `vi.stubGlobal('crypto', { getRandomValues })` mock: run-seed creation is testable and falls back to time/random.
- **`presenter.test.js`:** open `tests/presenter.test.js` and `src/js/ui/presenter.js`. Highlight:
  - 99 cells and 90 fogged at start.
  - The fog-leak test scans hidden tile markup and expects no item names, hazard names or location names. `renderTile` returns early for undiscovered tiles and only outputs a generic “Unexplored ground” label.
  - Escape test: journal text containing `<script>` is escaped; `escapeHtml` protects attributes and text.
  - Inventory grouping uses `reduce` into a `Map`, so three shards become one card with `×3`.
  - The result strings check victory/defeat variants don't both render.
- **`save-store.test.js`:** show `vi.stubGlobal('localStorage', storage)` with `vi.fn()` getItem/setItem/removeItem. It catches missing/malformed JSON, quota and blocked errors, and round-trips a real `Game.snapshot()`. This is one of the assignment's required Web API mocks.
- **`fullscreen.test.js`:** show the fake `document` and `requestFullscreen`/`exitFullscreen` mocks; cover enter, exit, custom target, missing methods and rejected permission. This is the second Web API mock.
- Finish with `npm run lint` and `npm run test:seeds`: “ESLint is the course config with zero errors/warnings; the planner plays 503 generated gardens to victory with zero failures.”

## 14:00–16:15 · Challenges and how they were addressed

Choose **two or three concrete difficulties you actually understand and can honestly describe**. The following prompts are based on the real design; adapt them to your own experience rather than claiming something you did not think about.

- **Separating rules from the DOM.** “A challenge was making tests fast and reliable without jsdom. I moved every rule into classes in `core/` and made `presenter.js` return strings; `app.js` became the only DOM glue. That is why 125 tests run in under a second in Node, while browser checks are separate.”
- **Making the maze random but always solvable.** “Pure random walls could isolate a shard. I carved a spanning maze with randomized DFS, added loops so there are route choices, placed shards only on reachable cells, gave the player a reusable Sickle, and wrote a deterministic planner to fuzz-check hundreds of seeds. The planner found no failures.”
- **Saving without storing the whole map.** “Instead of serialising every generated name and description, the snapshot stores the seed plus dynamic state. `fromSnapshot` regenerates the deterministic layout then overwrites items, hazards, HP, discovery and visited flags. The round-trip tests caught subtle issues such as damaged Gloomling HP and the visited trail. I validate the snapshot version and bounds before accepting it.”
- **Crafting without hard-coding types in `Game`.** “Item effects are arrow functions that return data describing consumption/production. `Game.useItem` only applies those instructions. This let the prism create the Lens through a result object rather than an `if (item.id === ...)` chain.”
- **Maintaining fog of war and accessibility.** “The renderer must not leak hidden content into labels or markup. A test explicitly checks that hidden tile HTML contains no names, items or hazards. I also added result announcements and reduced-motion handling.”

Mention a plan change if it is true for you: for example, “I originally considered giving each hazard its own movement code, but moved it behind `Hazard.apply` and `Game.strikeGloomling` so `Game.move` only coordinates.” If you personally would describe a different struggle (e.g. CSS layout or scope of JavaScript), say that instead. Honesty is part of the rubric.

## 16:15–17:45 · Learning and reflection

These are **prompts**, not words to read automatically:

- “The biggest thing I learned was how far vanilla JavaScript goes when the domain model is clear: generators for traversal, arrow functions for behaviours, classes for state, and pure render functions.”
- “I was surprised that **[fill in something genuinely surprising — for example how compact the seeded save became, how much of the layout CSS handles without JavaScript, or how hard it was to keep fog labels from leaking hidden information]**.”
- “Testing browser APIs in Node taught me to isolate platform access; a thin adapter plus a mock is easier to reason about than trying to simulate a whole browser.”
- “If I did it again, I would **[own reflection: e.g. start the presenter tests earlier, add a seed-sharing URL, plan mobile inventory scrolling sooner, build a scripted playthrough sooner]**.”
- “The walkthrough itself helped me check that I can explain every line. The main thing I want the marker to see is that tests describe behaviour and the implementation has a clear reason for its structure.”

Avoid a generic “I learned a lot about JavaScript”. Give one specific insight and one specific improvement.

## 17:45–18:45 · Final checks and close

- Return to the terminal and run `npm test` or point to the already visible green result; run `npm run lint` if time allows.
- Show `npm run test:seeds` output briefly: 503 runs, `failureCount: 0`.
- Show the guide or GitHub Pages/local URL once more.
- Close: “Thank you for watching. Lumenfall is a complete vanilla JavaScript web adventure with a welcome screen, graphical DOM game, five major domain classes, seeded generation, item crafting, combat, persistence and an automated test suite. I am **[your name]** and this was my BTH012 Assignment 2 walkthrough.”

## Quick answers you should be able to give if asked

- **Why a seed?** It makes procedural generation reproducible for tests, saves and retries. `new World({ seed: 12345 })` twice gives identical layouts.
- **Why generators?** Traversal is expressed once as a lazy sequence (`yield`), so neighbours, BFS, Sickle clearing and rendering all consume the same abstraction. `World.distancesFrom` is implemented by consuming `distanceEntries`.
- **Why arrow functions in `Item.actions`?** They capture no `this`, read naturally as behaviour values in a map, and can be passed context from `Game`; no action-name `switch` is needed.
- **Fog safety?** `renderWorldMap` never outputs a location's name, item icons or hazard icons until `discovered` is true. A presenter test verifies the 90 hidden tiles contain none of those strings.
- **What exactly is mocked?** `localStorage` methods, Fullscreen API on document/target, and `crypto.getRandomValues`. They are mocked at the global/object boundary with `vi.stubGlobal`/`vi.fn`, not by changing production behaviour.
- **What if `localStorage` fails or is full?** `SaveStore` catches the exception and returns `false`; `App` shows “Local save unavailable” and gameplay continues. Tests cover quota and SecurityError-like getter failures.
- **How do fullscreen and touch work?** Fullscreen calls `requestFullscreen()` on `document.documentElement` or `exitFullscreen()` on the document; a `fullscreenchange` listener updates the button. Touch buttons are ordinary buttons handled by click, with 43 px pads on mobile and `touch-action: manipulation`.
- **How does the Heartbloom win condition avoid false wins?** `Game.interact` checks `player.shardCount >= REQUIRED_SHARDS` at the goal. `Game.move`/other methods never set `won`; a test verifies refusal at 0/3 and success after three.

## After recording

1. Watch the recording once and check: beginning has your name and course id; duration is 10:00–20:00; text is legible; the microphone is clear; you covered topics in the required order; no private information or notification appears.
2. Export at a small file size with clear audio (Canvas Studio, or 720p/1080p at modest bitrate). The brief permits other recording software if the file is small and audio is good.
3. Upload the video to Canvas Studio / the assignment submission as instructed by your course, together with the GitHub commit URL and playable GitHub Pages URL. See `docs/SUBMISSION_GUIDE.zh-CN.md`.
