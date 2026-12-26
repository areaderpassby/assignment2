import { Game } from '../src/js/core/game.js'
import {
  createAuroraShard,
  createDawnThread,
  createStarlightLens,
  createSunpetalTonic
} from '../src/js/core/items.js'
import {
  describeSave,
  escapeHtml,
  interactionLabel,
  renderInventory,
  renderJournal,
  renderQuest,
  renderResult,
  renderVitality,
  renderWorldMap
} from '../src/js/ui/presenter.js'

const freshGame = (seed = 12345) => {
  const game = new Game({ seed })
  game.start()
  return game
}

describe('escapeHtml', () => {
  it('escapes every HTML-sensitive character', () => {
    expect(escapeHtml('<img src="x" onerror=\'oops & run\'>'))
      .toBe('&lt;img src=&quot;x&quot; onerror=&#39;oops &amp; run&#39;&gt;')
    expect(escapeHtml(null)).toBe('')
    expect(escapeHtml(42)).toBe('42')
  })
})

describe('renderWorldMap', () => {
  it('renders exactly 99 grid cells with 90 hidden tiles before exploration', () => {
    const game = freshGame()
    const markup = renderWorldMap(game.world, game.player)
    const cells = markup.match(/role="gridcell"/g) || []
    const fogTiles = markup.match(/class="tile tile--fog/g) || []

    expect(cells).toHaveLength(99)
    expect(fogTiles).toHaveLength(90)
    expect(markup.match(/tile--player-here/g)).toHaveLength(1)
    expect(markup).toContain(`aria-label="${game.world.start.name}, you are here"`)
  })

  it('does not leak names, items or hazards inside unexplored fog', () => {
    const game = freshGame()
    const markup = renderWorldMap(game.world, game.player)
    const fogMarkup = markup.match(/<div class="tile tile--fog[^>]*>.*?<\/div>/g) || []
    const joinedFog = fogMarkup.join(' ')

    expect(fogMarkup).toHaveLength(90)
    expect(joinedFog).not.toContain('Aurora Shard')
    expect(joinedFog).not.toContain('Gloomling')
    expect(joinedFog).not.toContain('heartbloom')
    expect(joinedFog).not.toContain('item-')
    expect(joinedFog).not.toContain('hazard-')

    const leakedNames = [...game.world]
      .filter((location) => !location.discovered && joinedFog.includes(location.name))
      .map((location) => location.name)
    expect(leakedNames).toEqual([])
  })

  it('draws discovered terrain, tokens, the Heartbloom and the explorer', () => {
    const game = freshGame()
    game.world.revealAll()
    const markup = renderWorldMap(game.world, game.player)

    expect(markup).not.toContain('tile--fog')
    expect(markup).toContain('tile--stone')
    expect(markup).toContain('tile--moss')
    expect(markup).toContain('class="map-token map-token--item map-token--shard"')
    expect(markup).toContain('class="map-token map-token--hazard map-token--gloomling"')
    expect(markup).toContain('heartbloom-dormant.svg')
    expect(markup).toContain('class="explorer"')
    expect(markup).toContain('assets/images/player.svg')
    expect(markup).toContain('three cold sockets')
  })

  it('marks fresh tiles and switches the Heartbloom to its awake state with three shards', () => {
    const game = freshGame()
    game.world.revealAll()
    game.player.addItems([createAuroraShard(), createAuroraShard(), createAuroraShard()])
    const markup = renderWorldMap(game.world, game.player, { freshKeys: [game.world.start.id] })
    const freshTiles = markup.match(/tile--fresh/g) || []

    expect(freshTiles).toHaveLength(1)
    expect(markup).toMatch(/tile--fresh[^"]*"[^>]*aria-label="The Lamplit Gate/)
    expect(markup).toContain('tile--heartbloom-ready')
    expect(markup).toContain('map-token--awake')
    expect(markup).toContain('heartbloom-awake.svg')
    expect(markup).toContain('ready to awaken')
  })

  it('accepts a Set for fresh keys and shows remaining Gloomling vitality', () => {
    const game = freshGame()
    game.world.revealAll()
    const monster = [...game.world].find((location) => location.hasMonster).hazards[0]
    monster.hp = 1
    const markup = renderWorldMap(game.world, game.player, { freshKeys: new Set([game.world.goal.id]) })

    expect(markup.match(/tile--fresh/g)).toHaveLength(1)
    expect(markup).toContain('map-token--hurt')
    expect(markup).toContain('Gloomling, 1 of 2 vitality remaining')
  })
})

describe('renderVitality', () => {
  it('renders one pip per heart and reflects the current health', () => {
    const markup = renderVitality(6, 8)
    const full = markup.match(/vitality-pip--full/g) || []
    const empty = markup.match(/vitality-pip--empty/g) || []

    expect(markup.match(/<img /g)).toHaveLength(8)
    expect(full).toHaveLength(6)
    expect(empty).toHaveLength(2)
    expect(markup).toContain('assets/ui/vital-full.svg')
    expect(markup).toContain('assets/ui/vital-empty.svg')
  })

  it('falls back to eight pips when no maximum is supplied', () => {
    expect(renderVitality(8).match(/vitality-pip--full/g)).toHaveLength(8)
    expect(renderVitality(0, 3).match(/vitality-pip--empty/g)).toHaveLength(3)
  })
})

describe('renderQuest', () => {
  it('shows an active shard hunt and a sealed Heartbloom at the start', () => {
    const markup = renderQuest(freshGame().player)

    expect(markup).toContain('quest-step--active')
    expect(markup).toContain('0<small>/3</small>')
    expect(markup).toContain('Sealed')
    expect(markup).toContain('Cracked Prism is missing a piece')
    expect(markup).not.toContain('quest-insight--ready')
  })

  it('turns the first step into done and pulses the second step ready after three shards', () => {
    const game = freshGame()
    game.player.addItems([createAuroraShard(), createAuroraShard(), createAuroraShard()])
    const markup = renderQuest(game.player)

    expect(markup).toContain('quest-step--done')
    expect(markup).toContain('All three shards sing')
    expect(markup).not.toContain('quest-step--locked')
    expect(markup).toContain('>Ready<')
    expect(markup).toContain('quest-insight--ready')
  })

  it('guides the player toward the prism combination and then toward using the Lens', () => {
    const game = freshGame()
    game.player.addItem(createDawnThread())
    const withThread = renderQuest(game.player)
    expect(withThread).toContain('Try attuning the Cracked Prism')
    expect(withThread).toContain('quest-insight--ready')

    game.player.addItem(createStarlightLens())
    const withLens = renderQuest(game.player)
    expect(withLens).toContain('Starlight Lens can banish every Gloomling')
  })
})

describe('renderInventory', () => {
  it('groups duplicate items and renders one action button per action', () => {
    const game = freshGame()
    const markup = renderInventory(game.player)

    expect(markup.match(/class="item-card /g)).toHaveLength(3)
    expect(markup).toContain('Moon Sickle')
    expect(markup).toContain('Sunpetal Tonic')
    expect(markup).toContain('Cracked Prism')
    expect(markup).toContain('Needs Dawn Thread')
    expect(markup).toContain('data-item-id="moon-sickle" data-item-action="use"')
    expect(markup).toContain('Cut briar')
    expect(markup).toContain('Restores 3 vitality')
    expect(markup.match(/data-item-action=/g)).toHaveLength(4)
    expect(markup).toContain('data-item-id="cracked-prism" data-item-action="attune"')
    expect(markup).toContain('data-item-id="cracked-prism" data-item-action="inspect"')
  })

  it('collapses duplicate shards and tonics into quantity badges', () => {
    const game = freshGame()
    game.player.addItems([
      createAuroraShard(),
      createAuroraShard(),
      createAuroraShard(),
      createSunpetalTonic()
    ])
    const markup = renderInventory(game.player)

    expect(markup.match(/class="item-card /g)).toHaveLength(4)
    expect(markup).toContain('aria-label="Quantity 3">×3</span>')
    expect(markup).toContain('aria-label="Quantity 2">×2</span>')
    expect(markup).toContain('3/3 gathered')
  })

  it('marks the Cracked Prism ready when Dawn Thread is present', () => {
    const game = freshGame()
    game.player.addItem(createDawnThread())
    const markup = renderInventory(game.player)

    expect(markup).toContain('Ready to attune')
    expect(markup).not.toContain('Needs Dawn Thread')
    expect(markup).toContain('item-card--material')
  })

  it('renders an empty-satchel message', () => {
    const game = freshGame()
    game.player.inventory = []

    expect(renderInventory(game.player)).toContain('Your satchel is empty')
  })
})

describe('renderJournal', () => {
  it('shows only the most recent entries in chronological order', () => {
    const log = Array.from({ length: 10 }, (_, index) => ({ text: `Entry ${index + 1}`, tone: 'info' }))
    const markup = renderJournal(log, 3)

    expect(markup).not.toContain('Entry 7')
    expect(markup.indexOf('Entry 8')).toBeLessThan(markup.indexOf('Entry 9'))
    expect(markup.indexOf('Entry 9')).toBeLessThan(markup.indexOf('Entry 10'))
  })

  it('escapes untrusted text and falls back to a safe tone class', () => {
    const markup = renderJournal([
      { text: '<script>alert("x")</script> & more', tone: 'not-a-real-tone' }
    ])

    expect(markup).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; more')
    expect(markup).not.toContain('<script>')
    expect(markup).toContain('journal-entry--info')
  })

  it('handles an empty or malformed journal gracefully', () => {
    expect(renderJournal([])).toContain('The pages are still blank')
    expect(renderJournal(null)).toContain('The pages are still blank')
  })
})

describe('interactionLabel', () => {
  it('describes collecting, taking a single item, offering shards and observing', () => {
    const game = freshGame()
    const shardLocation = [...game.world].find((location) => location.items.some((item) => item.kind === 'shard'))
    const tonicLocation = [...game.world].find((location) => location.items.some((item) => item.id === 'sunpetal-tonic'))
    const emptyLocation = [...game.world].find((location) =>
      location.walkable && location !== game.world.start && location !== game.world.goal && location.items.length === 0
    )

    expect(interactionLabel(shardLocation, game.player)).toBe('Take Aurora Shard')
    expect(interactionLabel(tonicLocation, game.player)).toBe('Take Sunpetal Tonic')
    expect(interactionLabel(emptyLocation, game.player)).toBe('Observe surroundings')
    expect(interactionLabel(game.world.goal, game.player)).toBe('Offer Shards · 0/3')

    shardLocation.addItem(createSunpetalTonic())
    expect(interactionLabel(shardLocation, game.player)).toBe('Collect findings')

    game.player.addItems([createAuroraShard(), createAuroraShard(), createAuroraShard()])
    expect(interactionLabel(game.world.goal, game.player)).toBe('Wake the Heartbloom')
  })
})

describe('describeSave', () => {
  it('summarizes the garden seed, turns and vitality', () => {
    const snapshot = freshGame().snapshot()

    expect(describeSave(snapshot)).toBe('Garden 00003039 · 0 turns · 8/8 vitality')

    snapshot.turns = 1
    snapshot.player.health = 5
    expect(describeSave(snapshot)).toBe('Garden 00003039 · 1 turn · 5/8 vitality')
    expect(describeSave({ ...snapshot, player: null })).toContain('1 turn · 0/8 vitality')
  })
})

describe('renderResult', () => {
  it('renders the victory dialogue with stats, seed and next actions', () => {
    const game = freshGame()
    game.player.addItems([createAuroraShard(), createAuroraShard(), createAuroraShard()])
    game.player.health = 5
    const markup = renderResult({ status: 'won', player: game.player, turns: 21, seed: game.seed })

    expect(markup).toContain('result--victory')
    expect(markup).toContain('id="result-title"')
    expect(markup).toContain('The Heartbloom awakens.')
    expect(markup).toContain('heartbloom-awake.svg')
    expect(markup).toContain('<dt>Turns</dt><dd>21</dd>')
    expect(markup).toContain('<dt>Shards</dt><dd>3/3</dd>')
    expect(markup).toContain('<dt>Vitality</dt><dd>5/8</dd>')
    expect(markup).toContain('GARDEN <span>00003039</span>')
    expect(markup).toContain('data-result-action="new"')
    expect(markup).toContain('data-result-action="review"')
    expect(markup).not.toContain('data-result-action="retry"')
    expect(markup).not.toContain('<img src="assets/images/hazard')
  })

  it('renders a distinct defeat dialogue with retry, new and review actions', () => {
    const game = freshGame()
    game.player.health = 0
    game.player.inventory = [createAuroraShard()]
    const markup = renderResult({ status: 'lost', player: game.player, turns: 7, seed: 99 })

    expect(markup).toContain('result--defeat')
    expect(markup).toContain('The garden falls quiet.')
    expect(markup).toContain('heartbloom-dormant.svg')
    expect(markup).toContain('<dt>Shards</dt><dd>1/3</dd>')
    expect(markup).toContain('<dt>Vitality</dt><dd>0/8</dd>')
    expect(markup).toContain('GARDEN <span>00000063</span>')
    expect(markup.match(/data-result-action=/g)).toHaveLength(3)
    expect(markup).toContain('data-result-action="retry"')
    expect(markup).toContain('Try this garden again')
    expect(markup).toContain('Review the map')
  })
})
