import { Item } from '../src/js/core/item.js'
import {
  STARTING_ITEM_IDS,
  createAuroraShard,
  createCrackedPrism,
  createDawnThread,
  createItem,
  createMoonSickle,
  createStarlightLens,
  createSunpetalTonic
} from '../src/js/core/items.js'

const factories = [
  createMoonSickle,
  createSunpetalTonic,
  createCrackedPrism,
  createDawnThread,
  createStarlightLens,
  createAuroraShard
]

describe('Item', () => {
  it('stores identity, description and action metadata', () => {
    const use = () => ({ ok: true })
    const item = new Item({
      id: 'test-lamp',
      name: 'Test Lamp',
      description: 'A helpful test lamp.',
      icon: 'lamp.svg',
      actions: { use },
      actionLabels: { use: 'Light it' }
    })

    expect(item.id).toBe('test-lamp')
    expect(item.name).toBe('Test Lamp')
    expect(item.description).toBe('A helpful test lamp.')
    expect(item.icon).toBe('lamp.svg')
    expect(item.hasAction('use')).toBe(true)
    expect(item.hasAction('drop')).toBe(false)
    expect(item.actionNames()).toEqual(['use'])
    expect(item.actionLabel('use')).toBe('Light it')
    expect(item.actionLabel('drop')).toBe('drop')
  })

  it('requires an id and a name', () => {
    expect(() => new Item({ name: 'Nameless' })).toThrow(/id and a name/)
    expect(() => new Item({ id: 'nameless' })).toThrow(/id and a name/)
  })

  it('runs the matching action and returns its result', () => {
    const action = vi.fn(() => ({ ok: true, messages: ['lit'] }))
    const item = new Item({ id: 'lamp', name: 'Lamp', actions: { use: action } })

    expect(item.perform('use', { player: 'tester' })).toEqual({ ok: true, messages: ['lit'] })
    expect(action).toHaveBeenCalledWith({ player: 'tester' })
  })

  it('fails gracefully when an action does not exist', () => {
    const item = createMoonSickle()
    const result = item.perform('fly', {})

    expect(result.ok).toBe(false)
    expect(result.consumed).toBe(false)
    expect(result.messages[0]).toMatch(/no "fly" action/)
  })
})

describe('item catalogue', () => {
  it('creates every item as an independent object with an actions map', () => {
    const ids = new Set()

    for (const factory of factories) {
      const first = factory()
      const second = factory()

      expect(first).toBeInstanceOf(Item)
      expect(first.id).toBeTruthy()
      expect(first.name).toBeTruthy()
      expect(first.description).toBeTruthy()
      expect(first.icon).toMatch(/^assets\//)
      expect(Object.keys(first.actions).length).toBeGreaterThan(0)

      for (const action of Object.values(first.actions)) {
        expect(typeof action).toBe('function')
        expect(action.prototype).toBeUndefined()
      }

      expect(first).not.toBe(second)
      ids.add(first.id)
    }

    expect(ids.size).toBe(factories.length)
  })

  it('creates fresh items by id and rejects unknown ids', () => {
    expect(createItem('aurora-shard').kind).toBe('shard')
    expect(createItem('moon-sickle')).not.toBe(createItem('moon-sickle'))
    expect(() => createItem('snake-oil')).toThrow(/Unknown item/)
  })

  it('starts the player with the Sickle, one Tonic, and the Cracked Prism', () => {
    expect(STARTING_ITEM_IDS).toEqual(['moon-sickle', 'sunpetal-tonic', 'cracked-prism'])
  })
})
