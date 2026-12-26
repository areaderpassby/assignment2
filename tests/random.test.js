import {
  SeededRandom,
  createRunSeed,
  formatSeed,
  normalizeSeed
} from '../src/js/core/random.js'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('normalizeSeed', () => {
  it('turns finite numbers into unsigned 32-bit integers', () => {
    expect(normalizeSeed(42)).toBe(42)
    expect(normalizeSeed(-1)).toBe(4294967295)
    expect(normalizeSeed(12.9)).toBe(12)
    expect(normalizeSeed('123')).toBe(123)
  })

  it('rejects values that are not finite numbers', () => {
    expect(() => normalizeSeed('not a seed')).toThrow(TypeError)
    expect(() => normalizeSeed(Number.POSITIVE_INFINITY)).toThrow(TypeError)
    expect(() => normalizeSeed(undefined)).toThrow(TypeError)
  })
})

describe('SeededRandom', () => {
  it('returns the same sequence for the same seed', () => {
    const first = new SeededRandom(2026)
    const second = new SeededRandom(2026)
    const sequence = Array.from({ length: 8 }, () => first.next())

    expect(sequence).toEqual(Array.from({ length: 8 }, () => second.next()))
  })

  it('returns different sequences for different seeds', () => {
    const firstGenerator = new SeededRandom(1)
    const secondGenerator = new SeededRandom(2)
    const first = Array.from({ length: 6 }, () => firstGenerator.next())
    const second = Array.from({ length: 6 }, () => secondGenerator.next())

    expect(first).not.toEqual(second)
  })

  it('keeps next values in the half-open unit interval', () => {
    const random = new SeededRandom(99)

    for (let index = 0; index < 100; index += 1) {
      const value = random.next()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('chooses bounded integers and rejects invalid bounds', () => {
    const random = new SeededRandom(7)

    for (let index = 0; index < 50; index += 1) {
      const value = random.int(5)
      expect(Number.isInteger(value)).toBe(true)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(5)
    }

    expect(() => random.int(0)).toThrow(RangeError)
    expect(() => random.int(1.5)).toThrow(RangeError)
  })

  it('picks from arrays without changing them', () => {
    const random = new SeededRandom(10)
    const values = ['moss', 'fern', 'stone']
    const picked = random.pick(values)

    expect(values).toContain(picked)
    expect(() => random.pick([])).toThrow(RangeError)
  })

  it('shuffles a copy into a permutation', () => {
    const random = new SeededRandom(11)
    const original = [1, 2, 3, 4, 5, 6, 7, 8]
    const shuffled = random.shuffle(original)

    expect(shuffled).not.toBe(original)
    expect(original).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect([...shuffled].sort((a, b) => a - b)).toEqual(original)
  })
})

describe('createRunSeed', () => {
  it('asks the Web Crypto API for random values when available', () => {
    const getRandomValues = vi.fn((values) => {
      values[0] = 0x12345678
      return values
    })
    vi.stubGlobal('crypto', { getRandomValues })

    expect(createRunSeed()).toBe(0x12345678)
    expect(getRandomValues).toHaveBeenCalledOnce()
  })

  it('falls back to time and Math.random when Web Crypto is missing', () => {
    vi.stubGlobal('crypto', undefined)
    vi.spyOn(Date, 'now').mockReturnValue(100)
    vi.spyOn(Math, 'random').mockReturnValue(0.5)

    expect(createRunSeed()).toBe((100 ^ 0x7fffffff) >>> 0)
  })
})

describe('formatSeed', () => {
  it('renders a readable, fixed-width hexadecimal seed', () => {
    expect(formatSeed(0)).toBe('00000000')
    expect(formatSeed(0x4f2a91c3)).toBe('4F2A91C3')
  })
})
