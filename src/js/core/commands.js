const DIRECTION_ALIASES = Object.freeze({
  north: 'north',
  up: 'north',
  east: 'east',
  right: 'east',
  south: 'south',
  down: 'south',
  west: 'west',
  left: 'west'
})

const INTERACT_WORDS = new Set(['interact', 'take', 'collect', 'gather', 'observe', 'look', 'inspect-area'])

const ITEM_ALIASES = Object.freeze({
  sickle: 'moon-sickle',
  blade: 'moon-sickle',
  moon: 'moon-sickle',
  tonic: 'sunpetal-tonic',
  potion: 'sunpetal-tonic',
  sunpetal: 'sunpetal-tonic',
  'sunpetal tonic': 'sunpetal-tonic',
  'health potion': 'sunpetal-tonic',
  heal: 'sunpetal-tonic',
  prism: 'cracked-prism',
  thread: 'dawn-thread',
  lens: 'starlight-lens',
  shard: 'aurora-shard'
})

const KEY_COMMANDS = Object.freeze({
  arrowup: 'move north',
  arrowdown: 'move south',
  arrowleft: 'move west',
  arrowright: 'move east',
  w: 'move north',
  s: 'move south',
  a: 'move west',
  d: 'move east',
  e: 'interact',
  enter: 'interact',
  ' ': 'interact'
})

export const parseCommand = (input) => {
  const normalized = String(input ?? '').trim().toLowerCase().replace(/\s+/g, ' ')

  if (!normalized) {
    return null
  }

  const tokens = normalized.split(' ')
  const first = tokens[0]
  const rest = tokens.slice(1)
  const joinedRest = rest.join(' ')

  if (tokens.length === 1 && DIRECTION_ALIASES[first]) {
    return { type: 'move', direction: DIRECTION_ALIASES[first] }
  }

  if (['move', 'go', 'walk', 'head'].includes(first) && rest.length === 1 && DIRECTION_ALIASES[rest[0]]) {
    return { type: 'move', direction: DIRECTION_ALIASES[rest[0]] }
  }

  if (INTERACT_WORDS.has(first)) {
    return { type: 'interact' }
  }

  if (first === 'help' || first === '?') {
    return { type: 'help' }
  }

  if (first === 'use') {
    return joinedRest
      ? { type: 'use', itemQuery: joinedRest, action: null }
      : { type: 'invalid', message: 'What should I use? Try "use tonic".' }
  }

  if (first === 'attune') {
    return { type: 'use', itemQuery: joinedRest || 'prism', action: 'attune' }
  }

  if (first === 'drink') {
    return { type: 'use', itemQuery: joinedRest || 'tonic', action: 'use' }
  }

  if (first === 'unveil') {
    return { type: 'use', itemQuery: joinedRest || 'lens', action: 'use' }
  }

  if (first === 'inspect') {
    return joinedRest
      ? { type: 'use', itemQuery: joinedRest, action: 'inspect' }
      : { type: 'invalid', message: 'What should I inspect? Try "inspect shard".' }
  }

  if (['cut', 'clear'].includes(first)) {
    return { type: 'use', itemQuery: 'sickle', action: 'use' }
  }

  return { type: 'unknown', input: normalized }
}

export const resolveItemQuery = (query) => {
  const cleaned = String(query ?? '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ')

  if (!cleaned) {
    return null
  }

  if (ITEM_ALIASES[cleaned]) {
    return ITEM_ALIASES[cleaned]
  }

  const directMatch = ['moon-sickle', 'sunpetal-tonic', 'cracked-prism', 'dawn-thread', 'starlight-lens', 'aurora-shard']
    .find((itemId) => itemId.replace(/-/g, ' ') === cleaned)

  return directMatch || null
}

export const commandForKey = (key) => {
  if (typeof key !== 'string') {
    return null
  }

  return KEY_COMMANDS[key.toLowerCase()] || null
}
