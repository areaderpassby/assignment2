export const WORLD_WIDTH = 11
export const WORLD_HEIGHT = 9
export const MAX_HEALTH = 8
export const REQUIRED_SHARDS = 3
export const TONIC_HEAL = 3
export const GLOOMLING_HEALTH = 2
export const REVEAL_RADIUS = 1
export const SAVE_VERSION = 1

export const DIRECTIONS = Object.freeze({
  north: Object.freeze({ dx: 0, dy: -1 }),
  east: Object.freeze({ dx: 1, dy: 0 }),
  south: Object.freeze({ dx: 0, dy: 1 }),
  west: Object.freeze({ dx: -1, dy: 0 })
})

export const DIRECTION_NAMES = Object.freeze(Object.keys(DIRECTIONS))

export const ITEM_IDS = Object.freeze({
  sickle: 'moon-sickle',
  tonic: 'sunpetal-tonic',
  prism: 'cracked-prism',
  thread: 'dawn-thread',
  lens: 'starlight-lens',
  shard: 'aurora-shard'
})

export const HAZARD_TYPES = Object.freeze({
  briar: 'thornveil',
  mire: 'mirepool',
  monster: 'gloomling'
})
