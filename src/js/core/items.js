import { ITEM_IDS, REQUIRED_SHARDS, TONIC_HEAL } from './constants.js'
import { Item } from './item.js'

const createInspectAction = (message) => () => ({
  ok: true,
  consumed: false,
  turnSpent: false,
  tone: 'lore',
  messages: [message]
})

export const createMoonSickle = () => new Item({
  id: ITEM_IDS.sickle,
  name: 'Moon Sickle',
  description: 'A crescent blade that hums near briars. Clears Thornveil from every adjacent tile without spending vitality.',
  icon: 'assets/images/item-moon-sickle.svg',
  kind: 'tool',
  actionLabels: { use: 'Cut briar' },
  actions: {
    use: ({ game }) => game.cutAdjacentThornveil()
  }
})

export const createSunpetalTonic = () => new Item({
  id: ITEM_IDS.tonic,
  name: 'Sunpetal Tonic',
  description: `Warm cordial distilled from sunpetals. Drink it to restore ${TONIC_HEAL} vitality.`,
  icon: 'assets/images/item-sunpetal-tonic.svg',
  kind: 'consumable',
  actionLabels: { use: 'Drink' },
  actions: {
    use: ({ player }) => {
      if (player.health >= player.maxHealth) {
        return {
          ok: false,
          consumed: false,
          turnSpent: false,
          messages: ['Your lantern burns steady. The tonic is better saved for a wound.']
        }
      }

      const healed = player.heal(TONIC_HEAL)
      return {
        ok: true,
        consumed: true,
        tone: 'heal',
        messages: [`Sunpetal warmth spreads through you. Vitality restored by ${healed}.`]
      }
    }
  }
})

export const createCrackedPrism = () => new Item({
  id: ITEM_IDS.prism,
  name: 'Cracked Prism',
  description: 'A hairline fracture splits its light. Something bright and woven could bind it whole.',
  icon: 'assets/images/item-cracked-prism.svg',
  kind: 'tool',
  actionLabels: { attune: 'Attune' },
  actions: {
    attune: ({ player }) => {
      if (!player.findItem(ITEM_IDS.thread)) {
        return {
          ok: false,
          consumed: false,
          turnSpent: false,
          messages: ['The crack in the prism stays dark. It seems to be waiting for something bright and woven.']
        }
      }

      return {
        ok: true,
        consumed: true,
        consumeIds: [ITEM_IDS.prism, ITEM_IDS.thread],
        produceIds: [ITEM_IDS.lens],
        tone: 'craft',
        messages: ['Dawn Thread winds through the fracture. The prism closes around its light and becomes a Starlight Lens.']
      }
    },
    inspect: createInspectAction('A broken prism, warm to the touch. Threads of light gather at its fracture when you hold something woven nearby.')
  }
})

export const createDawnThread = () => new Item({
  id: ITEM_IDS.thread,
  name: 'Dawn Thread',
  description: 'A glinting skein of first-light, light enough to mend a broken thing. The Cracked Prism seems to recognize it.',
  icon: 'assets/images/item-dawn-thread.svg',
  kind: 'material',
  actionLabels: { inspect: 'Inspect' },
  actions: {
    inspect: createInspectAction('It is not thread for mending cloth. Its light snags on the crack in your prism, as if eager to be joined.')
  }
})

export const createStarlightLens = () => new Item({
  id: ITEM_IDS.lens,
  name: 'Starlight Lens',
  description: 'A whole prism filled with dawn. Use it once to scatter every Gloomling and reveal the entire garden.',
  icon: 'assets/images/item-starlight-lens.svg',
  kind: 'tool',
  actionLabels: { use: 'Unveil' },
  actions: {
    use: ({ game }) => game.unveilGarden()
  }
})

export const createAuroraShard = () => new Item({
  id: ITEM_IDS.shard,
  name: 'Aurora Shard',
  description: "One third of the Heartbloom's lost dawn. It is warm enough to stir the dark.",
  icon: 'assets/images/item-aurora-shard.svg',
  kind: 'shard',
  actionLabels: { inspect: 'Inspect' },
  actions: {
    inspect: ({ player }) => ({
      ok: true,
      consumed: false,
      turnSpent: false,
      tone: 'lore',
      messages: [
        `The Aurora Shard turns like a drop of sunrise in your palm. You carry ${player.shardCount} of ${REQUIRED_SHARDS}.`
      ]
    })
  }
})

const ITEM_FACTORIES = Object.freeze({
  [ITEM_IDS.sickle]: createMoonSickle,
  [ITEM_IDS.tonic]: createSunpetalTonic,
  [ITEM_IDS.prism]: createCrackedPrism,
  [ITEM_IDS.thread]: createDawnThread,
  [ITEM_IDS.lens]: createStarlightLens,
  [ITEM_IDS.shard]: createAuroraShard
})

export const STARTING_ITEM_IDS = Object.freeze([
  ITEM_IDS.sickle,
  ITEM_IDS.tonic,
  ITEM_IDS.prism
])

export const createItem = (itemId) => {
  const factory = ITEM_FACTORIES[itemId]

  if (typeof factory !== 'function') {
    throw new Error(`Unknown item id: ${itemId}`)
  }

  return factory()
}
