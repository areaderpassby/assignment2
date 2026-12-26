# Lumenfall — The Last Greenhouse

### BTH012 Assignment 2 · Design specification (Part A)

**Theme:** a lantern-carrying lamplighter explores a sleeping glass garden.
**Technology:** vanilla JavaScript (ES modules), HTML5 DOM, external CSS, Vitest, ESLint.
**Play surface:** desktop browser with keyboard, plus responsive touch controls and an optional typed command line.

## 1. Game description and gameplay

The Heartbloom, the flower that keeps the last greenhouse alight, has gone dark. The player is tasked with recovering **three Aurora Shards** scattered through the overgrown glass garden and carrying them to the Heartbloom at the far north-east edge. The objective and the controls are presented on the welcome screen; the run begins only when the player presses **Enter the greenhouse**.

The game is turn-based and played on a seeded, procedurally generated **11 × 9 maze**. Each run produces a different connected layout of moss, fern and stone tiles, named locations, items and hazards. Only the player's immediate surroundings are visible at first. Every valid move reveals a 3 × 3 area, updates the DOM map and adds a line to the field journal. The shards, two extra tonics, Dawn Thread, three Thornveils, four Mirepools and three Gloomlings are placed only on walkable, unoccupied cells. Because the maze is connected and the Moon Sickle is reusable, every generated garden is winnable.

Movement is processed one key press or touch-pad tap at a time. Walking into water, thickets or the edge of the board is refused without spending a turn. **Thornveil** blocks entry until the Moon Sickle is used from an adjacent tile; it clears every adjacent briar for free. **Mirepool** tiles are passable but drain one vitality on every entry. **Gloomling** monsters block entry and are fought by bumping into them: the first lantern hit leaves it at 1/2 vitality and triggers a 1-damage counterattack; the second defeats it. The player starts with 8 vitality, one **Sunpetal Tonic** (+3 vitality, capped at 8) and a **Cracked Prism**. Carrying Dawn Thread to the prism and choosing **Attune** consumes both and creates a one-use **Starlight Lens**, which banishes every remaining Gloomling and reveals the full map. Losing all vitality ends the run. Offering three shards at the Heartbloom wins.

Progress is supported by three interfaces: keyboard/touch commands, clickable inventory actions, and a textual command parser. The welcome screen, semantic HUD, quest tracker, inventory cards, scrolling journal, guide dialog, confirmation dialog and victory/defeat dialogs are all built from DOM elements and styled only by external stylesheets. A seeded run can be saved to `localStorage` and continued after a reload; ended runs clear that save.

## 2. Planned code structure

The project separates the rules from the browser so that the rules can be tested in Node:

| Layer | Planned files | Responsibility |
| --- | --- | --- |
| Domain core | `src/js/core/` — `game.js`, `world.js`, `location.js`, `player.js`, `item.js`, `items.js`, `hazards.js`, `commands.js`, `random.js`, `constants.js` | Pure game rules, seeded generation, parsing, state serialisation. No DOM access. |
| Browser adapters | `src/js/platform/` — `save-store.js`, `fullscreen.js` | Thin wrappers around `localStorage` and the Fullscreen API that return safe failures. |
| Presentation helpers | `src/js/ui/presenter.js` | Pure HTML-string builders for map, HUD pips, quest, inventory, journal and result dialog; includes escaping. |
| Application shell | `src/js/app.js`, `src/index.html`, `src/styles/` | DOM event wiring, rendering into existing elements, dialogs, keyboard/touch input, autosave and CSS motion. |
| Tests and tooling | `tests/`, `scripts/serve.js`, `scripts/check-solvability.js`, `vitest.config.js` | Unit and Web-API-mock tests, local static server and deterministic solvability QA. |

`Game` owns `World` and `Player`; `World` owns a two-dimensional array of `Location` objects, and each `Location` owns arrays of `Item` and `Hazard` objects. Subclasses `Thornveil`, `Mirepool` and `Gloomling` override `Hazard.apply`. `Item.actions` maps action names to arrow functions, which call back into `Game` for board effects. `app.js` calls the domain methods only, then recomputes discovered cells and re-renders with the presenter.

## 3. Gameplay loop

1. **Prepare.** `new Game(seed)` generates the World, creates the Player with the starting kit, reveals the gate's 3 × 3 neighbourhood and stays in `ready`.
2. **Begin.** The start button calls `Game.start()`; `ready → playing`, the vow is written to the journal and the welcome screen is swapped for the game screen.
3. **Read a command.** A key, touch button, inventory card or typed command is routed to `Game.move`, `Game.interact`, `Game.useItem` or `Game.command`.
4. **Resolve the turn.** Moves validate direction and walkability; blocking hazards enter combat or explain a briar. Passable hazards apply their damage. Interact picks up every item at the location or tests the three sockets at the Heartbloom. Item actions may heal, clear briars, consume ingredients and produce the Lens. Successful turns increment `turns`; no-op failures do not.
5. **Check outcomes.** Health at zero sets `lost`; offering 3/3 shards at the Heartbloom sets `won`. Other statuses reject further actions.
6. **Update the view and save.** Newly discovered tiles are compared against the previous render and re-rendered with a reveal animation; HUD, location, quest, inventory and journal are refreshed. A playing run is snapshotted to `localStorage`; an ended run is cleared and a result dialog offers retry, new garden or map review.

## 4. Planned functions in the major classes

Parameters appear in the member signature. `Result` is the common command outcome `{ ok, messages, status, … }`; `Effect` is a hazard result `{ blocked, turnSpent, messages, … }`; `void` means the call changes state without returning data.

| Class | Function / member (parameters) | Returned data | One-line purpose |
| --- | --- | --- | --- |
| Game | `constructor({ seed, width?, height? } = {})` | `Game` | Initialise a ready garden, starting inventory and first reveal. |
| Game | `start()` | `Result` | Move `ready → playing` once and write the opening vow. |
| Game | `move(direction)` | `Result` | Step or bump, apply hazards, spend a turn, reveal tiles and check death. |
| Game | `interact()` | `Result` | Take all local items, test the Heartbloom or observe surroundings. |
| Game | `useItem(itemId, actionName?)` | `Result` | Invoke an item action, consume or produce items, update turn and life. |
| Game | `command(input)` | `Result` | Parse a typed command and dispatch move / interact / use / help. |
| Game | `strikeGloomling(hazard, location, player)` | `Effect` | Resolve one lantern hit and a possible one-damage counterattack. |
| Game | `cutAdjacentThornveil()` | `Effect` | Remove every adjacent Thornveil with the reusable Sickle. |
| Game | `unveilGarden()` | `Effect` | Banish all Gloomlings and reveal the garden once. |
| Game | `snapshot()` | `object` | Serialise seed, status, player, map state, discovered tiles and recent log. |
| Game | `Game.fromSnapshot(snapshot)` | `Game` | Validate a save, rebuild its seed and restore all dynamic state. |
| World | `constructor({ width = 11, height = 9, seed = 1 } = {})` | `World` | Validate odd dimensions and generate a seeded garden. |
| World | `generate()` | `void` | Carve the maze and loops, name tiles and place every story element. |
| World | `at(x, y)` | `Location \| null` | Return the bounds-safe Location at a grid coordinate. |
| World | `[Symbol.iterator]()` | `Iterator<Location>` | Generate every Location row by row. |
| World | `neighbors(location)` | `Generator<Location>` | Generate in-bounds north, east, south and west neighbours. |
| World | `passableNeighbors(location)` | `Generator<Location>` | Generate only walkable neighbours. |
| World | `distanceEntries(start)` | `Generator<{ location, distance }>` | Yield each reachable tile and its BFS distance. |
| World | `distancesFrom(start)` | `Map<string, number>` | Build the id-to-distance lookup used for placement and planning. |
| World | `revealAround(center, radius = 1)` | `Location[]` | Mark a square discovered and return only newly revealed cells. |
| World | `revealAll()` | `Location[]` | Mark every tile discovered and return only newly revealed cells. |
| World | `removeHazard(location, hazard)` | `Hazard \| null` | Remove a specific hazard instance from its Location. |
| Player | `constructor({ x, y, health = 8, maxHealth = 8, inventory = [] })` | `Player` | Create run statistics and the inventory array. |
| Player | `isAlive` (getter) | `boolean` | Report whether vitality is above zero. |
| Player | `shardCount` (getter) | `number` | Count inventory items whose kind is `shard`. |
| Player | `itemCount(itemId)` | `number` | Count carried copies of one item id. |
| Player | `findItem(itemId)` | `Item \| undefined` | Return the first carried item with that id. |
| Player | `addItem(item)` | `Item` | Append one item and return it. |
| Player | `addItems(items)` | `Item[]` | Append several items and return them. |
| Player | `removeItem(itemId)` | `Item \| null` | Remove and return one matching copy, or null. |
| Player | `takeDamage(amount)` | `number` | Reduce health to a floor of zero and return damage taken. |
| Player | `heal(amount)` | `number` | Restore health only up to maxHealth and return amount healed. |
| Player | `moveTo(location)` | `void` | Set x, y and the current Location reference. |
| Hazard | `constructor({ type, name, description, icon, blocksEntry, harmful })` | `Hazard` | Store shared hazard metadata and flags. |
| Hazard | `apply(context)` | `Effect` | Provide the no-op default overridden by subclasses. |
| Hazard | `serialize()` | `{ type }` | Provide the base save representation. |
| Hazard | `Thornveil.apply()` | `Effect` | Block entry and explain the Moon Sickle remedy. |
| Hazard | `Mirepool.apply({ player })` | `Effect` | Drain exactly one vitality without passing below zero. |
| Hazard | `Gloomling.apply({ game, player, location })` | `Effect` | Delegate the bump to `Game.strikeGloomling`. |
| Hazard | `Gloomling.serialize()` | `{ type, hp }` | Preserve current monster vitality in saves. |
| Hazard | `createHazard(type, state = {})` | `Hazard` | Construct a hazard by type or throw for unknown input. |
| Item | `constructor({ id, name, description, icon, kind, actions, actionLabels })` | `Item` | Store metadata and freeze the action map. |
| Item | `hasAction(actionName)` | `boolean` | Check that the named action is callable. |
| Item | `actionNames()` | `string[]` | List available action keys. |
| Item | `actionLabel(actionName)` | `string` | Return a UI label, falling back to the action name. |
| Item | `perform(actionName, context)` | `ItemResult` | Invoke the arrow action or return a safe failure. |
| Item | `createItem(itemId)` | `Item` | Return a fresh item instance from the catalogue; throw if unknown. |
| Location | `constructor({ x, y, terrain, walkable, feature, name, description })` | `Location` | Store tile metadata, empty item/hazard arrays and fog flags. |
| Location | `blockingHazard` (getter) | `Hazard \| null` | Return the first hazard that blocks entry. |
| Location | `hasMonster` (getter) | `boolean` | Report whether a living Gloomling is present. |
| Location | `addItem(item)` | `Item` | Append an item and return it. |
| Location | `addHazard(hazard)` | `Hazard` | Append a hazard and return it. |
| Location | `removeHazard(hazard)` | `Hazard \| null` | Remove a hazard by identity and return it. |

The item catalogue supplies the arrow actions: Sickle `use` → `cutAdjacentThornveil`; Tonic `use` → heal 3; Prism `attune` → require Dawn Thread, consume both, produce the Lens; Lens `use` → `unveilGarden`; Thread and Shard `inspect` → free lore. Supporting non-class functions are `parseCommand(input)`, `resolveItemQuery(query)`, `commandForKey(key)`, `createRunSeed()`, `normalizeSeed(seed)`, `formatSeed(seed)`, `renderWorldMap(world, player, options)`, `renderVitality(health, maxHealth)`, `renderQuest(player)`, `renderInventory(player)`, `renderJournal(log, limit)`, `interactionLabel(location, player)`, `renderResult(details)` and `escapeHtml(value)`.

## 5. Planned test specification

Tests use Vitest with `globals: true` and the Node environment. One spec file is planned per core class or browser adapter; no test imports the DOM. `Game` is tested first because it integrates every rule. Each test name describes expected behaviour; actual assertions (`expect(...)`) are deliberately omitted from this plan as required.

### 5.1 Spec files

`tests/game.test.js`, `tests/world.test.js`, `tests/player.test.js`, `tests/hazards.test.js`, `tests/item.test.js`, `tests/location.test.js`, `tests/commands.test.js`, `tests/random.test.js`, `tests/presenter.test.js`, `tests/save-store.test.js`, `tests/fullscreen.test.js`.

### 5.2 `describe` and `it` plans for the six major classes

```text
tests/game.test.js
  describe('Game lifecycle')
    it('starts ready with starting gear and a soft reveal around the gate')
    it('enters play only when start is called once')
    it('refuses actions until the player chooses to begin')
  describe('Movement, fog and interaction')
    it('moves to a clear neighbour, spends a turn and reveals more tiles')
    it('refuses thickets, pools, the edge and unknown directions')
    it('collects shard progress, teaches the prism hint and observes places')
  describe('Hazards, combat and item actions')
    it('drains one vitality in a Mirepool and ends the run at zero')
    it('blocks Thornveil until the Sickle cuts adjacent briars')
    it('defeats a Gloomling in two bumps for one counterattack')
    it('heals only when wounded and consumes one Tonic dose')
    it('attunes Prism and Thread into a Lens, then unveils the garden')
  describe('Goals, commands and save snapshots')
    it('wins only by offering three shards at the Heartbloom')
    it('dispatches typed commands and reports unknown input')
    it('round-trips a run, partial monster HP and end states')
    it('rejects corrupt, incompatible or out-of-bounds saves')

tests/world.test.js
  describe('World generation')
    it('creates an 11 × 9 grid containing only Location instances')
    it('is reproducible for a seed and varies between seeds')
    it('builds one fully connected maze of 43 walkable tiles')
  describe('World placement')
    it('places three shards, two extra tonics and one Dawn Thread')
    it('places three Thornveils, four Mirepools and three Gloomlings')
    it('keeps the shards spread across early, middle and far bands')
  describe('Traversal and reveal helpers')
    it('generates neighbours, passable neighbours and BFS distance entries')
    it('reveals a 3 × 3 neighbourhood once and can reveal the whole garden')

tests/player.test.js
  describe('Player')
    it('starts alive with the supplied inventory')
    it('counts shards and removes only one matching copy per call')
    it('clamps damage at zero and healing at maximum vitality')
    it('moves to a Location and remembers its coordinates')

tests/hazards.test.js
  describe('Hazard base class and implementations')
    it('records descriptive fields and applies no base effect')
    it('blocks entry with Thornveil and names the Sickle remedy')
    it('drains one vitality with Mirepool without going negative')
    it('delegates a Gloomling bump to the Game combat routine')
    it('clamps Gloomling hit points and serializes them for saving')
    it('constructs each hazard by type and rejects unknown types')

tests/item.test.js
  describe('Item and item catalogue')
    it('stores metadata and runs the arrow action selected by name')
    it('fails gracefully when the requested action does not exist')
    it('creates every catalogue item as an independent object')
    it('returns fresh items by id and rejects unknown ids')

tests/location.test.js
  describe('Location')
    it('holds coordinates, terrain, description, items, hazards and fog flags')
    it('adds and removes items and hazards')
    it('exposes the first blocking hazard and living monster presence')
```

### 5.3 Supporting spec files and mock strategy

| Spec file | Planned `describe` focus and key `it` behaviours |
| --- | --- |
| `commands.test.js` | **parseCommand / resolveItemQuery / commandForKey**: blank input, movement phrases, interaction words, use/attune/drink/unveil/inspect/cut, aliases and canonical ids, missing/unknown input, WASD/arrows/E/Enter/Space. |
| `random.test.js` | **normalizeSeed / SeededRandom / createRunSeed / formatSeed**: unsigned 32-bit normalisation, identical and different sequences, unit interval, bounded integers, non-mutating pick/shuffle, mocked `crypto.getRandomValues` and fallback. |
| `presenter.test.js` | **escapeHtml / renderWorldMap / renderVitality / renderQuest / renderInventory / renderJournal / interactionLabel / describeSave / renderResult**: 99 cells, fog non-leakage, stale-free markers, token and Heartbloom states, pips, grouped copies, action buttons, journal escaping and order, victory/defeat markup. |
| `save-store.test.js` | **SaveStore with mocked `localStorage`**: global resolution and key, save/load/clear, missing key, malformed JSON, quota/blocked errors and a real `Game.snapshot()` round-trip. |
| `fullscreen.test.js` | **FullscreenController with mocked Fullscreen API**: enter, exit, custom target, missing methods, permission rejection and required document. |

### 5.4 Test-first workflow and quality gates

For each domain story the intended cycle is: express the behaviour as an `it` specification, implement the smallest Game/World/Player/Hazard change that satisfies it, then refactor only after both the new test and all prior tests pass. Integration tests for crafting and victory exercise real factories and the seeded World rather than mocks. Browser adapters are always isolated with mocks because the test environment is Node. The delivery gates are `npm test` (all Vitest specs), `npm run lint` (zero errors and warnings with the course ESLint config), and `npm run test:seeds` (a deterministic planner solves every generated garden sampled).
