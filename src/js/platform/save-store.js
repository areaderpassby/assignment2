export const SAVE_KEY = 'lumenfall.save.v1'

export class SaveStore {
  constructor({ storage, key = SAVE_KEY } = {}) {
    this.key = key
    this.storage = SaveStore._resolveStorage(storage)
  }

  load() {
    if (!this.storage) {
      return null
    }

    try {
      const raw = this.storage.getItem(this.key)

      if (!raw) {
        return null
      }

      const parsed = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed : null
    } catch {
      return null
    }
  }

  save(snapshot) {
    if (!this.storage) {
      return false
    }

    try {
      this.storage.setItem(this.key, JSON.stringify(snapshot))
      return true
    } catch {
      return false
    }
  }

  clear() {
    if (!this.storage) {
      return false
    }

    try {
      this.storage.removeItem(this.key)
      return true
    } catch {
      return false
    }
  }

  static _resolveStorage(storage) {
    if (storage !== undefined) {
      return storage
    }

    try {
      return globalThis.localStorage || null
    } catch {
      return null
    }
  }
}
