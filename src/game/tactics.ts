import type { Enemy } from './content.ts'

export interface Intent {
  readonly attack: number
  readonly block: number
  readonly heal: number
}

interface Situation {
  site: Enemy
  enemy: number
  hp: number
  pressure: number
  healsLeft: number
}

function move(attack: number, block = 0, heal = 0): Intent {
  return Object.freeze({ attack, block, heal })
}

// Decide once before the deal. Only the previous exchange is visible to the enemy.
export function planEnemyMove(battle: Situation, last?: Intent, parried = false): Intent {
  const { site, enemy, hp, pressure, healsLeft } = battle
  const { power, tactic, heal } = site
  const guard = Math.round(power * 0.6)
  const boss = tactic === 'boss'
  const counter = () => move(power - (boss ? 1 : 2), guard)
  const heavy = power + (boss ? 8 : 3)
  const canHitHard = last?.attack !== heavy

  // The hero can still foil a finishing blow by healing or playing a shield.
  if (hp <= power) return move(power)
  if (hp <= heavy && canHitHard) return move(heavy)
  if (!last) return tactic === 'warden' ? counter() : move(power)

  const wounded = enemy <= site.hp * 0.65
  const underFire = pressure >= Math.min(16, 2 * power)
  if (wounded && healsLeft && !last.heal && site.hp - enemy >= heal) {
    // At low health, spend the whole action recovering behind a shield.
    return enemy <= site.hp / 3 ? move(0, guard, heal) : move(power - 2, 0, heal)
  }

  if (last.block) return move(heavy)
  if (!last.heal && underFire) {
    if (tactic === 'warden') return move(0, guard + 4)
    if (tactic === 'duelist' || tactic === 'bloom' || boss || wounded) return counter()
  }
  if (canHitHard && (parried || !pressure || wounded || tactic === 'hunter')) return move(heavy)
  return move(power)
}
