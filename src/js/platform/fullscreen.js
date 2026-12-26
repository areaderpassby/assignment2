export class FullscreenController {
  constructor({ documentRef = globalThis.document, target } = {}) {
    if (!documentRef) {
      throw new Error('FullscreenController needs a document.')
    }

    this.document = documentRef
    this.target = target || documentRef.documentElement
  }

  get isFullscreen() {
    return Boolean(this.document.fullscreenElement)
  }

  async toggle() {
    if (this.isFullscreen) {
      if (typeof this.document.exitFullscreen !== 'function') {
        throw new Error('This browser cannot leave fullscreen mode.')
      }

      await this.document.exitFullscreen()
      return false
    }

    if (!this.target || typeof this.target.requestFullscreen !== 'function') {
      throw new Error('Fullscreen is not available in this browser.')
    }

    await this.target.requestFullscreen()
    return true
  }
}
