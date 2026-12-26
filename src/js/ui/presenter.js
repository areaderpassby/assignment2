import { MAX_HEALTH, REQUIRED_SHARDS } from '../core/constants.js'
import { formatSeed } from '../core/random.js'

const GROUND_ASSETS = Object.freeze({
  moss: 'assets/tiles/moss.svg',
  fern: 'assets/tiles/fern.svg',
  stone: 'assets/tiles/stone.svg',
  pool: 'assets/tiles/pool.svg',
  thicket: 'assets/tiles/thicket.svg'
})

const FOG_ASSET = 'assets/tiles/fog.svg'
const JOURNAL_TONES = new Set(['info', 'lore', 'move', 'quest', 'loot', 'item', 'heal', 'craft', 'victory', 'danger', 'warning', 'magic', 'muted'])
const HTML_ESCAPES = Object.freeze({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
})

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ESCAPES[character])

const itemLabel = (item) => item.kind === 'shard' ? 'an Aurora Shard' : item.name

const tileAriaLabel = (location, player, isPlayer) => {
  const parts = [location.name]

  if (!location.walkable) {
    parts.push('impassable')
  }

  if (location.feature === 'heartbloom') {
    parts.push(player.shardCount >= REQUIRED_SHARDS ? 'ready to awaken' : 'three cold sockets')
  }

  for (const hazard of location.hazards) {
    if (hazard.type === 'gloomling') {
      parts.push(`${hazard.name}, ${hazard.hp} of ${hazard.maxHp} vitality remaining`)
    } else {
      parts.push(hazard.name)
    }
  }

  for (const item of location.items) {
    parts.push(itemLabel(item))
  }

  if (isPlayer) {
    parts.push('you are here')
  }

  return parts.join(', ')
}

const renderTokenOverlays = (location, player, isPlayer) => {
  const overlays = []

  for (const hazard of location.hazards) {
    const hurtClass = hazard.type === 'gloomling' && hazard.hp < hazard.maxHp ? ' map-token--hurt' : ''
    overlays.push(
      `<img class="map-token map-token--hazard map-token--${hazard.type}${hurtClass}" src="${hazard.icon}" alt="" draggable="false">`
    )
  }

  if (location.feature === 'heartbloom') {
    const awake = player.shardCount >= REQUIRED_SHARDS
    overlays.push(
      `<img class="map-token map-token--heartbloom ${awake ? 'map-token--awake' : 'map-token--dormant'}" src="assets/images/heartbloom-${awake ? 'awake' : 'dormant'}.svg" alt="" draggable="false">`
    )
  }

  for (const item of location.items) {
    overlays.push(
      `<img class="map-token map-token--item map-token--${item.kind}" src="${item.icon}" alt="" draggable="false">`
    )
  }

  if (isPlayer) {
    overlays.push(
      `<span class="explorer" aria-hidden="true"><span class="explorer__halo"></span><img class="explorer__sprite" src="assets/images/player.svg" alt="" draggable="false"></span>`
    )
  }

  return overlays.join('')
}

const renderTile = (location, player, freshKeys) => {
  const tone = (location.x * 3 + location.y * 5) % 4
  const toneClass = `tile--tone-${tone}`

  if (!location.discovered) {
    return `<div class="tile tile--fog ${toneClass}" role="gridcell" aria-label="Unexplored ground"><img class="tile__ground" src="${FOG_ASSET}" alt="" draggable="false"><span class="tile__fog-rune" aria-hidden="true"></span></div>`
  }

  const isPlayer = location.x === player.x && location.y === player.y
  const awake = player.shardCount >= REQUIRED_SHARDS
  const classes = [
    'tile',
    `tile--${location.terrain}`,
    toneClass,
    location.walkable ? 'tile--walkable' : 'tile--barrier'
  ]

  if (location.visited) {
    classes.push('tile--visited')
  }

  if (freshKeys.has(location.id)) {
    classes.push('tile--fresh')
  }

  if (isPlayer) {
    classes.push('tile--player-here')
  }

  if (location.feature === 'heartbloom') {
    classes.push('tile--heartbloom', awake ? 'tile--heartbloom-ready' : 'tile--heartbloom-dormant')
  }

  if (location.hasMonster) {
    classes.push('tile--danger')
  }

  const ground = GROUND_ASSETS[location.terrain] || GROUND_ASSETS.moss
  const label = tileAriaLabel(location, player, isPlayer)
  return `<div class="${classes.join(' ')}" role="gridcell" aria-label="${escapeHtml(label)}"><img class="tile__ground" src="${ground}" alt="" draggable="false"><span class="tile__veil" aria-hidden="true"></span>${renderTokenOverlays(location, player, isPlayer)}</div>`
}

export const renderWorldMap = (world, player, { freshKeys = [] } = {}) => {
  const fresh = freshKeys instanceof Set ? freshKeys : new Set(freshKeys)
  return [...world].map((location) => renderTile(location, player, fresh)).join('')
}

export const renderVitality = (health, maxHealth = MAX_HEALTH) => Array.from({ length: maxHealth }, (_, index) => {
  const full = index < health
  return `<img class="vitality-pip ${full ? 'vitality-pip--full' : 'vitality-pip--empty'}" src="assets/ui/vital-${full ? 'full' : 'empty'}.svg" alt="">`
}).join('')

const questInsight = (player) => {
  if (player.shardCount >= REQUIRED_SHARDS) {
    return { ready: true, text: 'All three shards sing. Reach the Heartbloom and press E to wake it.' }
  }

  if (player.findItem('starlight-lens')) {
    return { ready: true, text: 'Your Starlight Lens can banish every Gloomling and reveal the whole garden.' }
  }

  if (player.findItem('dawn-thread')) {
    return { ready: true, text: 'Dawn Thread is glowing in your satchel. Try attuning the Cracked Prism.' }
  }

  return { ready: false, text: 'The Cracked Prism is missing a piece. Dawn Thread may complete it.' }
}

export const renderQuest = (player) => {
  const found = Math.min(REQUIRED_SHARDS, player.shardCount)
  const gathered = found >= REQUIRED_SHARDS
  const insight = questInsight(player)
  return [
    '<ol class="quest-steps">',
    `  <li class="quest-step ${gathered ? 'quest-step--done' : 'quest-step--active'}">`,
    `    <span class="quest-step__marker" aria-hidden="true">${gathered ? '✓' : '1'}</span>`,
    '    <div class="quest-step__body">',
    '      <h3>Gather the Aurora Shards</h3>',
    '      <p>Three fragments of lost dawn sleep somewhere in the glass garden.</p>',
    '    </div>',
    `    <span class="quest-step__count" aria-label="${found} of ${REQUIRED_SHARDS} shards">${found}<small>/${REQUIRED_SHARDS}</small></span>`,
    '  </li>',
    `  <li class="quest-step ${gathered ? 'quest-step--active' : 'quest-step--locked'}">`,
    `    <span class="quest-step__marker" aria-hidden="true">${gathered ? '2' : '·'}</span>`,
    '    <div class="quest-step__body">',
    '      <h3>Wake the Heartbloom</h3>',
    `      <p>${gathered ? 'Its silver heart is ready. Find it at the far edge of the garden.' : 'The great flower waits at the far edge. It needs all three shards.'}</p>`,
    '    </div>',
    `    <span class="quest-step__state">${gathered ? 'Ready' : 'Sealed'}</span>`,
    '  </li>',
    '</ol>',
    `<div class="quest-insight ${insight.ready ? 'quest-insight--ready' : ''}"><span class="quest-insight__star" aria-hidden="true">✦</span><p>${escapeHtml(insight.text)}</p></div>`
  ].join('')
}

const itemStatus = (item, player) => {
  switch (item.id) {
    case 'cracked-prism':
      return player.findItem('dawn-thread')
        ? { label: 'Ready to attune', ready: true }
        : { label: 'Needs Dawn Thread', ready: false }
    case 'moon-sickle':
      return { label: 'Reusable', ready: true }
    case 'sunpetal-tonic':
      return { label: 'Restores 3 vitality', ready: true }
    case 'dawn-thread':
      return { label: 'Reagent', ready: true }
    case 'starlight-lens':
      return { label: 'One unveiling', ready: true }
    case 'aurora-shard':
      return { label: `${player.shardCount}/${REQUIRED_SHARDS} gathered`, ready: true }
    default:
      return { label: item.kind, ready: true }
  }
}

const renderInventoryCard = (item, count, player) => {
  const status = itemStatus(item, player)
  const actions = item.actionNames().map((actionName) => {
    const label = item.actionLabel(actionName)
    return `<button type="button" class="item-action" data-item-id="${item.id}" data-item-action="${actionName}" aria-label="${escapeHtml(`${label} ${item.name}`)}">${escapeHtml(label)}</button>`
  }).join('')
  return [
    `<article class="item-card item-card--${item.kind} ${status.ready ? 'item-card--ready' : 'item-card--waiting'}">`,
    `  <div class="item-card__icon"><img src="${item.icon}" alt="" draggable="false"><span class="item-card__count" aria-label="Quantity ${count}">×${count}</span></div>`,
    '  <div class="item-card__body">',
    `    <div class="item-card__heading"><h3>${escapeHtml(item.name)}</h3><span class="item-card__tag">${escapeHtml(status.label)}</span></div>`,
    `    <p class="item-card__description">${escapeHtml(item.description)}</p>`,
    `    <div class="item-card__actions">${actions}</div>`,
    '  </div>',
    '</article>'
  ].join('')
}

export const renderInventory = (player) => {
  const groups = [...player.inventory.reduce((byId, item) => {
    const existing = byId.get(item.id)

    if (existing) {
      existing.count += 1
    } else {
      byId.set(item.id, { item, count: 1 })
    }

    return byId
  }, new Map()).values()]

  if (groups.length === 0) {
    return '<div class="inventory-empty"><span aria-hidden="true">◇</span><p>Your satchel is empty. The garden may have other ideas.</p></div>'
  }

  return groups.map(({ item, count }) => renderInventoryCard(item, count, player)).join('')
}

export const renderJournal = (log, limit = 6) => {
  if (!Array.isArray(log) || log.length === 0) {
    return '<p class="journal-entry journal-entry--info">The pages are still blank.</p>'
  }

  return log.slice(-limit).map((entry) => {
    const tone = JOURNAL_TONES.has(entry.tone) ? entry.tone : 'info'
    return `<p class="journal-entry journal-entry--${tone}">${escapeHtml(entry.text)}</p>`
  }).join('')
}

export const interactionLabel = (location, player) => {
  if (location.items.length > 0) {
    if (location.items.length > 1) {
      return 'Collect findings'
    }

    const item = location.items[0]
    return item.kind === 'shard' ? 'Take Aurora Shard' : `Take ${item.name}`
  }

  if (location.feature === 'heartbloom') {
    return player.shardCount >= REQUIRED_SHARDS
      ? 'Wake the Heartbloom'
      : `Offer Shards · ${player.shardCount}/${REQUIRED_SHARDS}`
  }

  return 'Observe surroundings'
}

export const describeSave = (snapshot) => {
  const health = snapshot.player ? snapshot.player.health : 0
  const maxHealth = snapshot.player ? snapshot.player.maxHealth : MAX_HEALTH
  return `Garden ${formatSeed(snapshot.seed)} · ${snapshot.turns} turn${snapshot.turns === 1 ? '' : 's'} · ${health}/${maxHealth} vitality`
}

export const renderResult = ({ status, player, turns, seed }) => {
  const victory = status === 'won'
  const stats = [
    ['Turns', turns],
    ['Shards', `${Math.min(REQUIRED_SHARDS, player.shardCount)}/${REQUIRED_SHARDS}`],
    ['Vitality', `${player.health}/${player.maxHealth}`]
  ].map(([label, value]) => `<div class="result-stat"><dt>${label}</dt><dd>${value}</dd></div>`).join('')
  const actions = victory
    ? '<button class="button button--primary" type="button" data-result-action="new">Explore a new garden</button><button class="button button--quiet" type="button" data-result-action="review">Review the map</button>'
    : '<button class="button button--primary" type="button" data-result-action="retry">Try this garden again</button><button class="button button--quiet" type="button" data-result-action="new">Plant a new garden</button><button class="button button--text" type="button" data-result-action="review">Review the map</button>'

  return [
    `<div class="result ${victory ? 'result--victory' : 'result--defeat'}">`,
    '  <div class="result__art" aria-hidden="true">',
    `    <span class="result__halo"></span><img src="assets/images/heartbloom-${victory ? 'awake' : 'dormant'}.svg" alt="">`,
    '  </div>',
    `  <p class="eyebrow result__eyebrow">${victory ? 'THE GREENHOUSE BREATHES AGAIN' : 'THE LANTERN GUTTERS'}</p>`,
    `  <h2 class="result__title" id="result-title">${victory ? 'The Heartbloom awakens.' : 'The garden falls quiet.'}</h2>`,
    `  <p class="result__copy">${victory ? 'Dawn runs down the silver roots and out through every pane of glass. Somewhere above the clouds, the old greenhouse begins to glow like a second sunrise.' : 'The dark drinks your lantern, and the glass garden folds back into silence. Every path is a lesson; the Heartbloom will wait for another try.'}</p>`,
    `  <dl class="result__stats">${stats}</dl>`,
    `  <p class="result__seed">GARDEN <span>${formatSeed(seed)}</span></p>`,
    `  <div class="result__actions">${actions}</div>`,
    '</div>'
  ].join('')
}
