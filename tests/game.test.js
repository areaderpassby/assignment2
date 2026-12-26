import { DIRECTIONS, MAX_HEALTH } from '../src/js/core/constants.js'
import { Game } from '../src/js/core/game.js'
import { createAuroraShard, createDawnThread, createStarlightLens } from '../src/js/core/items.js'

const SEED = 12345
const OPPOSITE = { north: 'south', east: 'west', south: 'north', west: 'east' }

const freshGame = (seed = SEED) => {
  const game = new Game({ seed })
  game.start()
  return game
}

const directionBetween = (from, to) => {
  const found = Object.entries(DIRECTIONS).find(([, step]) =>
    from.x + step.dx === to.x && from.y + step.dy === to.y
  )

  if (!found) {
    throw new Error(`Locations ${from.id} and ${to.id} are not adjacent.`)
  }

  return found[0]
}

const findApproach = (game, predicate) => {
  for (const target of game.world) {
    if (!predicate(target)) {
      continue
    }

    for (const origin of game.world.neighbors(target)) {
      if (origin.walkable) {
        return { target, origin, direction: directionBetween(origin, target) }
      }
    }
  }

  throw new Error('No approach to the requested location was found.')
}

const placeAt = (game, location) => {
  game.player.moveTo(location)
}

const monstersIn = (game) => [...game.world].filter((location) => location.hasMonster)
const hiddenIn = (game) => [...game.world].filter((location) => !location.discovered)

describe('Game lifecycle', () => {
  it('builds a ready garden with starting gear and a soft reveal around the gate', () => {
    const game = new Game({ seed: SEED })

    expect(game.seed).toBe(SEED)
    expect(game.status).toBe('ready')
    expect(game.turns).toBe(0)
    expect(game.player.location).toBe(game.world.start)
    expect(game.player.health).toBe(MAX_HEALTH)
    expect(game.player.inventory.map((item) => item.id)).toEqual(['moon-sickle', 'sunpetal-tonic', 'cracked-prism'])
    expect(hiddenIn(game)).toHaveLength(90)
    expect(game.log).toEqual([])
  })

  it('enters play only when start is called once', () => {
    const game = new Game({ seed: SEED })

    const first = game.start()
    const second = game.start()

    expect(first.ok).toBe(true)
    expect(first.status).toBe('playing')
    expect(game.status).toBe('playing')
    expect(game.log).toHaveLength(2)
    expect(game.log.map((entry) => entry.tone)).toEqual(['lore', 'quest'])
    expect(game.log[1].text).toMatch(/three Aurora Shards/)
    expect(second.ok).toBe(false)
    expect(game.log).toHaveLength(2)
  })

  it('refuses commands until the player chooses to begin', () => {
    const game = new Game({ seed: SEED })

    expect(game.move('north').ok).toBe(false)
    expect(game.interact().ok).toBe(false)
    expect(game.useItem('sunpetal-tonic').ok).toBe(false)
    expect(game.player.x).toBe(game.world.start.x)
    expect(game.log).toEqual([])
  })
})

describe('Game movement and fog of war', () => {
  it('moves to a clear neighbour, spends a turn and reveals more of the map', () => {
    const game = freshGame()
    const start = game.world.start
    const destination = [...game.world.passableNeighbors(start)].find((location) => location.hazards.length === 0)

    expect(destination).toBeDefined()

    const direction = directionBetween(start, destination)
    const before = hiddenIn(game).length
    const result = game.move(direction)

    expect(result.ok).toBe(true)
    expect(result.moved).toBe(true)
    expect(game.status).toBe('playing')
    expect(game.turns).toBe(1)
    expect(game.player.location).toBe(destination)
    expect(game.player.x).toBe(destination.x)
    expect(destination.visited).toBe(true)
    expect(result.revealed.length).toBeGreaterThan(0)
    expect(hiddenIn(game).length).toBeLessThan(before)
    expect(game.log.at(-1).text).toContain(destination.name)
  })

  it('rejects unknown directions without spending a turn', () => {
    const game = freshGame()
    const result = game.move('diagonally')

    expect(result.ok).toBe(false)
    expect(game.turns).toBe(0)
    expect(game.player.location).toBe(game.world.start)
    expect(result.messages[0]).toMatch(/not a direction/)
  })

  it('cannot pass through water, thickets or the garden edge', () => {
    const game = freshGame()
    const approach = [...game.world]
      .filter((location) => location.walkable)
      .map((origin) => ({
        origin,
        target: [...game.world.neighbors(origin)].find((location) => !location.walkable)
      }))
      .find(({ target }) => Boolean(target))

    expect(approach).toBeDefined()
    placeAt(game, approach.origin)

    const result = game.move(directionBetween(approach.origin, approach.target))

    expect(result.ok).toBe(false)
    expect(result.moved).toBe(false)
    expect(game.turns).toBe(0)
    expect(game.player.location).toBe(approach.origin)
    expect(result.messages[0]).toMatch(/bars the way|close the way/)
  })

  it('treats a step off the edge of the grid as blocked', () => {
    const game = freshGame()
    placeAt(game, game.world.at(1, 1))
    game.player.y = 0

    const result = game.move('north')

    expect(result.ok).toBe(false)
    expect(result.messages[0]).toMatch(/no path/)
    expect(game.turns).toBe(0)
  })
})

describe('Game interaction and objectives', () => {
  it('collects every item at the current location and records shard progress', () => {
    const game = freshGame()
    const target = [...game.world].find((location) => location.items.some((item) => item.kind === 'shard'))
    placeAt(game, target)

    const result = game.interact()

    expect(result.ok).toBe(true)
    expect(result.picked).toContain('aurora-shard')
    expect(target.items).toEqual([])
    expect(game.player.shardCount).toBe(1)
    expect(game.turns).toBe(1)
    expect(result.messages.join(' ')).toMatch(/1\/3/)
    expect(game.log.at(-1).tone).toBe('victory')
  })

  it('teaches the prism combination when Dawn Thread is collected', () => {
    const game = freshGame()
    const target = [...game.world].find((location) => location.items.some((item) => item.id === 'dawn-thread'))
    placeAt(game, target)

    const result = game.interact()

    expect(result.ok).toBe(true)
    expect(game.player.findItem('dawn-thread')).toBeDefined()
    expect(result.messages.join(' ')).toMatch(/Dawn Thread/)
    expect(result.messages.join(' ')).toMatch(/Cracked Prism/)
  })

  it('observes an ordinary location without spending a turn', () => {
    const game = freshGame()
    const target = [...game.world].find((location) =>
      location.walkable && location !== game.world.start && location !== game.world.goal && location.items.length === 0
    )
    placeAt(game, target)

    const result = game.interact()

    expect(result.ok).toBe(true)
    expect(result.observed).toBe(true)
    expect(result.messages[0]).toContain(target.description)
    expect(game.turns).toBe(0)
  })

  it('refuses to wake the Heartbloom without all three shards', () => {
    const game = freshGame()
    placeAt(game, game.world.goal)

    const result = game.interact()

    expect(result.ok).toBe(false)
    expect(game.status).toBe('playing')
    expect(game.turns).toBe(0)
    expect(result.messages[0]).toMatch(/0 of 3 Aurora Shards/)
  })

  it('wins when the three shards are offered at the Heartbloom', () => {
    const game = freshGame()
    placeAt(game, game.world.goal)
    game.player.addItems([createAuroraShard(), createAuroraShard(), createAuroraShard()])

    const result = game.interact()

    expect(result.ok).toBe(true)
    expect(result.won).toBe(true)
    expect(game.status).toBe('won')
    expect(game.turns).toBe(1)
    expect(result.messages[0]).toMatch(/whole garden breathes again/)
    expect(game.interact().ok).toBe(false)
    expect(game.move('south').ok).toBe(false)
  })
})

describe('Hazards and combat', () => {
  it('makes a Mirepool cost one vitality when entered', () => {
    const game = freshGame()
    const { target, origin, direction } = findApproach(game, (location) =>
      location.hazards.some((hazard) => hazard.type === 'mirepool')
    )
    placeAt(game, origin)

    const result = game.move(direction)

    expect(result.ok).toBe(true)
    expect(result.moved).toBe(true)
    expect(game.player.location).toBe(target)
    expect(game.player.health).toBe(MAX_HEALTH - 1)
    expect(game.turns).toBe(1)
    expect(result.messages.join(' ')).toMatch(/lose 1 vitality/)
  })

  it('ends the game when vitality reaches zero in a Mirepool', () => {
    const game = freshGame()
    const { origin, direction } = findApproach(game, (location) =>
      location.hazards.some((hazard) => hazard.type === 'mirepool')
    )
    placeAt(game, origin)
    game.player.health = 1

    const result = game.move(direction)

    expect(game.player.health).toBe(0)
    expect(game.status).toBe('lost')
    expect(result.status).toBe('lost')
    expect(result.messages.join(' ')).toMatch(/lantern gutters out/)
    expect(game.log.at(-1).tone).toBe('danger')
    expect(game.move('south').ok).toBe(false)
    expect(game.useItem('moon-sickle').ok).toBe(false)
    expect(game.interact().ok).toBe(false)
    expect(game.turns).toBe(1)
  })

  it('blocks Thornveil until the Moon Sickle clears adjacent briars', () => {
    const game = freshGame()
    const { target, origin, direction } = findApproach(game, (location) =>
      location.hazards.some((hazard) => hazard.type === 'thornveil')
    )
    placeAt(game, origin)

    const blocked = game.move(direction)

    expect(blocked.ok).toBe(false)
    expect(blocked.blocked).toBe(true)
    expect(blocked.messages.join(' ')).toMatch(/Moon Sickle/)
    expect(game.player.location).toBe(origin)
    expect(game.turns).toBe(0)
    expect(target.hazards.some((hazard) => hazard.type === 'thornveil')).toBe(true)

    const cut = game.useItem('moon-sickle', 'use')

    expect(cut.ok).toBe(true)
    expect(cut.consumed).toBe(false)
    expect(cut.cleared).toBeGreaterThanOrEqual(1)
    expect(game.turns).toBe(1)
    expect(target.hazards.some((hazard) => hazard.type === 'thornveil')).toBe(false)
    expect(game.player.findItem('moon-sickle')).toBeDefined()
    expect(game.move(direction).moved).toBe(true)
    expect(game.player.location).toBe(target)
  })

  it('keeps the Sickle when no briar is adjacent', () => {
    const game = freshGame()
    const target = [...game.world].find((location) =>
      location.walkable && [...game.world.neighbors(location)].every((neighbor) =>
        neighbor.hazards.every((hazard) => hazard.type !== 'thornveil')
      )
    )
    placeAt(game, target)

    const result = game.useItem('moon-sickle', 'use')

    expect(result.ok).toBe(false)
    expect(game.turns).toBe(0)
    expect(game.player.findItem('moon-sickle')).toBeDefined()
    expect(result.messages[0]).toMatch(/No Thornveil/)
  })

  it('lets the player defeat a Gloomling in two bumps and takes one counterattack', () => {
    const game = freshGame()
    const { target, origin, direction } = findApproach(game, (location) => location.hasMonster)
    const monster = target.hazards.find((hazard) => hazard.type === 'gloomling')
    placeAt(game, origin)

    const first = game.move(direction)

    expect(first.ok).toBe(true)
    expect(first.combat).toBe(true)
    expect(first.defeated).toBe(false)
    expect(first.moved).toBe(false)
    expect(monster.hp).toBe(1)
    expect(target.hazards).toContain(monster)
    expect(game.player.location).toBe(origin)
    expect(game.player.health).toBe(MAX_HEALTH - 1)
    expect(game.turns).toBe(1)
    expect(first.messages.join(' ')).toMatch(/1\/2/)

    const second = game.move(direction)

    expect(second.ok).toBe(true)
    expect(second.combat).toBe(true)
    expect(second.defeated).toBe(true)
    expect(second.moved).toBe(false)
    expect(target.hazards).not.toContain(monster)
    expect(game.player.health).toBe(MAX_HEALTH - 1)
    expect(game.turns).toBe(2)

    const third = game.move(direction)

    expect(third.moved).toBe(true)
    expect(game.player.location).toBe(target)
    expect(game.turns).toBe(3)
  })

  it('can be knocked out by a Gloomling counterattack and then refuses further moves', () => {
    const game = freshGame()
    const { origin, direction } = findApproach(game, (location) => location.hasMonster)
    placeAt(game, origin)
    game.player.health = 1

    const result = game.move(direction)

    expect(game.player.health).toBe(0)
    expect(game.status).toBe('lost')
    expect(result.messages.join(' ')).toMatch(/lantern gutters out/)
    expect(game.move(direction).ok).toBe(false)
  })
})

describe('Item actions and crafting', () => {
  it('heals with a Sunpetal Tonic only when wounded and consumes one dose', () => {
    const game = freshGame()
    const wasted = game.useItem('sunpetal-tonic', 'use')

    expect(wasted.ok).toBe(false)
    expect(game.player.itemCount('sunpetal-tonic')).toBe(1)
    expect(game.player.health).toBe(MAX_HEALTH)
    expect(game.turns).toBe(0)
    expect(wasted.messages[0]).toMatch(/better saved/)

    game.player.takeDamage(4)
    const drunk = game.useItem('sunpetal-tonic', 'use')

    expect(drunk.ok).toBe(true)
    expect(drunk.consumed).toBe(true)
    expect(game.player.health).toBe(MAX_HEALTH - 1)
    expect(game.player.itemCount('sunpetal-tonic')).toBe(0)
    expect(game.turns).toBe(1)
    expect(drunk.messages[0]).toMatch(/restored by 3/)
  })

  it('requires the Cracked Prism and Dawn Thread to combine into a Starlight Lens', () => {
    const game = freshGame()

    const early = game.useItem('cracked-prism', 'attune')
    expect(early.ok).toBe(false)
    expect(game.player.findItem('cracked-prism')).toBeDefined()
    expect(game.turns).toBe(0)
    expect(early.messages[0]).toMatch(/waiting for something bright and woven/)

    game.player.addItem(createDawnThread())
    const attuned = game.useItem('cracked-prism', 'attune')

    expect(attuned.ok).toBe(true)
    expect(attuned.consumed).toBe(true)
    expect(attuned.consumedIds).toEqual(['cracked-prism', 'dawn-thread'])
    expect(attuned.produced).toEqual(['starlight-lens'])
    expect(game.player.findItem('cracked-prism')).toBeUndefined()
    expect(game.player.findItem('dawn-thread')).toBeUndefined()
    expect(game.player.findItem('starlight-lens')).toBeDefined()
    expect(game.turns).toBe(1)
  })

  it('uses the Starlight Lens once to banish every Gloomling and reveal the map', () => {
    const game = freshGame()
    const monsterCount = monstersIn(game).length
    const hiddenCount = hiddenIn(game).length
    game.player.addItem(createStarlightLens())

    const unveiled = game.useItem('starlight-lens', 'use')

    expect(monsterCount).toBe(3)
    expect(hiddenCount).toBeGreaterThan(0)
    expect(unveiled.ok).toBe(true)
    expect(unveiled.consumed).toBe(true)
    expect(unveiled.banished).toBe(monsterCount)
    expect(unveiled.revealed).toBe(hiddenCount)
    expect(monstersIn(game)).toHaveLength(0)
    expect(hiddenIn(game)).toHaveLength(0)
    expect(game.player.findItem('starlight-lens')).toBeUndefined()
    expect(game.turns).toBe(1)
    expect(unveiled.messages).toHaveLength(2)
  })

  it('keeps a spare Lens when there is nothing left to unveil', () => {
    const game = freshGame()
    game.player.addItems([createStarlightLens(), createStarlightLens()])
    const first = game.useItem('starlight-lens', 'use')
    const second = game.useItem('starlight-lens', 'use')

    expect(first.ok).toBe(true)
    expect(second.ok).toBe(false)
    expect(game.player.itemCount('starlight-lens')).toBe(1)
    expect(game.turns).toBe(1)
    expect(second.messages[0]).toMatch(/nothing left to unveil/)
  })

  it('inspects an Aurora Shard without spending a turn or consuming it', () => {
    const game = freshGame()
    game.player.addItems([createAuroraShard(), createAuroraShard()])

    const result = game.useItem('aurora-shard', 'inspect')

    expect(result.ok).toBe(true)
    expect(result.consumed).toBe(false)
    expect(result.messages[0]).toMatch(/carry 2 of 3/)
    expect(game.player.shardCount).toBe(2)
    expect(game.turns).toBe(0)
  })

  it('rejects missing items and unknown actions without side effects', () => {
    const game = freshGame()

    const missing = game.useItem('dawn-thread', 'inspect')
    const wrongAction = game.useItem('sunpetal-tonic', 'attune')

    expect(missing.ok).toBe(false)
    expect(missing.messages[0]).toMatch(/not carrying/)
    expect(wrongAction.ok).toBe(false)
    expect(wrongAction.messages[0]).toMatch(/no "attune" action/)
    expect(game.turns).toBe(0)
    expect(game.player.itemCount('sunpetal-tonic')).toBe(1)
  })
})

describe('Game textual commands', () => {
  it('dispatches movement, help and item commands', () => {
    const game = freshGame()
    const destination = [...game.world.passableNeighbors(game.world.start)].find((location) => location.hazards.length === 0)
    const direction = directionBetween(game.world.start, destination)

    expect(game.command(`move ${direction}`).moved).toBe(true)
    expect(game.player.location).toBe(destination)

    const help = game.command('help')
    expect(help.ok).toBe(true)
    expect(help.help).toBe(true)
    expect(help.messages[0]).toMatch(/Commands:/)

    game.player.takeDamage(4)
    const drink = game.command('drink tonic')
    expect(drink.ok).toBe(true)
    expect(game.player.health).toBe(MAX_HEALTH - 1)

    game.player.addItem(createDawnThread())
    expect(game.command('attune prism').produced).toEqual(['starlight-lens'])
    game.player.addItem(createAuroraShard())
    const inspect = game.command('inspect shard')
    expect(inspect.ok).toBe(true)
    expect(inspect.messages[0]).toMatch(/carry 1 of 3/)
  })

  it('reports unknown or incomplete commands in the journal', () => {
    const game = freshGame()

    expect(game.command('dance').ok).toBe(false)
    expect(game.log.at(-1).text).toMatch(/do not understand "dance"/)
    expect(game.command('').ok).toBe(false)
    expect(game.command('use').ok).toBe(false)
    expect(game.log.at(-1).text).toMatch(/What should I use/)
    expect(game.command('use lantern').ok).toBe(false)
    expect(game.log.at(-1).text).toMatch(/No item called "lantern"/)
    expect(game.turns).toBe(0)
    expect(game.status).toBe('playing')
  })
})

describe('Save snapshots', () => {
  it('round-trips a playing run through JSON and resumes identically', () => {
    const game = freshGame()
    const destination = [...game.world.passableNeighbors(game.world.start)].find((location) => location.hazards.length === 0)
    const direction = directionBetween(game.world.start, destination)
    game.move(direction)
    game.player.takeDamage(2)
    const snapshot = game.snapshot()
    const restored = Game.fromSnapshot(JSON.parse(JSON.stringify(snapshot)))

    expect(restored).not.toBe(game)
    expect(restored.snapshot()).toEqual(snapshot)
    expect(restored.player.location).toBe(restored.world.at(destination.x, destination.y))
    expect(restored.status).toBe('playing')

    const nextDirection = OPPOSITE[direction]
    const originalResult = game.move(nextDirection)
    const restoredResult = restored.move(nextDirection)

    expect(restoredResult).toEqual(originalResult)
    expect(restored.snapshot()).toEqual(game.snapshot())
  })

  it('preserves a partially damaged Gloomling and its remaining hit points', () => {
    const game = freshGame()
    const { target, origin, direction } = findApproach(game, (location) => location.hasMonster)
    const monster = target.hazards.find((hazard) => hazard.type === 'gloomling')
    placeAt(game, origin)
    game.move(direction)

    const saved = JSON.parse(JSON.stringify(game.snapshot()))
    const restored = Game.fromSnapshot(saved)

    expect(monster.hp).toBe(1)
    expect(restored.world.at(target.x, target.y).hazards[0].hp).toBe(1)
    expect(restored.player.health).toBe(MAX_HEALTH - 1)
    expect(restored.turns).toBe(1)

    game.move(direction)
    restored.move(direction)
    expect(restored.snapshot()).toEqual(game.snapshot())
  })

  it('round-trips the end states as well as active play', () => {
    const game = freshGame()
    placeAt(game, game.world.goal)
    game.player.addItems([createAuroraShard(), createAuroraShard(), createAuroraShard()])
    game.interact()

    const restored = Game.fromSnapshot(game.snapshot())

    expect(restored.status).toBe('won')
    expect(restored.player.shardCount).toBe(3)
    expect(restored.interact().ok).toBe(false)
  })

  it('rejects corrupt, incompatible or out-of-bounds save data', () => {
    const game = freshGame()
    const snapshot = game.snapshot()

    expect(() => Game.fromSnapshot(null)).toThrow(/snapshot is missing/)
    expect(() => Game.fromSnapshot({ ...snapshot, version: 999 })).toThrow(/version/)
    expect(() => Game.fromSnapshot({ ...snapshot, status: 'dreaming' })).toThrow(/unknown game status/)
    expect(() => Game.fromSnapshot({ ...snapshot, turns: -1 })).toThrow(/malformed/)
    expect(() => Game.fromSnapshot({ ...snapshot, player: { ...snapshot.player, health: 99 } })).toThrow(/player state/)
    expect(() => Game.fromSnapshot({ ...snapshot, player: { ...snapshot.player, x: 0, y: 0 } })).toThrow(/outside the garden/)
    expect(() => Game.fromSnapshot({ ...snapshot, player: { ...snapshot.player, inventory: ['unknown-item'] } })).toThrow(/Unknown item/)

    const badLocation = {
      ...snapshot,
      locations: snapshot.locations.map((entry, index) =>
        index === 0 ? { ...entry, hazards: [{ type: 'dragon' }] } : entry
      )
    }
    expect(() => Game.fromSnapshot(badLocation)).toThrow(/Unknown hazard/)
  })
})
