export class Location {
  constructor({
    x,
    y,
    terrain = 'thicket',
    walkable = false,
    feature = null,
    name = 'Uncharted ground',
    description = ''
  }) {
    this.x = x
    this.y = y
    this.id = `${x},${y}`
    this.terrain = terrain
    this.walkable = walkable
    this.feature = feature
    this.name = name
    this.description = description
    this.items = []
    this.hazards = []
    this.discovered = false
    this.visited = false
  }

  get blockingHazard() {
    return this.hazards.find((hazard) => hazard.blocksEntry) || null
  }

  get hasMonster() {
    return this.hazards.some((hazard) => hazard.type === 'gloomling' && hazard.hp > 0)
  }

  addItem(item) {
    this.items.push(item)
    return item
  }

  addHazard(hazard) {
    this.hazards.push(hazard)
    return hazard
  }

  removeHazard(hazard) {
    const index = this.hazards.indexOf(hazard)

    if (index === -1) {
      return null
    }

    return this.hazards.splice(index, 1)[0]
  }
}
