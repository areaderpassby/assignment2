import { MAX_HEALTH } from './constants.js'

export class Player {
  constructor({
    x = 0,
    y = 0,
    health = MAX_HEALTH,
    maxHealth = MAX_HEALTH,
    inventory = []
  } = {}) {
    this.x = x
    this.y = y
    this.health = health
    this.maxHealth = maxHealth
    this.inventory = [...inventory]
    this.location = null
  }

  get isAlive() {
    return this.health > 0
  }

  get shardCount() {
    return this.inventory.filter((item) => item.kind === 'shard').length
  }

  itemCount(itemId) {
    return this.inventory.filter((item) => item.id === itemId).length
  }

  findItem(itemId) {
    return this.inventory.find((item) => item.id === itemId)
  }

  addItem(item) {
    this.inventory.push(item)
    return item
  }

  addItems(items) {
    return items.map((item) => this.addItem(item))
  }

  removeItem(itemId) {
    const index = this.inventory.findIndex((item) => item.id === itemId)

    if (index === -1) {
      return null
    }

    return this.inventory.splice(index, 1)[0]
  }

  takeDamage(amount) {
    const requested = Number.isFinite(amount) ? Math.max(0, Math.trunc(amount)) : 0
    const damage = Math.min(this.health, requested)
    this.health -= damage
    return damage
  }

  heal(amount) {
    const requested = Number.isFinite(amount) ? Math.max(0, Math.trunc(amount)) : 0
    const healed = Math.min(this.maxHealth - this.health, requested)
    this.health += healed
    return healed
  }

  moveTo(location) {
    this.x = location.x
    this.y = location.y
    this.location = location
  }
}
