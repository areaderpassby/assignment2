import { Game } from '../src/js/core/game.js'
import { SAVE_KEY, SaveStore } from '../src/js/platform/save-store.js'

afterEach(() => {
  vi.unstubAllGlobals()
})

const createStorageMock = () => {
  const values = new Map()

  return {
    getItem: vi.fn((key) => (values.has(key) ? values.get(key) : null)),
    setItem: vi.fn((key, value) => {
      values.set(key, String(value))
    }),
    removeItem: vi.fn((key) => {
      values.delete(key)
    })
  }
}

describe('SaveStore with a mocked localStorage Web API', () => {
  it('resolves the global localStorage and uses the versioned key', () => {
    const storage = createStorageMock()
    vi.stubGlobal('localStorage', storage)
    const store = new SaveStore()

    expect(store.storage).toBe(storage)
    expect(store.key).toBe(SAVE_KEY)
    expect(store.save({ hello: 'garden' })).toBe(true)
    expect(storage.setItem).toHaveBeenCalledWith(SAVE_KEY, '{"hello":"garden"}')
    expect(store.load()).toEqual({ hello: 'garden' })
    expect(storage.getItem).toHaveBeenCalledWith(SAVE_KEY)
  })

  it('returns null for a missing key or malformed JSON', () => {
    const storage = createStorageMock()
    const store = new SaveStore({ storage })

    expect(store.load()).toBeNull()
    storage.setItem(SAVE_KEY, '{not json')
    expect(store.load()).toBeNull()
    storage.setItem(SAVE_KEY, '42')
    expect(store.load()).toBeNull()
  })

  it('clears one saved run at the configured key', () => {
    const storage = createStorageMock()
    const store = new SaveStore({ storage, key: 'custom.key' })

    store.save({ run: 1 })
    expect(store.clear()).toBe(true)
    expect(storage.removeItem).toHaveBeenCalledWith('custom.key')
    expect(store.load()).toBeNull()
  })

  it('contains storage failures instead of breaking play', () => {
    const storage = {
      getItem: vi.fn(() => {
        throw new Error('Storage is blocked.')
      }),
      setItem: vi.fn(() => {
        throw new Error('Quota exceeded.')
      }),
      removeItem: vi.fn(() => {
        throw new Error('Storage is blocked.')
      })
    }
    const store = new SaveStore({ storage })

    expect(store.load()).toBeNull()
    expect(store.save({ any: 'value' })).toBe(false)
    expect(store.clear()).toBe(false)
  })

  it('treats missing storage as an unavailable optional feature', () => {
    vi.stubGlobal('localStorage', undefined)
    const store = new SaveStore()

    expect(store.storage).toBeNull()
    expect(store.load()).toBeNull()
    expect(store.save({})).toBe(false)
    expect(store.clear()).toBe(false)
  })

  it('survives a browser that throws while resolving localStorage', () => {
    const getter = vi.fn(() => {
      throw new Error('SecurityError')
    })
    vi.stubGlobal('localStorage', {})
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: getter })
    const store = new SaveStore()

    expect(store.storage).toBeNull()
    expect(store.load()).toBeNull()
  })
})

describe('SaveStore and Game integration', () => {
  it('serializes a real run, reloads it from mocked browser storage and continues', () => {
    const storage = createStorageMock()
    vi.stubGlobal('localStorage', storage)
    const store = new SaveStore()
    const game = new Game({ seed: 2026 })
    game.start()
    const moved = game.command('move north')

    expect(moved.status).toBe('playing')

    const snapshot = { ...game.snapshot(), savedAt: 1790000000000 }
    expect(store.save(snapshot)).toBe(true)

    const loaded = store.load()
    const restored = Game.fromSnapshot(loaded)

    expect(loaded.savedAt).toBe(1790000000000)
    expect(restored.seed).toBe(game.seed)
    expect(restored.turns).toBe(game.turns)
    expect(restored.snapshot()).toEqual(game.snapshot())
    expect(storage.getItem(SAVE_KEY)).toContain('"version":1')
  })
})
