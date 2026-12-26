import { createAuroraShard, createDawnThread, createMoonSickle } from '../src/js/core/items.js'
import { Player } from '../src/js/core/player.js'

const makePlayer = (overrides = {}) => new Player({
  health: 8,
  maxHealth: 8,
  inventory: [createMoonSickle(), createDawnThread()],
  ...overrides
})

describe('Player', () => {
  it('starts alive with the supplied inventory', () => {
    const player = makePlayer()

    expect(player.isAlive).toBe(true)
    expect(player.health).toBe(8)
    expect(player.maxHealth).toBe(8)
    expect(player.inventory.map((item) => item.id)).toEqual(['moon-sickle', 'dawn-thread'])
  })

  it('counts shards and item copies', () => {
    const player = makePlayer()
    player.addItems([createAuroraShard(), createAuroraShard()])

    expect(player.shardCount).toBe(2)
    expect(player.itemCount('aurora-shard')).toBe(2)
    expect(player.itemCount('missing')).toBe(0)
    expect(player.findItem('dawn-thread').name).toBe('Dawn Thread')
  })

  it('adds and removes only one matching copy per call', () => {
    const player = makePlayer({ inventory: [createAuroraShard(), createAuroraShard(), createAuroraShard()] })

    expect(player.removeItem('aurora-shard').id).toBe('aurora-shard')
    expect(player.shardCount).toBe(2)
    expect(player.removeItem('missing')).toBeNull()
    expect(player.shardCount).toBe(2)
  })

  it('takes damage without dropping below zero', () => {
    const player = makePlayer({ health: 2 })

    expect(player.takeDamage(1)).toBe(1)
    expect(player.health).toBe(1)
    expect(player.takeDamage(20)).toBe(1)
    expect(player.health).toBe(0)
    expect(player.takeDamage(3)).toBe(0)
    expect(player.isAlive).toBe(false)
  })

  it('ignores negative and non-finite damage', () => {
    const player = makePlayer()

    expect(player.takeDamage(-5)).toBe(0)
    expect(player.takeDamage(Number.NaN)).toBe(0)
    expect(player.health).toBe(8)
  })

  it('heals without exceeding maximum vitality', () => {
    const player = makePlayer({ health: 4 })

    expect(player.heal(3)).toBe(3)
    expect(player.health).toBe(7)
    expect(player.heal(10)).toBe(1)
    expect(player.health).toBe(8)
    expect(player.heal(-2)).toBe(0)
  })

  it('moves to a location and remembers its coordinates', () => {
    const player = makePlayer()
    const location = { x: 3, y: 4, name: 'Test Landing' }

    player.moveTo(location)

    expect(player.x).toBe(3)
    expect(player.y).toBe(4)
    expect(player.location).toBe(location)
  })
})
