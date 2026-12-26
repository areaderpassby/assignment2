import { GLOOMLING_HEALTH, HAZARD_TYPES } from './constants.js'

export class Hazard {
  constructor({
    type,
    name,
    description,
    icon,
    blocksEntry = false,
    harmful = false
  }) {
    this.type = type
    this.name = name
    this.description = description
    this.icon = icon
    this.blocksEntry = blocksEntry
    this.harmful = harmful
  }

  apply() {
    return { blocked: false, turnSpent: false, messages: [] }
  }

  serialize() {
    return { type: this.type }
  }
}

export class Thornveil extends Hazard {
  constructor() {
    super({
      type: HAZARD_TYPES.briar,
      name: 'Thornveil',
      description: 'A living knot of silver-black briars. It bars the way until the Moon Sickle cuts it from an adjacent tile.',
      icon: 'assets/images/hazard-thornveil.svg',
      blocksEntry: true
    })
  }

  apply() {
    return {
      blocked: true,
      turnSpent: false,
      messages: ['Thornveil bars the way. Stand beside it and use the Moon Sickle to cut through.']
    }
  }
}

export class Mirepool extends Hazard {
  constructor() {
    super({
      type: HAZARD_TYPES.mire,
      name: 'Mirepool',
      description: 'An innocent-looking pool of glass-dark water. Each step into it drains one vitality from the lamplighter.',
      icon: 'assets/images/hazard-mirepool.svg',
      harmful: true
    })
  }

  apply({ player }) {
    const damage = player.takeDamage(1)

    if (damage === 0) {
      return {
        blocked: false,
        turnSpent: false,
        messages: ['The mire drinks the last of your light.']
      }
    }

    return {
      blocked: false,
      turnSpent: false,
      messages: [`The cold mire seeps upward. You lose ${damage} vitality.`]
    }
  }
}

export class Gloomling extends Hazard {
  constructor({ hp = GLOOMLING_HEALTH } = {}) {
    super({
      type: HAZARD_TYPES.monster,
      name: 'Gloomling',
      description: 'A knot of hungry shadow with two motes of vitality. Move into it to strike with your lantern; each counterattack costs one vitality.',
      icon: 'assets/images/hazard-gloomling.svg',
      blocksEntry: true,
      harmful: true
    })
    this.maxHp = GLOOMLING_HEALTH
    const safeHp = Number.isFinite(hp) ? Math.trunc(hp) : GLOOMLING_HEALTH
    this.hp = Math.max(1, Math.min(this.maxHp, safeHp))
    this.attack = 1
  }

  apply({ game, player, location }) {
    return game.strikeGloomling(this, location, player)
  }

  serialize() {
    return { type: this.type, hp: this.hp }
  }
}

export const createHazard = (type, state = {}) => {
  switch (type) {
    case HAZARD_TYPES.briar:
      return new Thornveil()
    case HAZARD_TYPES.mire:
      return new Mirepool()
    case HAZARD_TYPES.monster:
      return new Gloomling({ hp: state.hp ?? GLOOMLING_HEALTH })
    default:
      throw new Error(`Unknown hazard type: ${type}`)
  }
}
