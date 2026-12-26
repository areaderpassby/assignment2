import {
  commandForKey,
  parseCommand,
  resolveItemQuery
} from '../src/js/core/commands.js'

describe('parseCommand', () => {
  it('returns null for blank input', () => {
    expect(parseCommand('')).toBeNull()
    expect(parseCommand('   ')).toBeNull()
    expect(parseCommand(null)).toBeNull()
  })

  it('parses short and phrased movement commands', () => {
    expect(parseCommand('north')).toEqual({ type: 'move', direction: 'north' })
    expect(parseCommand('  MOVE   East ')).toEqual({ type: 'move', direction: 'east' })
    expect(parseCommand('go left')).toEqual({ type: 'move', direction: 'west' })
    expect(parseCommand('walk down')).toEqual({ type: 'move', direction: 'south' })
  })

  it('parses contextual interaction words', () => {
    expect(parseCommand('interact')).toEqual({ type: 'interact' })
    expect(parseCommand('take')).toEqual({ type: 'interact' })
    expect(parseCommand('gather')).toEqual({ type: 'interact' })
    expect(parseCommand('look')).toEqual({ type: 'interact' })
  })

  it('parses help, use, crafting, drinking, inspection and cutting commands', () => {
    expect(parseCommand('help')).toEqual({ type: 'help' })
    expect(parseCommand('?')).toEqual({ type: 'help' })
    expect(parseCommand('use moon sickle')).toEqual({ type: 'use', itemQuery: 'moon sickle', action: null })
    expect(parseCommand('attune')).toEqual({ type: 'use', itemQuery: 'prism', action: 'attune' })
    expect(parseCommand('attune prism')).toEqual({ type: 'use', itemQuery: 'prism', action: 'attune' })
    expect(parseCommand('drink tonic')).toEqual({ type: 'use', itemQuery: 'tonic', action: 'use' })
    expect(parseCommand('unveil')).toEqual({ type: 'use', itemQuery: 'lens', action: 'use' })
    expect(parseCommand('inspect shard')).toEqual({ type: 'use', itemQuery: 'shard', action: 'inspect' })
    expect(parseCommand('clear briars')).toEqual({ type: 'use', itemQuery: 'sickle', action: 'use' })
  })

  it('describes missing or unknown commands without throwing', () => {
    expect(parseCommand('use')).toMatchObject({ type: 'invalid', message: expect.stringMatching(/What should I use/) })
    expect(parseCommand('inspect')).toMatchObject({ type: 'invalid', message: expect.stringMatching(/What should I inspect/) })
    expect(parseCommand('dance')).toEqual({ type: 'unknown', input: 'dance' })
    expect(parseCommand('move sideways').type).toBe('unknown')
  })
})

describe('resolveItemQuery', () => {
  it('resolves aliases and canonical ids', () => {
    expect(resolveItemQuery('tonic')).toBe('sunpetal-tonic')
    expect(resolveItemQuery('health potion')).toBe('sunpetal-tonic')
    expect(resolveItemQuery('moon sickle')).toBe('moon-sickle')
    expect(resolveItemQuery('dawn-thread')).toBe('dawn-thread')
    expect(resolveItemQuery('Lens')).toBe('starlight-lens')
    expect(resolveItemQuery('shard')).toBe('aurora-shard')
  })

  it('returns null for unknown or blank queries', () => {
    expect(resolveItemQuery('')).toBeNull()
    expect(resolveItemQuery('large hadron collider')).toBeNull()
  })
})

describe('commandForKey', () => {
  it('maps WASD and arrow keys to movement', () => {
    expect(commandForKey('w')).toBe('move north')
    expect(commandForKey('ArrowUp')).toBe('move north')
    expect(commandForKey('D')).toBe('move east')
    expect(commandForKey('ArrowLeft')).toBe('move west')
    expect(commandForKey('ArrowDown')).toBe('move south')
  })

  it('maps E, Enter and Space to interaction', () => {
    expect(commandForKey('e')).toBe('interact')
    expect(commandForKey('Enter')).toBe('interact')
    expect(commandForKey(' ')).toBe('interact')
  })

  it('ignores unrelated or non-string keys', () => {
    expect(commandForKey('x')).toBeNull()
    expect(commandForKey(null)).toBeNull()
    expect(commandForKey(42)).toBeNull()
  })
})
