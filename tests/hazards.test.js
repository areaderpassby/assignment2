import {
  Gloomling,
  Hazard,
  Mirepool,
  Thornveil,
  createHazard
} from '../src/js/core/hazards.js'
import { Player } from '../src/js/core/player.js'

describe('Hazard base class', () => {
  it('records its descriptive fields and applies no effect by default', () => {
    const hazard = new Hazard({
      type: 'test',
      name: 'Test Hazard',
      description: 'Only for tests.',
      icon: 'test.svg'
    })

    expect(hazard.name).toBe('Test Hazard')
    expect(hazard.blocksEntry).toBe(false)
    expect(hazard.harmful).toBe(false)
    expect(hazard.apply({})).toEqual({ blocked: false, turnSpent: false, messages: [] })
    expect(hazard.serialize()).toEqual({ type: 'test' })
  })
})

describe('Thornveil', () => {
  it('blocks entry and explains how to clear it', () => {
    const hazard = createHazard('thornveil')

    expect(hazard).toBeInstanceOf(Thornveil)
    expect(hazard.blocksEntry).toBe(true)

    const result = hazard.apply({})
    expect(result.blocked).toBe(true)
    expect(result.turnSpent).toBe(false)
    expect(result.messages[0]).toMatch(/Moon Sickle/)
  })
})

describe('Mirepool', () => {
  it('drains exactly one vitality on each application', () => {
    const hazard = createHazard('mirepool')
    const player = new Player({ health: 8 })

    expect(hazard).toBeInstanceOf(Mirepool)
    expect(hazard.blocksEntry).toBe(false)
    expect(hazard.harmful).toBe(true)

    const result = hazard.apply({ player })
    expect(player.health).toBe(7)
    expect(result.messages[0]).toMatch(/lose 1 vitality/)
  })

  it('handles an already empty vitality pool without going negative', () => {
    const player = new Player({ health: 0 })
    const result = new Mirepool().apply({ player })

    expect(player.health).toBe(0)
    expect(result.messages[0]).toMatch(/drinks the last/)
  })
})

describe('Gloomling', () => {
  it('delegates its entry effect to the game combat routine', () => {
    const game = { strikeGloomling: vi.fn(() => ({ ok: true, combat: true, messages: ['struck'] })) }
    const player = new Player()
    const location = { x: 2, y: 2 }
    const hazard = new Gloomling()

    const result = hazard.apply({ game, player, location })

    expect(hazard.hp).toBe(2)
    expect(hazard.maxHp).toBe(2)
    expect(hazard.blocksEntry).toBe(true)
    expect(result.messages).toEqual(['struck'])
    expect(game.strikeGloomling).toHaveBeenCalledWith(hazard, location, player)
  })

  it('clamps supplied hit points into the valid range', () => {
    expect(new Gloomling({ hp: 1 }).hp).toBe(1)
    expect(new Gloomling({ hp: 99 }).hp).toBe(2)
    expect(new Gloomling({ hp: -2 }).hp).toBe(1)
    expect(new Gloomling({ hp: Number.NaN }).hp).toBe(2)
  })

  it('serializes its current hit points', () => {
    const hazard = new Gloomling({ hp: 1 })
    expect(hazard.serialize()).toEqual({ type: 'gloomling', hp: 1 })
  })
})

describe('createHazard', () => {
  it('creates each supported hazard and rejects unknown types', () => {
    expect(createHazard('thornveil').type).toBe('thornveil')
    expect(createHazard('mirepool').type).toBe('mirepool')
    expect(createHazard('gloomling', { hp: 1 }).hp).toBe(1)
    expect(() => createHazard('dragon')).toThrow(/Unknown hazard/)
  })
})
