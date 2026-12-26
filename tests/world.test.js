import { DIRECTIONS, REVEAL_RADIUS, WORLD_HEIGHT, WORLD_WIDTH } from '../src/js/core/constants.js'
import { Location } from '../src/js/core/location.js'
import { World } from '../src/js/core/world.js'

const signatureOf = (world) => [...world].map((location) => [
  location.x,
  location.y,
  location.terrain,
  location.name,
  location.walkable ? 'walk' : 'blocked',
  location.items.map((item) => item.id).join('+'),
  location.hazards.map((hazard) => `${hazard.type}:${hazard.hp ?? ''}`).join('+')
].join(':')).join('|')

const hazardsOf = (world) => [...world].flatMap((location) => location.hazards.map((hazard) => ({
  location,
  hazard
})))

const itemsOf = (world) => [...world].flatMap((location) => location.items.map((item) => ({
  location,
  item
})))

describe('World generation', () => {
  it('creates an 11 by 9 grid containing only Location instances', () => {
    const world = new World({ seed: 12345 })

    expect(world.width).toBe(WORLD_WIDTH)
    expect(world.height).toBe(WORLD_HEIGHT)
    expect(world.grid).toHaveLength(WORLD_HEIGHT)

    for (const row of world.grid) {
      expect(row).toHaveLength(WORLD_WIDTH)

      for (const location of row) {
        expect(location).toBeInstanceOf(Location)
      }
    }

    expect([...world]).toHaveLength(WORLD_WIDTH * WORLD_HEIGHT)
  })

  it('is reproducible for a seed and varies between seeds', () => {
    const first = signatureOf(new World({ seed: 12345 }))
    const second = signatureOf(new World({ seed: 12345 }))
    const other = signatureOf(new World({ seed: 54321 }))

    expect(first).toBe(second)
    expect(first).not.toBe(other)
  })

  it('places the start at the south-west and the Heartbloom at the north-east', () => {
    const world = new World({ seed: 12345 })

    expect(world.start).toBe(world.at(1, world.height - 2))
    expect(world.goal).toBe(world.at(world.width - 2, 1))
    expect(world.start.walkable).toBe(true)
    expect(world.goal.walkable).toBe(true)
    expect(world.start.feature).toBeNull()
    expect(world.goal.feature).toBe('heartbloom')
    expect(world.start.name).toBe('The Lamplit Gate')
    expect(world.goal.name).toBe('The Heartbloom')
    expect(world.start.visited).toBe(true)
    expect(world.start.description.length).toBeGreaterThan(20)
    expect(world.goal.description).toMatch(/sockets/)
  })

  it('rejects even or tiny garden dimensions', () => {
    expect(() => new World({ width: 10, height: 9 })).toThrow(RangeError)
    expect(() => new World({ width: 11, height: 8 })).toThrow(RangeError)
    expect(() => new World({ width: 3, height: 3 })).toThrow(RangeError)
  })

  it('builds one fully connected maze of 43 walkable tiles', () => {
    const world = new World({ seed: 4711 })
    const walkable = [...world].filter((location) => location.walkable)
    const distances = world.distancesFrom(world.start)

    expect(walkable).toHaveLength(43)
    expect(distances.size).toBe(43)

    for (const location of walkable) {
      expect(distances.has(location.id)).toBe(true)
      expect(distances.get(location.id)).toBeGreaterThanOrEqual(0)
      expect(location.description.length).toBeGreaterThan(10)
      expect(['moss', 'fern', 'stone']).toContain(location.terrain)
    }

    expect(distances.get(world.goal.id)).toBeGreaterThan(5)
  })

  it('gives every walkable location a unique name and one of three terrain styles', () => {
    const world = new World({ seed: 2468 })
    const walkable = [...world].filter((location) => location.walkable)
    const names = new Set(walkable.map((location) => location.name))

    expect(names.size).toBe(walkable.length)

    for (const location of [...world].filter((item) => !item.walkable)) {
      expect(['pool', 'thicket']).toContain(location.terrain)
      expect(location.name.length).toBeGreaterThan(3)
      expect(location.description.length).toBeGreaterThan(10)
    }
  })
})

describe('World placement', () => {
  it('places three shards, two extra tonics, one Dawn Thread and no duplicates', () => {
    const world = new World({ seed: 12345 })
    const items = itemsOf(world)
    const count = (itemId) => items.filter(({ item }) => item.id === itemId).length

    expect(count('aurora-shard')).toBe(3)
    expect(count('sunpetal-tonic')).toBe(2)
    expect(count('dawn-thread')).toBe(1)
    expect(items).toHaveLength(6)
    expect(new Set(items.map(({ location }) => location.id)).size).toBe(6)

    for (const { location, item } of items) {
      expect(location.walkable).toBe(true)
      expect(location.hazards).toHaveLength(0)
      expect(item.kind).toBeTruthy()
    }
  })

  it('places three Thornveils, four Mirepools and three Gloomlings', () => {
    const world = new World({ seed: 12345 })
    const hazards = hazardsOf(world)
    const count = (type) => hazards.filter(({ hazard }) => hazard.type === type).length

    expect(count('thornveil')).toBe(3)
    expect(count('mirepool')).toBe(4)
    expect(count('gloomling')).toBe(3)
    expect(hazards).toHaveLength(10)
    expect(new Set(hazards.map(({ location }) => location.id)).size).toBe(10)

    for (const { location, hazard } of hazards) {
      expect(location.walkable).toBe(true)
      expect(location.items).toHaveLength(0)
      expect(location).not.toBe(world.start)
      expect(location).not.toBe(world.goal)
      expect(hazard.name).toBeTruthy()
      expect(hazard.description.length).toBeGreaterThan(20)
    }
  })

  it('keeps shards spread across early, middle and far bands of the garden', () => {
    const world = new World({ seed: 12345 })
    const distances = world.distancesFrom(world.start)
    const shardDistances = itemsOf(world)
      .filter(({ item }) => item.kind === 'shard')
      .map(({ location }) => distances.get(location.id))
      .sort((a, b) => a - b)

    expect(shardDistances[0]).toBeGreaterThanOrEqual(2)
    expect(shardDistances[1]).toBeGreaterThan(shardDistances[0])
    expect(shardDistances[2]).toBeGreaterThan(shardDistances[1])
    expect(shardDistances[2]).toBeGreaterThan(8)
  })
})

describe('World traversal helpers', () => {
  it('iterates neighbouring Location objects north, east, south and west', () => {
    const world = new World({ seed: 12345 })
    const center = world.at(3, 3)
    const neighbors = [...world.neighbors(center)]

    expect(neighbors).toHaveLength(4)
    expect(neighbors.map((location) => [location.x, location.y])).toEqual(
      Object.values(DIRECTIONS).map((direction) => [center.x + direction.dx, center.y + direction.dy])
    )
    expect([...world.neighbors(world.at(0, 0))]).toHaveLength(2)
  })

  it('yields only walkable neighbours from passableNeighbors', () => {
    const world = new World({ seed: 12345 })

    for (const location of world) {
      const passable = [...world.passableNeighbors(location)]
      expect(passable.every((neighbor) => neighbor.walkable)).toBe(true)
      expect(passable).toHaveLength([...world.neighbors(location)].filter((neighbor) => neighbor.walkable).length)
    }
  })

  it('generates breadth-first distance entries that build the distance map', () => {
    const world = new World({ seed: 12345 })
    const entries = [...world.distanceEntries(world.start)]
    const distances = world.distancesFrom(world.start)

    expect(entries).toHaveLength(43)
    expect(entries[0]).toMatchObject({ location: world.start, distance: 0 })
    expect(new Map(entries.map(({ location, distance }) => [location.id, distance]))).toEqual(distances)
    expect([...world.distanceEntries(null)]).toEqual([])
    expect([...world.distanceEntries(world.at(0, 0))]).toEqual([])
  })

  it('reveals a three-by-three neighbourhood once and records what is newly revealed', () => {
    const world = new World({ seed: 12345 })
    const first = world.revealAround(world.start, REVEAL_RADIUS)

    expect(first).toHaveLength(9)
    expect(first.every((location) => location.discovered)).toBe(true)
    expect(world.revealAround(world.start, REVEAL_RADIUS)).toEqual([])
    expect(world.revealAround(world.start, 0)).toEqual([])
  })

  it('reveals the entire garden and returns only newly uncovered tiles', () => {
    const world = new World({ seed: 12345 })
    world.revealAround(world.start, 1)

    const newlyRevealed = world.revealAll()

    expect(newlyRevealed).toHaveLength(WORLD_WIDTH * WORLD_HEIGHT - 9)
    expect(newlyRevealed.every((location) => location.discovered)).toBe(true)
    expect(world.revealAll()).toEqual([])
  })
})
