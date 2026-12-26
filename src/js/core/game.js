import {
  DIRECTIONS,
  HAZARD_TYPES,
  ITEM_IDS,
  MAX_HEALTH,
  REQUIRED_SHARDS,
  REVEAL_RADIUS,
  SAVE_VERSION
} from './constants.js'
import { parseCommand, resolveItemQuery } from './commands.js'
import { createHazard } from './hazards.js'
import { STARTING_ITEM_IDS, createItem } from './items.js'
import { Player } from './player.js'
import { createRunSeed, normalizeSeed } from './random.js'
import { World } from './world.js'

const HELP_MESSAGE = 'Commands: "move north", "interact", "use tonic", "attune prism", "inspect shard", or "help". You can also use WASD or the arrow keys.'
const DEATH_MESSAGE = 'Your lantern gutters out. The garden falls quiet, waiting for another lamplighter.'

export class Game {
  constructor({
    seed = createRunSeed(),
    width,
    height
  } = {}) {
    this.seed = normalizeSeed(seed)
    this.world = new World({ width, height, seed: this.seed })
    this.player = new Player({
      x: this.world.start.x,
      y: this.world.start.y,
      health: MAX_HEALTH,
      maxHealth: MAX_HEALTH,
      inventory: STARTING_ITEM_IDS.map((itemId) => createItem(itemId))
    })
    this.player.moveTo(this.world.start)
    this.status = 'ready'
    this.turns = 0
    this.log = []
    this.revision = 0
    this.world.revealAround(this.world.start, REVEAL_RADIUS)
  }

  start() {
    if (this.status !== 'ready') {
      return this._failed('This expedition has already begun.', 'muted', false)
    }

    this.status = 'playing'
    const messages = [
      'You pass through the lamplit gate. Somewhere ahead, the Heartbloom sleeps.',
      'Vow: recover three Aurora Shards and carry them to the Heartbloom.'
    ]
    this._say(messages[0], 'lore')
    this._say(messages[1], 'quest')
    this.revision += 1
    return { ok: true, messages, status: this.status }
  }

  move(direction) {
    if (this.status !== 'playing') {
      return this._failed('The garden is not listening right now. Begin or continue a run first.', 'muted', false)
    }

    const step = DIRECTIONS[direction]

    if (!step) {
      return this._failed(`"${direction}" is not a direction. Move north, east, south, or west.`)
    }

    const target = this.world.at(this.player.x + step.dx, this.player.y + step.dy)

    if (!target) {
      return this._failed('The garden wall fades into mist. There is no path that way.')
    }

    if (!target.walkable) {
      const message = target.terrain === 'pool'
        ? 'Dark water bars the way. Find another path.'
        : 'Rootbound thickets close the way. Find another path.'
      this._say(message, 'muted')
      return { ok: false, moved: false, messages: [message], status: this.status }
    }

    const blocker = target.blockingHazard

    if (blocker) {
      const effect = blocker.apply({ game: this, player: this.player, location: target }) || {}
      const messages = [...(effect.messages || [])]

      if (effect.turnSpent) {
        this.turns += 1
      }

      for (const message of messages) {
        this._say(message, effect.combat ? 'danger' : 'warning')
      }

      this._checkLife(messages)
      this.revision += 1
      return {
        ok: Boolean(effect.ok),
        moved: false,
        blocked: true,
        combat: Boolean(effect.combat),
        defeated: Boolean(effect.defeated),
        messages,
        status: this.status
      }
    }

    this.player.moveTo(target)
    target.visited = true
    this.turns += 1

    const messages = [`You step ${direction} into ${target.name}.`]
    this._say(messages[0], 'move')

    for (const hazard of [...target.hazards]) {
      if (hazard.blocksEntry || this.status !== 'playing') {
        continue
      }

      const effect = hazard.apply({ game: this, player: this.player, location: target }) || {}

      for (const message of effect.messages || []) {
        messages.push(message)
        this._say(message, hazard.harmful ? 'danger' : 'warning')
      }
    }

    const revealed = this.world.revealAround(target, REVEAL_RADIUS)
    this._checkLife(messages)
    this.revision += 1
    return {
      ok: true,
      moved: true,
      messages,
      status: this.status,
      revealed: revealed.map((location) => location.id)
    }
  }

  interact() {
    if (this.status !== 'playing') {
      return this._failed('The story has ended here. Begin or continue another run.', 'muted', false)
    }

    const location = this.player.location

    if (location.items.length > 0) {
      const taken = location.items.splice(0, location.items.length)
      this.player.addItems(taken)
      this.turns += 1
      const messages = taken.map((item) => {
        if (item.kind === 'shard') {
          return `Aurora Shard recovered (${this.player.shardCount}/${REQUIRED_SHARDS}). It hums with buried dawn.`
        }

        return `${item.name} tucked safely into your satchel.`
      })

      if (taken.some((item) => item.id === ITEM_IDS.thread)) {
        messages.push('Dawn Thread glints in your hand. Your Cracked Prism gives a soft, answering pulse.')
      }

      if (this.player.shardCount === REQUIRED_SHARDS && taken.some((item) => item.kind === 'shard')) {
        messages.push('All three Aurora Shards are yours. Carry them to the Heartbloom.')
      }

      for (const message of messages) {
        const tone = message.startsWith('Aurora Shard') || message.includes('All three')
          ? 'victory'
          : message.includes('Dawn Thread') ? 'magic' : 'loot'
        this._say(message, tone)
      }

      this.revision += 1
      return {
        ok: true,
        picked: taken.map((item) => item.id),
        messages,
        status: this.status
      }
    }

    if (location.feature === 'heartbloom') {
      if (this.player.shardCount < REQUIRED_SHARDS) {
        const message = `The Heartbloom's three sockets are cold. You carry ${this.player.shardCount} of ${REQUIRED_SHARDS} Aurora Shards.`
        this._say(message, 'lore')
        this.revision += 1
        return { ok: false, messages: [message], status: this.status }
      }

      this.turns += 1
      this.status = 'won'
      const message = 'You set the three Aurora Shards into the Heartbloom. Light climbs its silver roots, spills across the glass, and the whole garden breathes again.'
      this._say(message, 'victory')
      this.revision += 1
      return { ok: true, won: true, messages: [message], status: this.status }
    }

    const message = `You pause at ${location.name}. ${location.description}`
    this._say(message, 'lore')
    this.revision += 1
    return { ok: true, observed: true, messages: [message], status: this.status }
  }

  strikeGloomling(hazard, location, player = this.player) {
    if (this.status !== 'playing') {
      return { ok: false, combat: false, blocked: true, turnSpent: false, defeated: false, messages: [] }
    }

    hazard.hp = Math.max(0, hazard.hp - 1)

    if (hazard.hp === 0) {
      this.world.removeHazard(location, hazard)
      return {
        ok: true,
        combat: true,
        blocked: true,
        turnSpent: true,
        defeated: true,
        messages: [`Your lantern flares. The ${hazard.name} comes apart into drifting motes.`]
      }
    }

    const damage = player.takeDamage(hazard.attack)
    return {
      ok: true,
      combat: true,
      blocked: true,
      turnSpent: true,
      defeated: false,
      messages: [
        `Your light sears the ${hazard.name} (${hazard.hp}/${hazard.maxHp} vitality). It strikes back: you lose ${damage} vitality.`
      ]
    }
  }

  cutAdjacentThornveil() {
    if (this.status !== 'playing') {
      return { ok: false, consumed: false, turnSpent: false, messages: ['The sickle is still in your satchel.'] }
    }

    let cleared = 0

    for (const location of this.world.neighbors(this.player.location)) {
      for (const hazard of [...location.hazards]) {
        if (hazard.type === HAZARD_TYPES.briar) {
          this.world.removeHazard(location, hazard)
          cleared += 1
        }
      }
    }

    if (cleared === 0) {
      return {
        ok: false,
        consumed: false,
        turnSpent: false,
        messages: ['No Thornveil grows beside you. Stand next to the briars before swinging the Moon Sickle.']
      }
    }

    const noun = cleared === 1 ? 'knot' : 'knots'
    return {
      ok: true,
      consumed: false,
      turnSpent: true,
      cleared,
      messages: [`The Moon Sickle hums through the air. ${cleared} nearby ${noun} of Thornveil fall apart in a shower of silver leaves.`]
    }
  }

  unveilGarden() {
    if (this.status !== 'playing') {
      return { ok: false, consumed: false, turnSpent: false, messages: ['The lens is still in your satchel.'] }
    }

    let banished = 0

    for (const location of this.world) {
      for (const hazard of [...location.hazards]) {
        if (hazard.type === HAZARD_TYPES.monster) {
          this.world.removeHazard(location, hazard)
          banished += 1
        }
      }
    }

    const revealed = this.world.revealAll()

    if (banished === 0 && revealed.length === 0) {
      return {
        ok: false,
        consumed: false,
        turnSpent: false,
        messages: ['The lens finds nothing left to unveil. You keep its light for later.']
      }
    }

    const messages = []

    if (banished > 0) {
      const noun = banished === 1 ? 'Gloomling' : 'Gloomlings'
      messages.push(`Starlight washes the garden. ${banished} ${noun} come apart into harmless fireflies.`)
    }

    if (revealed.length > 0) {
      messages.push('The lens prints every winding path onto your memory. The whole garden is revealed.')
    }

    return {
      ok: true,
      consumed: true,
      turnSpent: true,
      tone: 'magic',
      banished,
      revealed: revealed.length,
      messages
    }
  }

  useItem(itemId, actionName) {
    if (this.status !== 'playing') {
      return this._failed('You cannot use an item right now.', 'muted', false)
    }

    const item = this.player.findItem(itemId)

    if (!item) {
      return this._failed('You are not carrying that item.')
    }

    const chosenAction = actionName || (item.hasAction('use') ? 'use' : item.actionNames()[0])
    const result = item.perform(chosenAction, { game: this, player: this.player }) || { ok: false, messages: [] }
    const messages = [...(result.messages || [])]

    if (!result.ok) {
      for (const message of messages) {
        this._say(message, result.tone || 'muted')
      }

      this.revision += 1
      return { ok: false, consumed: false, messages, status: this.status }
    }

    const consumedIds = []

    if (Array.isArray(result.consumeIds)) {
      for (const id of result.consumeIds) {
        if (this.player.removeItem(id)) {
          consumedIds.push(id)
        }
      }
    } else if (result.consumed) {
      this.player.removeItem(item.id)
      consumedIds.push(item.id)
    }

    const produced = []

    if (Array.isArray(result.produceIds)) {
      for (const id of result.produceIds) {
        const newItem = createItem(id)
        this.player.addItem(newItem)
        produced.push(id)
      }
    }

    if (result.turnSpent !== false) {
      this.turns += 1
    }

    for (const message of messages) {
      this._say(message, result.tone || 'item')
    }

    this._checkLife(messages)
    this.revision += 1
    return {
      ...result,
      ok: true,
      consumed: Boolean(result.consumed),
      consumedIds,
      produced,
      messages,
      status: this.status
    }
  }

  command(input) {
    const parsed = parseCommand(input)

    if (!parsed) {
      return this._failed('Type a command such as "move north", "interact", or "use tonic".')
    }

    switch (parsed.type) {
      case 'move':
        return this.move(parsed.direction)
      case 'interact':
        return this.interact()
      case 'help': {
        this._say(HELP_MESSAGE, 'muted')
        this.revision += 1
        return { ok: true, help: true, messages: [HELP_MESSAGE], status: this.status }
      }
      case 'invalid':
        return this._failed(parsed.message)
      case 'use': {
        const itemId = resolveItemQuery(parsed.itemQuery)

        if (!itemId) {
          return this._failed(`No item called "${parsed.itemQuery}" is in your satchel. Try "use tonic" or click an item action.`)
        }

        return this.useItem(itemId, parsed.action || undefined)
      }
      default:
        return this._failed(`I do not understand "${parsed.input}". Try "help".`)
    }
  }

  snapshot() {
    return {
      version: SAVE_VERSION,
      seed: this.seed,
      status: this.status,
      turns: this.turns,
      player: {
        x: this.player.x,
        y: this.player.y,
        health: this.player.health,
        maxHealth: this.player.maxHealth,
        inventory: this.player.inventory.map((item) => item.id)
      },
      discovered: [...this.world]
        .filter((location) => location.discovered)
        .map((location) => location.id),
      locations: [...this.world]
        .filter((location) => location.walkable)
        .map((location) => ({
          x: location.x,
          y: location.y,
          visited: location.visited,
          items: location.items.map((item) => item.id),
          hazards: location.hazards.map((hazard) => hazard.serialize())
        })),
      log: this.log.slice(-24).map((entry) => ({ ...entry }))
    }
  }

  static fromSnapshot(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') {
      throw new Error('Invalid save data: the snapshot is missing.')
    }

    if (snapshot.version !== SAVE_VERSION) {
      throw new Error('Unsupported save data version.')
    }

    const game = new Game({ seed: snapshot.seed })
    game._restore(snapshot)
    return game
  }

  _restore(snapshot) {
    if (!['playing', 'won', 'lost'].includes(snapshot.status)) {
      throw new Error('Invalid save data: unknown game status.')
    }

    const playerData = snapshot.player

    if (!playerData || !Array.isArray(playerData.inventory) || !Number.isInteger(playerData.health) || playerData.health < 0 || playerData.health > MAX_HEALTH) {
      throw new Error('Invalid save data: player state is malformed.')
    }

    if (!Number.isSafeInteger(snapshot.turns) || snapshot.turns < 0 || !Array.isArray(snapshot.locations)) {
      throw new Error('Invalid save data: turn or location data is malformed.')
    }

    for (const location of this.world) {
      location.items = []
      location.hazards = []
      location.discovered = false
      location.visited = false
    }

    for (const entry of snapshot.locations) {
      const location = this.world.at(entry.x, entry.y)

      if (!location || !location.walkable || !Array.isArray(entry.items) || !Array.isArray(entry.hazards)) {
        throw new Error('Invalid save data: a location entry is malformed.')
      }

      location.items = entry.items.map((itemId) => createItem(itemId))
      location.hazards = entry.hazards.map((hazard) => createHazard(hazard.type, { hp: hazard.hp }))
      location.visited = Boolean(entry.visited)
    }

    const destination = this.world.at(playerData.x, playerData.y)

    if (!destination || !destination.walkable) {
      throw new Error('Invalid save data: the player is outside the garden.')
    }

    this.player.inventory = playerData.inventory.map((itemId) => createItem(itemId))
    this.player.health = playerData.health
    this.player.moveTo(destination)
    this.turns = snapshot.turns
    this.status = snapshot.status
    this.log = Array.isArray(snapshot.log)
      ? snapshot.log
        .filter((entry) => entry && typeof entry.text === 'string')
        .slice(-24)
        .map((entry) => ({
          text: entry.text,
          tone: typeof entry.tone === 'string' ? entry.tone : 'info'
        }))
      : []

    const discovered = new Set(Array.isArray(snapshot.discovered) ? snapshot.discovered : [])

    for (const location of this.world) {
      location.discovered = discovered.has(location.id)
    }

    this.revision += 1
  }

  _say(text, tone = 'info') {
    this.log.push({ text, tone })

    if (this.log.length > 60) {
      this.log.shift()
    }
  }

  _failed(message, tone = 'muted', log = true) {
    if (log) {
      this._say(message, tone)
    }

    return { ok: false, moved: false, messages: [message], status: this.status }
  }

  _checkLife(messages) {
    if (this.status === 'playing' && this.player.health <= 0) {
      this.status = 'lost'
      this._say(DEATH_MESSAGE, 'danger')

      if (Array.isArray(messages)) {
        messages.push(DEATH_MESSAGE)
      }

      return true
    }

    return false
  }
}
