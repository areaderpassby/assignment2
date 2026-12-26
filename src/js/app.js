import { Game } from './core/game.js'
import { SAVE_VERSION } from './core/constants.js'
import { commandForKey } from './core/commands.js'
import { createRunSeed, formatSeed } from './core/random.js'
import { FullscreenController } from './platform/fullscreen.js'
import { SaveStore } from './platform/save-store.js'
import {
  describeSave,
  interactionLabel,
  renderInventory,
  renderJournal,
  renderQuest,
  renderResult,
  renderVitality,
  renderWorldMap
} from './ui/presenter.js'

class LumenfallApp {
  constructor(documentRef = document) {
    this.document = documentRef
    this.window = documentRef.defaultView || globalThis
    this.saveStore = new SaveStore()
    this.fullscreen = new FullscreenController({
      documentRef,
      target: documentRef.documentElement
    })
    this.game = null
    this.saved = null
    this.freshKeys = new Set()
    this.lastMapMarkup = ''
    this.resultTimer = null
    this.toastTimer = null
    this.cacheElements()
    this.bindEvents()
    this.loadAvailableSave()
    this.showWelcome()
    this.updateFullscreenButton()
  }

  cacheElements() {
    const byId = (id) => this.document.getElementById(id)
    this.ui = {
      welcome: byId('welcome-screen'),
      game: byId('game-screen'),
      startButton: byId('start-button'),
      continueButton: byId('continue-button'),
      continueMeta: byId('continue-meta'),
      newGameButton: byId('new-game-button'),
      fullscreenButton: byId('fullscreen-button'),
      fullscreenLabel: byId('fullscreen-label'),
      saveIndicator: byId('save-indicator'),
      seedLabel: byId('seed-label'),
      locationName: byId('location-name'),
      locationDescription: byId('location-description'),
      worldMap: byId('world-map'),
      vitalityPips: byId('vitality-pips'),
      vitalityLabel: byId('vitality-label'),
      shardCount: byId('shard-count'),
      turnCount: byId('turn-count'),
      questBody: byId('quest-body'),
      inventoryList: byId('inventory-list'),
      inventoryCount: byId('inventory-count'),
      journalList: byId('journal-list'),
      interactButton: byId('interact-button'),
      interactLabel: byId('interact-label'),
      commandForm: byId('command-form'),
      commandInput: byId('command-input'),
      commandSubmit: byId('command-form').querySelector('[type="submit"]'),
      helpDialog: byId('help-dialog'),
      confirmDialog: byId('confirm-dialog'),
      confirmNewButton: byId('confirm-new-button'),
      resultDialog: byId('result-dialog'),
      resultContent: byId('result-content'),
      announcer: byId('announcer'),
      toast: byId('toast')
    }
  }

  bindEvents() {
    this.ui.startButton.addEventListener('click', () => {
      if (this.saved) {
        this.openConfirmDialog()
      } else {
        this.startNewGame()
      }
    })

    this.ui.continueButton.addEventListener('click', () => this.continueSavedGame())
    this.ui.newGameButton.addEventListener('click', () => this.openConfirmDialog())
    this.ui.confirmNewButton.addEventListener('click', () => {
      this.ui.confirmDialog.close()
      this.startNewGame()
    })

    for (const button of this.document.querySelectorAll('[data-open-help]')) {
      button.addEventListener('click', () => {
        if (!this.ui.helpDialog.open) {
          this.ui.helpDialog.showModal()
        }
      })
    }

    for (const button of this.document.querySelectorAll('[data-close-help]')) {
      button.addEventListener('click', () => this.ui.helpDialog.close())
    }

    for (const button of this.document.querySelectorAll('[data-cancel-new]')) {
      button.addEventListener('click', () => this.ui.confirmDialog.close())
    }

    this.ui.helpDialog.addEventListener('click', (event) => {
      if (event.target === this.ui.helpDialog) {
        this.ui.helpDialog.close()
      }
    })

    this.ui.confirmDialog.addEventListener('click', (event) => {
      if (event.target === this.ui.confirmDialog) {
        this.ui.confirmDialog.close()
      }
    })

    this.ui.resultDialog.addEventListener('cancel', (event) => event.preventDefault())
    this.ui.resultContent.addEventListener('click', (event) => this.handleResultAction(event))

    this.ui.fullscreenButton.addEventListener('click', async () => {
      try {
        await this.fullscreen.toggle()
        this.updateFullscreenButton()
      } catch (error) {
        this.showToast(error.message)
      }
    })
    this.document.addEventListener('fullscreenchange', () => this.updateFullscreenButton())

    this.ui.interactButton.addEventListener('click', () => {
      this.runAction(() => this.game.interact())
    })

    this.ui.game.addEventListener('click', (event) => {
      const target = event.target && typeof event.target.closest === 'function' ? event.target : null

      if (!target) {
        return
      }

      const commandButton = target.closest('[data-command]')

      if (commandButton && !commandButton.disabled) {
        this.runAction(() => this.game.command(commandButton.dataset.command))
        return
      }

      const itemButton = target.closest('[data-item-id]')

      if (itemButton && !itemButton.disabled) {
        this.runAction(() => this.game.useItem(itemButton.dataset.itemId, itemButton.dataset.itemAction))
      }
    })

    this.ui.commandForm.addEventListener('submit', (event) => {
      event.preventDefault()
      const command = this.ui.commandInput.value.trim()

      if (!command) {
        this.ui.commandInput.focus()
        return
      }

      this.ui.commandInput.value = ''
      this.runAction(() => this.game.command(command))

      if (this.game && this.game.status === 'playing') {
        this.ui.commandInput.focus()
      }
    })

    this.document.addEventListener('keydown', (event) => this.handleKeydown(event))
  }

  loadAvailableSave() {
    const raw = this.saveStore.load()
    let preview = null

    if (raw && raw.version === SAVE_VERSION && raw.status === 'playing') {
      try {
        preview = Game.fromSnapshot(raw)
      } catch {
        preview = null
      }
    }

    if (preview) {
      this.saved = { snapshot: raw, preview }
    } else {
      this.saved = null

      if (raw) {
        this.saveStore.clear()
      }
    }

    this.syncWelcome()
  }

  syncWelcome() {
    const hasSaved = Boolean(this.saved)
    this.ui.continueButton.hidden = !hasSaved
    this.ui.continueMeta.hidden = !hasSaved
    this.ui.continueButton.classList.toggle('button--primary', hasSaved)
    this.ui.startButton.classList.toggle('button--quiet', hasSaved)
    this.ui.startButton.classList.toggle('button--primary', !hasSaved)
    this.ui.startButton.querySelector('span').textContent = hasSaved
      ? 'Begin a new garden'
      : 'Enter the greenhouse'

    if (hasSaved) {
      this.ui.continueMeta.textContent = `${describeSave(this.saved.snapshot)} · saved locally`
    }
  }

  showWelcome() {
    this.ui.welcome.hidden = false
    this.ui.game.hidden = true
    this.document.body.classList.remove('is-playing')
    this.window.scrollTo(0, 0)
  }

  showGame() {
    this.ui.welcome.hidden = true
    this.ui.game.hidden = false
    this.document.body.classList.add('is-playing')
    this.window.scrollTo(0, 0)
  }

  openConfirmDialog() {
    if (!this.ui.confirmDialog.open) {
      this.ui.confirmDialog.showModal()
    }
  }

  startNewGame({ seed } = {}) {
    if (this.ui.confirmDialog.open) {
      this.ui.confirmDialog.close()
    }

    if (this.ui.resultDialog.open) {
      this.ui.resultDialog.close()
    }

    this.window.clearTimeout(this.resultTimer)
    this.resultTimer = null
    this.game = new Game({ seed: seed === undefined ? createRunSeed() : seed })
    this.game.start()
    this.saved = null
    this.lastMapMarkup = ''
    this.freshKeys = new Set(
      [...this.game.world]
        .filter((location) => location.discovered)
        .map((location) => location.id)
    )
    this.ui.game.classList.remove('is-celebrating', 'is-grieving')
    this.ui.resultContent.innerHTML = ''
    this.ui.commandInput.value = ''
    this.showGame()
    this.refresh()
    this.persist()
    this.announce(`A new garden unfolds. ${this.game.log.map((entry) => entry.text).join(' ')}`)
  }

  continueSavedGame() {
    if (!this.saved) {
      return
    }

    try {
      this.game = Game.fromSnapshot(this.saved.snapshot)
    } catch {
      this.saved = null
      this.saveStore.clear()
      this.syncWelcome()
      this.showToast('That saved garden could not be reopened. A new one is waiting.')
      return
    }

    this.saved = null
    this.freshKeys = new Set()
    this.lastMapMarkup = ''
    this.ui.game.classList.remove('is-celebrating', 'is-grieving')
    this.ui.commandInput.value = ''
    this.showGame()
    this.refresh()
    this.persist()
    this.announce('Your journey continues where you left it.')
  }

  runAction(action) {
    if (!this.game) {
      return
    }

    const before = new Set(
      [...this.game.world]
        .filter((location) => location.discovered)
        .map((location) => location.id)
    )
    let result

    try {
      result = action()
    } catch (error) {
      console.error(error)
      this.showToast('Something interrupted the spell. Please try that again.')
      return
    }

    if (!result) {
      result = { ok: false, messages: [], status: this.game.status }
    }

    this.freshKeys = new Set(
      [...this.game.world]
        .filter((location) => location.discovered && !before.has(location.id))
        .map((location) => location.id)
    )
    this.refresh()
    this.persist()
    this.announce(result.messages.join(' '))

    if (this.game.status === 'won' || this.game.status === 'lost') {
      this.queueResult(this.game.status)
    }
  }

  refresh() {
    const { game } = this

    if (!game) {
      return
    }

    const { player, world } = game
    const location = player.location
    const mapMarkup = renderWorldMap(world, player, { freshKeys: this.freshKeys })

    if (mapMarkup !== this.lastMapMarkup) {
      this.ui.worldMap.innerHTML = mapMarkup
      this.lastMapMarkup = mapMarkup
    }

    this.ui.locationName.textContent = location.name
    this.ui.locationDescription.textContent = location.description
    this.ui.seedLabel.textContent = `GARDEN ${formatSeed(game.seed)}`
    this.ui.vitalityPips.innerHTML = renderVitality(player.health, player.maxHealth)
    this.ui.vitalityLabel.textContent = `${player.health} / ${player.maxHealth}`
    this.ui.shardCount.textContent = `${Math.min(3, player.shardCount)} / 3`
    this.ui.turnCount.textContent = String(game.turns)
    this.ui.questBody.innerHTML = renderQuest(player)
    this.ui.inventoryList.innerHTML = renderInventory(player)
    this.ui.inventoryCount.textContent = String(player.inventory.length)
    this.ui.inventoryCount.setAttribute('aria-label', `${player.inventory.length} items carried`)
    this.ui.journalList.innerHTML = renderJournal(game.log)
    this.ui.journalList.scrollTop = this.ui.journalList.scrollHeight
    this.ui.interactLabel.textContent = interactionLabel(location, player)

    const playing = game.status === 'playing'
    this.ui.interactButton.disabled = !playing
    this.ui.commandInput.disabled = !playing
    this.ui.commandSubmit.disabled = !playing
    this.ui.game.classList.toggle('is-ended', !playing)

    for (const button of this.ui.game.querySelectorAll('[data-command], .item-action')) {
      button.disabled = !playing
    }

    this.ui.worldMap.setAttribute(
      'aria-label',
      `Greenhouse map. You stand at ${location.name}. Use WASD, the arrow keys, or the compass pad to move.`
    )
  }

  persist() {
    if (!this.game) {
      return
    }

    const indicator = this.ui.saveIndicator.closest('.save-indicator')

    if (this.game.status === 'playing') {
      const saved = this.saveStore.save({
        ...this.game.snapshot(),
        savedAt: Date.now()
      })
      this.ui.saveIndicator.textContent = saved ? 'Saved in this browser' : 'Local save unavailable'
      indicator.classList.toggle('save-indicator--offline', !saved)
    } else {
      this.saveStore.clear()
      this.ui.saveIndicator.textContent = 'Expedition complete'
      indicator.classList.remove('save-indicator--offline')
    }
  }

  queueResult(status) {
    this.window.clearTimeout(this.resultTimer)
    const isVictory = status === 'won'
    this.ui.game.classList.toggle('is-celebrating', isVictory)
    this.ui.game.classList.toggle('is-grieving', !isVictory)
    this.resultTimer = this.window.setTimeout(() => {
      if (!this.game || this.game.status !== status) {
        return
      }

      this.ui.resultContent.innerHTML = renderResult({
        status,
        player: this.game.player,
        turns: this.game.turns,
        seed: this.game.seed
      })

      if (!this.ui.resultDialog.open) {
        this.ui.resultDialog.showModal()
      }
    }, isVictory ? 700 : 500)
  }

  handleResultAction(event) {
    const target = event.target && typeof event.target.closest === 'function' ? event.target : null
    const button = target ? target.closest('[data-result-action]') : null

    if (!button || !this.game) {
      return
    }

    const action = button.dataset.resultAction
    const finishedSeed = this.game.seed
    const finishedStatus = this.game.status
    this.ui.resultDialog.close()

    if (action === 'retry') {
      this.startNewGame({ seed: finishedSeed })
    } else if (action === 'new') {
      this.startNewGame()
    } else if (action === 'review') {
      this.showToast(finishedStatus === 'won'
        ? 'The Heartbloom glows on. Start a new garden whenever you are ready.'
        : 'The garden is quiet for now. Try again whenever you are ready.')
    }
  }

  handleKeydown(event) {
    if (!this.game || this.game.status !== 'playing') {
      return
    }

    if (this.document.querySelector('dialog[open]')) {
      return
    }

    const target = event.target
    const tagName = target && target.tagName ? target.tagName.toUpperCase() : ''

    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName) || (target && target.isContentEditable)) {
      return
    }

    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || event.repeat) {
      return
    }

    const command = commandForKey(event.key)

    if (!command) {
      return
    }

    if (target && typeof target.closest === 'function' && target.closest('button') && (event.key === ' ' || event.key === 'Enter')) {
      return
    }

    event.preventDefault()
    this.runAction(() => this.game.command(command))
  }

  updateFullscreenButton() {
    const fullscreen = this.fullscreen.isFullscreen
    this.ui.fullscreenLabel.textContent = fullscreen ? 'Exit fullscreen' : 'Fullscreen'
    this.ui.fullscreenButton.setAttribute('aria-pressed', String(fullscreen))
    this.ui.fullscreenButton.setAttribute(
      'aria-label',
      fullscreen ? 'Exit fullscreen mode' : 'Enter fullscreen mode'
    )
  }

  announce(text) {
    if (!text) {
      return
    }

    this.ui.announcer.textContent = ''
    this.window.setTimeout(() => {
      this.ui.announcer.textContent = text
    }, 30)
  }

  showToast(message) {
    this.window.clearTimeout(this.toastTimer)
    this.ui.toast.textContent = message
    this.ui.toast.hidden = false
    this.toastTimer = this.window.setTimeout(() => {
      this.ui.toast.hidden = true
      this.toastTimer = null
    }, 3400)
  }
}

const boot = () => {
  globalThis.lumenfallApp = new LumenfallApp()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true })
} else {
  boot()
}
