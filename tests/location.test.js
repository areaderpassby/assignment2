import { Gloomling, Mirepool } from '../src/js/core/hazards.js'
import { createAuroraShard, createDawnThread } from '../src/js/core/items.js'
import { Location } from '../src/js/core/location.js'

describe('Location', () => {
  it('holds coordinates, terrain, description and empty collections', () => {
    const location = new Location({
      x: 2,
      y: 3,
      terrain: 'moss',
      walkable: true,
      name: 'Mosslight Walk',
      description: 'Soft moss.'
    })

    expect(location.id).toBe('2,3')
    expect(location.name).toBe('Mosslight Walk')
    expect(location.description).toBe('Soft moss.')
    expect(location.walkable).toBe(true)
    expect(location.feature).toBeNull()
    expect(location.discovered).toBe(false)
    expect(location.visited).toBe(false)
    expect(location.items).toEqual([])
    expect(location.hazards).toEqual([])
  })

  it('adds and removes items and hazards', () => {
    const location = new Location({ x: 4, y: 1, walkable: true })
    const shard = location.addItem(createAuroraShard())
    const thread = location.addItem(createDawnThread())
    const monster = location.addHazard(new Gloomling())

    expect(location.items).toEqual([shard, thread])
    expect(location.hazards).toEqual([monster])
    expect(location.removeHazard(new Mirepool())).toBeNull()
    expect(location.removeHazard(monster)).toBe(monster)
    expect(location.hazards).toEqual([])
  })

  it('exposes the first blocking hazard and living monster state', () => {
    const location = new Location({ x: 5, y: 5, walkable: true })
    const mire = location.addHazard(new Mirepool())
    const monster = location.addHazard(new Gloomling())

    expect(location.blockingHazard).toBe(monster)
    expect(location.hasMonster).toBe(true)
    monster.hp = 0
    expect(location.hasMonster).toBe(false)
    expect(location.hazards).toContain(mire)
    expect(new Location({}).blockingHazard).toBeNull()
  })
})
