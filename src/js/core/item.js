export class Item {
  constructor({
    id,
    name,
    description,
    icon,
    kind = 'tool',
    actions = {},
    actionLabels = {}
  }) {
    if (!id || !name) {
      throw new Error('An item needs an id and a name.')
    }

    this.id = id
    this.name = name
    this.description = description
    this.icon = icon
    this.kind = kind
    this.actions = Object.freeze({ ...actions })
    this.actionLabels = Object.freeze({ ...actionLabels })
  }

  hasAction(actionName) {
    return typeof this.actions[actionName] === 'function'
  }

  actionNames() {
    return Object.keys(this.actions)
  }

  actionLabel(actionName) {
    return this.actionLabels[actionName] || actionName
  }

  perform(actionName, context) {
    if (!this.hasAction(actionName)) {
      return {
        ok: false,
        consumed: false,
        turnSpent: false,
        messages: [`${this.name} has no "${actionName}" action.`]
      }
    }

    return this.actions[actionName](context)
  }
}
