import {
  DIRECTIONS,
  ITEM_IDS,
  REVEAL_RADIUS,
  WORLD_HEIGHT,
  WORLD_WIDTH
} from './constants.js'
import { Gloomling, Mirepool, Thornveil } from './hazards.js'
import { createItem } from './items.js'
import { Location } from './location.js'
import { SeededRandom, normalizeSeed } from './random.js'

const LORE = Object.freeze({
  moss: {
    adjectives: ['Mosslight', 'Dewveil', 'Fernshade', 'Glowreed', 'Velvet', 'Rainpetal'],
    nouns: ['Terrace', 'Crossing', 'Hollow', 'Walk', 'Nook', 'Glade'],
    descriptions: [
      'Soft moss drinks the lantern light. Tiny spores drift upward like slow, green snow.',
      'Dew hangs from every frond. Somewhere beneath the moss, water keeps a quiet rhythm.',
      'The path is pillowed with luminous moss, cool and springy beneath your boots.',
      'Pale mushrooms freckle the roots here, each cap holding a bead of reflected starlight.'
    ]
  },
  fern: {
    adjectives: ['Emerald', 'Silverfrond', 'Whispering', 'Moonfern', 'Cicada', 'Glassleaf'],
    nouns: ['Arcade', 'Passage', 'Bower', 'Gallery', 'Rill', 'Coil'],
    descriptions: [
      'Silver-green fronds arch overhead, combing the mist into ribbons.',
      'A hush runs through the ferns as you pass, as though the garden were holding its breath.',
      'Long leaves brush your shoulders. Every vein glows faintly, like the ribs of a lantern.',
      'The air tastes of rain and cut stems. Fireflies stitch bright seams through the leaves.'
    ]
  },
  stone: {
    adjectives: ['Moonstone', 'Old Vitrine', 'Verdigris', 'Cinder', 'Opaline', 'Quiet'],
    nouns: ['Way', 'Landing', 'Arcade', 'Steps', 'Gallery', 'Court'],
    descriptions: [
      'Ancient flagstones remember the shape of footsteps. Gold lichen fills their cracks.',
      'A shattered arch leans over the path, its glass teeth catching the last of the light.',
      'The floor bears an inlaid compass whose needle has long since turned to rust.',
      'Cool stone walls rise on either side, furred with moss and glittering with condensation.'
    ]
  }
})

const BLOCKED_NAMES = Object.freeze({
  pool: ['Glasswater Pool', 'Stillwater Basin', 'Drowned Terrace', 'Mirror Mere', 'Raincatch Pool'],
  thicket: ['Thornwild', 'Tangled Thicket', 'Bramble Wall', 'Rootbound Hollow', 'Wildhedge']
})

const FRACTIONAL_BANDS = Object.freeze({
  firstShard: [0.12, 0.34],
  secondShard: [0.4, 0.64],
  thirdShard: [0.72, 0.96],
  firstTonic: [0.12, 0.36],
  secondTonic: [0.48, 0.72],
  thread: [0.4, 0.84]
})

export class World {
  constructor({
    width = WORLD_WIDTH,
    height = WORLD_HEIGHT,
    seed = 1
  } = {}) {
    if (width < 5 || height < 5 || width % 2 === 0 || height % 2 === 0) {
      throw new RangeError('The garden needs odd width and height values of at least five.')
    }

    this.width = width
    this.height = height
    this.seed = normalizeSeed(seed)
    this.rng = new SeededRandom(this.seed)
    this.grid = []
    this.start = null
    this.goal = null
    this.generate()
  }

  generate() {
    this.grid = Array.from({ length: this.height }, (_, y) =>
      Array.from({ length: this.width }, (_, x) => new Location({ x, y }))
    )

    const start = this.at(1, this.height - 2)
    const goal = this.at(this.width - 2, 1)
    this.start = start
    this.goal = goal
    this._carveMaze(start)
    this._openLoops()
    this._dressGarden()
    this._placeStories()
    start.visited = true
  }

  at(x, y) {
    return this.grid[y]?.[x] || null
  }

  *[Symbol.iterator]() {
    for (const row of this.grid) {
      for (const location of row) {
        yield location
      }
    }
  }

  *neighbors(location) {
    for (const direction of Object.values(DIRECTIONS)) {
      const neighbor = this.at(location.x + direction.dx, location.y + direction.dy)

      if (neighbor) {
        yield neighbor
      }
    }
  }

  *passableNeighbors(location) {
    for (const neighbor of this.neighbors(location)) {
      if (neighbor.walkable) {
        yield neighbor
      }
    }
  }

  *distanceEntries(start) {
    if (!start || !start.walkable) {
      return
    }

    const frontier = [start]
    const distances = new Map([[start.id, 0]])

    for (let index = 0; index < frontier.length; index += 1) {
      const location = frontier[index]
      const distance = distances.get(location.id)
      yield { location, distance }

      for (const neighbor of this.passableNeighbors(location)) {
        if (!distances.has(neighbor.id)) {
          distances.set(neighbor.id, distance + 1)
          frontier.push(neighbor)
        }
      }
    }
  }

  distancesFrom(start) {
    return new Map(
      [...this.distanceEntries(start)].map(({ location, distance }) => [location.id, distance])
    )
  }

  revealAround(center, radius = REVEAL_RADIUS) {
    const safeRadius = Math.max(0, Math.trunc(radius))
    const newlyDiscovered = []

    for (let y = center.y - safeRadius; y <= center.y + safeRadius; y += 1) {
      for (let x = center.x - safeRadius; x <= center.x + safeRadius; x += 1) {
        const location = this.at(x, y)

        if (location && !location.discovered) {
          location.discovered = true
          newlyDiscovered.push(location)
        }
      }
    }

    return newlyDiscovered
  }

  revealAll() {
    const newlyDiscovered = []

    for (const location of this) {
      if (!location.discovered) {
        location.discovered = true
        newlyDiscovered.push(location)
      }
    }

    return newlyDiscovered
  }

  removeHazard(location, hazard) {
    return location.removeHazard(hazard)
  }

  _carveMaze(start) {
    const visited = new Set([start.id])
    const stack = [start]
    this._makeWalkable(start)

    while (stack.length > 0) {
      const current = stack[stack.length - 1]
      const options = this.rng.shuffle([
        [2, 0],
        [-2, 0],
        [0, 2],
        [0, -2]
      ]).filter(([dx, dy]) => {
        const x = current.x + dx
        const y = current.y + dy
        const inside = x > 0 && x < this.width - 1 && y > 0 && y < this.height - 1
        return inside && !visited.has(`${x},${y}`)
      })

      if (options.length === 0) {
        stack.pop()
        continue
      }

      const [dx, dy] = options[0]
      const next = this.at(current.x + dx, current.y + dy)
      const bridge = this.at(current.x + dx / 2, current.y + dy / 2)
      this._makeWalkable(bridge)
      this._makeWalkable(next)
      visited.add(next.id)
      stack.push(next)
    }
  }

  _openLoops() {
    const wallCandidates = [...this].filter((location) => {
      const inside = location.x > 0 && location.x < this.width - 1 &&
        location.y > 0 && location.y < this.height - 1
      const joinsCellNodes = (location.x % 2 === 0) !== (location.y % 2 === 0)
      return inside && !location.walkable && joinsCellNodes
    })
    const loopCount = Math.min(wallCandidates.length, Math.max(2, Math.floor(this.width * this.height / 24)))

    for (const location of this.rng.shuffle(wallCandidates).slice(0, loopCount)) {
      this._makeWalkable(location)
    }
  }

  _makeWalkable(location) {
    location.walkable = true
    location.terrain = 'moss'
  }

  _dressGarden() {
    const usedNames = new Set()
    this.start.name = 'The Lamplit Gate'
    this.start.description = 'An iron lantern hangs beside a door of green glass. Beyond it, the old garden waits under a sky that has forgotten morning.'
    this.start.terrain = 'stone'
    usedNames.add(this.start.name)

    this.goal.name = 'The Heartbloom'
    this.goal.description = 'The great flower lies closed at the far end of the garden. Three dark sockets ring its silver heart, waiting for lost dawn.'
    this.goal.terrain = 'stone'
    this.goal.feature = 'heartbloom'
    usedNames.add(this.goal.name)

    for (const location of this) {
      if (!location.walkable) {
        location.terrain = this.rng.next() < 0.3 ? 'pool' : 'thicket'
        location.name = this.rng.pick(BLOCKED_NAMES[location.terrain])
        location.description = location.terrain === 'pool'
          ? 'Black water lies too deep for the path to continue.'
          : 'Dense, rootbound wilds close the way.'
        continue
      }

      if (location === this.start || location === this.goal) {
        continue
      }

      const isCellNode = location.x % 2 === 1 && location.y % 2 === 1
      location.terrain = isCellNode
        ? this.rng.pick(['moss', 'moss', 'fern', 'stone'])
        : this.rng.pick(['moss', 'fern', 'fern', 'stone'])
      this._giveName(location, usedNames)
    }
  }

  _giveName(location, usedNames) {
    const lore = LORE[location.terrain]
    let name = ''

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candidate = `${this.rng.pick(lore.adjectives)} ${this.rng.pick(lore.nouns)}`

      if (!usedNames.has(candidate)) {
        name = candidate
        break
      }
    }

    if (!name) {
      name = `${this.rng.pick(lore.adjectives)} ${this.rng.pick(lore.nouns)} ${location.id}`
    }

    usedNames.add(name)
    location.name = name
    location.description = this.rng.pick(lore.descriptions)
  }

  _placeStories() {
    const distances = this.distancesFrom(this.start)
    const candidates = [...this]
      .filter((location) => location.walkable && location !== this.start && location !== this.goal)
      .sort((a, b) =>
        (distances.get(a.id) || 0) - (distances.get(b.id) || 0) || a.y - b.y || a.x - b.x
      )
    const used = new Set()
    const pickBand = (band) => {
      const [low, high] = band
      const bandStart = Math.min(candidates.length - 1, Math.floor(candidates.length * low))
      const bandEnd = Math.min(candidates.length, Math.max(bandStart + 1, Math.ceil(candidates.length * high)))
      let options = candidates.slice(bandStart, bandEnd).filter((location) => !used.has(location.id))

      if (options.length === 0) {
        options = candidates.filter((location) => !used.has(location.id))
      }

      if (options.length === 0) {
        throw new Error('The garden is too small to hold every story.')
      }

      const chosen = this.rng.pick(options)
      used.add(chosen.id)
      return chosen
    }

    for (const band of [FRACTIONAL_BANDS.firstShard, FRACTIONAL_BANDS.secondShard, FRACTIONAL_BANDS.thirdShard]) {
      pickBand(band).addItem(createItem(ITEM_IDS.shard))
    }

    pickBand(FRACTIONAL_BANDS.firstTonic).addItem(createItem(ITEM_IDS.tonic))
    pickBand(FRACTIONAL_BANDS.secondTonic).addItem(createItem(ITEM_IDS.tonic))
    pickBand(FRACTIONAL_BANDS.thread).addItem(createItem(ITEM_IDS.thread))

    const remaining = candidates.filter((location) => !used.has(location.id))
    const takeHazards = (count, minimumDistance) => {
      const options = this.rng.shuffle(
        remaining.filter((location) => (distances.get(location.id) || 0) >= minimumDistance)
      ).slice(0, count)

      for (const location of options) {
        const index = remaining.indexOf(location)

        if (index !== -1) {
          remaining.splice(index, 1)
        }
      }

      return options
    }

    for (const location of takeHazards(3, 2)) {
      location.addHazard(new Thornveil())
    }

    for (const location of takeHazards(4, 2)) {
      location.addHazard(new Mirepool())
    }

    for (const location of takeHazards(3, 4)) {
      location.addHazard(new Gloomling())
    }
  }

}
