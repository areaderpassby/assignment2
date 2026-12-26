export const normalizeSeed = (seed) => {
  const numeric = Number(seed)

  if (!Number.isFinite(numeric)) {
    throw new TypeError('A run seed must be a finite number.')
  }

  return Math.trunc(numeric) >>> 0
}

export class SeededRandom {
  constructor(seed) {
    this.seed = normalizeSeed(seed)
    this.state = this.seed
  }

  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0
    let value = this.state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }

  int(maxExclusive) {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError('SeededRandom.int expects a positive integer.')
    }

    return Math.floor(this.next() * maxExclusive)
  }

  pick(values) {
    if (!Array.isArray(values) || values.length === 0) {
      throw new RangeError('SeededRandom.pick expects a non-empty array.')
    }

    return values[this.int(values.length)]
  }

  shuffle(values) {
    const shuffled = [...values]

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = this.int(index + 1)
      const temporary = shuffled[index]
      shuffled[index] = shuffled[swapIndex]
      shuffled[swapIndex] = temporary
    }

    return shuffled
  }
}

export const createRunSeed = () => {
  const cryptoApi = globalThis.crypto

  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const values = new Uint32Array(1)
    cryptoApi.getRandomValues(values)
    return values[0]
  }

  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0
}

export const formatSeed = (seed) => normalizeSeed(seed).toString(16).toUpperCase().padStart(8, '0')
