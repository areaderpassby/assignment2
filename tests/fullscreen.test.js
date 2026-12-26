import { FullscreenController } from '../src/js/platform/fullscreen.js'

const createDocumentMock = () => {
  const documentRef = {
    fullscreenElement: null,
    documentElement: {},
    exitFullscreen: vi.fn(async () => {
      documentRef.fullscreenElement = null
    })
  }
  documentRef.documentElement.requestFullscreen = vi.fn(async () => {
    documentRef.fullscreenElement = documentRef.documentElement
  })
  return documentRef
}

describe('FullscreenController with a mocked Fullscreen API', () => {
  it('requests fullscreen on the target and reports the new state', async () => {
    const documentRef = createDocumentMock()
    const controller = new FullscreenController({ documentRef })

    expect(controller.isFullscreen).toBe(false)
    const entered = await controller.toggle()

    expect(entered).toBe(true)
    expect(documentRef.documentElement.requestFullscreen).toHaveBeenCalledOnce()
    expect(documentRef.exitFullscreen).not.toHaveBeenCalled()
    expect(controller.isFullscreen).toBe(true)
  })

  it('exits through document.exitFullscreen when already fullscreen', async () => {
    const documentRef = createDocumentMock()
    documentRef.fullscreenElement = documentRef.documentElement
    const controller = new FullscreenController({ documentRef, target: { requestFullscreen: vi.fn() } })

    const entered = await controller.toggle()

    expect(entered).toBe(false)
    expect(documentRef.exitFullscreen).toHaveBeenCalledOnce()
    expect(controller.isFullscreen).toBe(false)
  })

  it('uses a supplied target instead of the document root', async () => {
    const documentRef = createDocumentMock()
    const target = { requestFullscreen: vi.fn(async () => {}) }
    const controller = new FullscreenController({ documentRef, target })

    await controller.toggle()

    expect(target.requestFullscreen).toHaveBeenCalledOnce()
    expect(documentRef.documentElement.requestFullscreen).not.toHaveBeenCalled()
  })

  it('explains when the browser lacks a Fullscreen method', async () => {
    const documentRef = { fullscreenElement: null, documentElement: {} }
    const controller = new FullscreenController({ documentRef })

    await expect(controller.toggle()).rejects.toThrow(/not available/)

    documentRef.fullscreenElement = documentRef.documentElement
    await expect(controller.toggle()).rejects.toThrow(/cannot leave fullscreen/)
  })

  it('propagates a permission rejection from requestFullscreen', async () => {
    const documentRef = createDocumentMock()
    documentRef.documentElement.requestFullscreen = vi.fn().mockRejectedValue(new Error('Fullscreen blocked'))
    const controller = new FullscreenController({ documentRef })

    await expect(controller.toggle()).rejects.toThrow('Fullscreen blocked')
    expect(controller.isFullscreen).toBe(false)
  })

  it('requires a document', () => {
    expect(() => new FullscreenController({ documentRef: null })).toThrow(/needs a document/)
  })
})
