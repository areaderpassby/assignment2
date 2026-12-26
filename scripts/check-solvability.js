// QA helper: plays hundreds of generated gardens with a deterministic planner.
// It is deliberately outside Vitest so that routine unit-test runs stay fast.
import { DIRECTIONS } from '../src/js/core/constants.js'
import { Game } from '../src/js/core/game.js'

const directionBetween = (from, to) => Object.entries(DIRECTIONS).find(([, step]) =>
  from.x + step.dx === to.x && from.y + step.dy === to.y
)?.[0]

const movementCost = (location) => {
  let health = 0
  let turns = 1
  const blocker = location.blockingHazard

  if (blocker) {
    if (blocker.type === 'thornveil') {
      turns += 1
    } else if (blocker.type === 'gloomling') {
      turns += blocker.hp
      health += blocker.hp === 2 ? 1 : 0
    }
  }

  for (const hazard of location.hazards) {
    if (hazard.type === 'mirepool') {
      health += 1
    }
  }

  return { health, turns }
}

const shortestPath = (game, target) => {
  const start = game.player.location
  const dist = new Map([[start.id, [0, 0]]])
  const previous = new Map()
  const queue = [start]
  const visited = new Set()

  while (queue.length > 0) {
    queue.sort((a, b) => {
      const da = dist.get(a.id)
      const db = dist.get(b.id)
      return da[0] - db[0] || da[1] - db[1] || a.y - b.y || a.x - b.x
    })
    const current = queue.shift()

    if (visited.has(current.id)) {
      continue
    }
    visited.add(current.id)

    if (current === target) {
      break
    }

    const base = dist.get(current.id)

    for (const neighbor of game.world.passableNeighbors(current)) {
      if (!neighbor.blockingHazard) {
        const cost = movementCost(neighbor)
        const next = [base[0] + cost.health, base[1] + cost.turns]
        const old = dist.get(neighbor.id)
        if (!old || next[0] < old[0] || (next[0] === old[0] && next[1] < old[1])) {
          dist.set(neighbor.id, next)
          previous.set(neighbor.id, current)
          queue.push(neighbor)
        }
      } else {
        const next = [base[0] + 0, base[1] + 1]
        const old = dist.get(neighbor.id)
        if (!old || next[0] < old[0] || (next[0] === old[0] && next[1] < old[1])) {
          dist.set(neighbor.id, next)
          previous.set(neighbor.id, current)
          queue.push(neighbor)
        }
      }
    }
  }

  if (!previous.has(target.id) && target !== start) {
    throw new Error('Target is unreachable.')
  }

  const path = []
  let current = target

  while (current) {
    path.unshift(current)
    current = previous.get(current.id)
  }

  return { path, cost: dist.get(target.id) }
}

const ensureHealth = (game) => {
  while (game.status === 'playing' && game.player.health <= 3 && game.player.itemCount('sunpetal-tonic') > 0) {
    game.useItem('sunpetal-tonic', 'use')
  }
}

const solve = (seed) => {
  const game = new Game({ seed })
  game.start()
  let guard = 0

  const travel = (target) => {
    let steps = 0

    while (game.status === 'playing' && game.player.location !== target) {
      guard += 1
      steps += 1

      if (guard > 2000 || steps > 500) {
        throw new Error(`Loop guard tripped while travelling to ${target.id}.`)
      }

      const { path } = shortestPath(game, target)
      const next = path[1]
      const blocker = next.blockingHazard
      let requiredHealth = 0

      if (blocker) {
        if (blocker.type === 'thornveil') {
          const cut = game.useItem('moon-sickle', 'use')
          if (!cut.ok) {
            throw new Error(`Sickle failed at ${game.player.location.id} for ${next.id}: ${cut.messages.join(' ')}`)
          }
        } else if (blocker.type === 'gloomling') {
          requiredHealth = blocker.hp === 2 ? 1 : 0
        }
      } else {
        requiredHealth = movementCost(next).health
      }

      while (game.player.health <= requiredHealth && game.player.itemCount('sunpetal-tonic') > 0) {
        game.useItem('sunpetal-tonic', 'use')
      }

      const direction = directionBetween(game.player.location, next)
      const result = game.move(direction)

      if (!result.ok && !result.combat) {
        throw new Error(`Move failed at ${game.player.location.id} -> ${next.id} (${direction}): ${result.messages.join(' ')}`)
      }

      ensureHealth(game)
    }

    if (game.status !== 'playing') {
      return
    }

    if (target.items.length > 0) {
      game.interact()
    }

    if (game.player.findItem('dawn-thread') && game.player.findItem('cracked-prism')) {
      const attuned = game.useItem('cracked-prism', 'attune')
      if (attuned.ok) {
        game.useItem('starlight-lens', 'use')
      }
    }
  }

  for (let round = 0; round < 40 && game.status === 'playing' && game.player.shardCount < 3; round += 1) {
    const targets = [...game.world].filter((location) =>
      location.items.some((item) => item.kind === 'shard') ||
      (location.items.some((item) => item.id === 'sunpetal-tonic') && game.player.health < game.player.maxHealth)
    )

    if (targets.length === 0) {
      break
    }

    const ranked = targets.map((target) => ({ target, ...shortestPath(game, target) }))
      .sort((a, b) => {
        const ratioA = (a.cost[0] + 0.001) / (a.target.items.some((item) => item.kind === 'shard') ? 2 : 1)
        const ratioB = (b.cost[0] + 0.001) / (b.target.items.some((item) => item.kind === 'shard') ? 2 : 1)
        return ratioA - ratioB || a.cost[1] - b.cost[1]
      })
    travel(ranked[0].target)
  }

  if (game.status === 'playing' && game.player.shardCount === 3) {
    travel(game.world.goal)
    if (game.status === 'playing') {
      game.interact()
    }
  }

  return {
    seed,
    status: game.status,
    shards: game.player.shardCount,
    health: game.player.health,
    turns: game.turns,
    tonics: game.player.itemCount('sunpetal-tonic'),
    actionCount: guard
  }
}

const requestedRuns = Number.parseInt(process.argv[2] || '500', 10)

if (!Number.isInteger(requestedRuns) || requestedRuns < 1 || requestedRuns > 10000) {
  process.stderr.write('Usage: node scripts/check-solvability.js [number-of-seeds, 1-10000]\n')
  process.exit(1)
}

const seeds = []
for (let index = 0; index < requestedRuns; index += 1) {
  seeds.push(index === 0 ? 0 : (Math.imul(index, 2654435761) >>> 0))
}
seeds.push(12345, 2026, 4294967295)

const failures = []
let minHealth = Infinity
let maxTurns = 0

for (const seed of seeds) {
  try {
    const result = solve(seed)
    if (result.status !== 'won') {
      failures.push(result)
    } else {
      minHealth = Math.min(minHealth, result.health)
      maxTurns = Math.max(maxTurns, result.turns)
    }
  } catch (error) {
    failures.push({ seed, error: error.message })
  }
}

process.stdout.write(`${JSON.stringify({ runs: seeds.length, failures: failures.slice(0, 15), failureCount: failures.length, minHealth, maxTurns }, null, 2)}\n`)

if (failures.length > 0) {
  process.exitCode = 1
}
