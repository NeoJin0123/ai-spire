import { ALL_ITEM_IDS, REWARD_CARD_POOL } from '../data/cardsAndItems';
import { ELITE_ENEMY_IDS, ENEMIES, NORMAL_ENEMY_IDS } from '../data/enemies';
import { AI_SKILLS } from '../data/skills';
import { CombatReward, EnemyId, SkillDef } from '../types/game';
import { pickRandom, shuffleArray } from './rng';

export const FLOOR_WEIGHT_RANGES: Record<number, [number, number]> = {
  1: [2, 5],
  2: [4, 8],
  3: [6, 11],
  4: [9, 14],
  5: [11, 16],
  6: [13, 18],
};

export interface GeneratedEncounter {
  enemyIds: EnemyId[];
  totalWeight: number;
}

/**
 * Generates an enemy squad whose total weight falls inside FLOOR_WEIGHT_RANGES[floor].
 * For Floor 4 & 5, or when requireElite is true, guarantees at least 1 elite enemy.
 */
export function generateEncounter(
  floor: number,
  requireElite: boolean,
  rng: () => number
): GeneratedEncounter {
  const [minW, maxW] = FLOOR_WEIGHT_RANGES[floor] ?? [11, 16];
  const mustHaveElite = requireElite || floor === 4 || floor === 5;

  const chosen: EnemyId[] = [];
  let weight = 0;

  if (mustHaveElite) {
    const validElites = ELITE_ENEMY_IDS.filter((id) => ENEMIES[id].weight <= maxW);
    const eliteId = pickRandom(validElites.length > 0 ? validElites : ELITE_ENEMY_IDS, rng);
    chosen.push(eliteId);
    weight += ENEMIES[eliteId].weight;
  }

  // Add normal or elite monsters until we reach [minW, maxW] and max 3 enemies
  let guard = 0;
  while (weight < minW && chosen.length < 3 && guard < 30) {
    guard++;
    const remaining = maxW - weight;
    const pool: EnemyId[] = [
      ...NORMAL_ENEMY_IDS.filter((id) => ENEMIES[id].weight <= remaining),
      ...(floor >= 3 ? ELITE_ENEMY_IDS.filter((id) => ENEMIES[id].weight <= remaining) : []),
    ];
    if (pool.length === 0) break;
    const pick = pickRandom(pool, rng);
    chosen.push(pick);
    weight += ENEMIES[pick].weight;
  }

  // Optionally add 1 more normal monster within budget for variety
  if (chosen.length < 3 && weight < maxW - 1 && rng() < 0.45) {
    const remaining = maxW - weight;
    const normals = NORMAL_ENEMY_IDS.filter((id) => ENEMIES[id].weight <= remaining);
    if (normals.length > 0) {
      const extra = pickRandom(normals, rng);
      chosen.push(extra);
      weight += ENEMIES[extra].weight;
    }
  }

  // Final safety clamp if somehow below minW (e.g. random low picks hit 3 slot cap)
  while (weight < minW) {
    const minNeeded = minW - weight;
    const candidate = NORMAL_ENEMY_IDS.find((id) => ENEMIES[id].weight >= minNeeded && weight + ENEMIES[id].weight <= maxW);
    if (candidate && chosen.length < 4) {
      chosen.push(candidate);
      weight += ENEMIES[candidate].weight;
    } else {
      // Upgrade first normal to an elite if needed
      const normIdx = chosen.findIndex((id) => ENEMIES[id].tier === 'normal');
      if (normIdx >= 0) {
        const prevW = ENEMIES[chosen[normIdx]].weight;
        const elite = pickRandom(ELITE_ENEMY_IDS, rng);
        chosen[normIdx] = elite;
        weight = weight - prevW + ENEMIES[elite].weight;
      } else {
        break;
      }
    }
  }

  return { enemyIds: chosen, totalWeight: weight };
}

export function generateCombatReward(params: {
  weight: number;
  noDamageTaken: boolean;
  ownedSkillIds: string[];
  hasAffordableSkill: boolean;
  isBoss: boolean;
  rng: () => number;
}): CombatReward {
  const { weight, noDamageTaken, ownedSkillIds, hasAffordableSkill, isBoss, rng } = params;
  const mult = noDamageTaken ? 1.1 : 1.0;

  let gold = Math.round((12 + weight * 5.2 + Math.floor(rng() * 8)) * mult);
  if (hasAffordableSkill) {
    gold += 12;
  }

  // Weight-based allocation of stat bonuses & recovery
  const atkGain =
    isBoss || weight >= 10 || rng() < 0.35 + weight * 0.03
      ? Math.max(1, Math.round((1 + Math.floor(weight / 11)) * mult))
      : 0;

  const hpHeal = Math.max(4, Math.round((4 + weight * 0.6) * mult));
  const shieldGain =
    weight >= 4 || rng() < 0.65
      ? Math.max(2, Math.round((2 + weight * 0.45) * mult))
      : 0;

  const itemChance = isBoss ? 0.9 : Math.min(0.75, 0.2 + weight * 0.03);
  const item = rng() < itemChance ? pickRandom(ALL_ITEM_IDS, rng) : null;

  // Skill drop probability (higher on elites/bosses and slightly boosted on no-damage)
  const baseSkillChance = isBoss ? 0.9 : Math.min(0.8, 0.24 + weight * 0.032);
  const finalSkillChance = Math.min(0.95, baseSkillChance + (noDamageTaken ? 0.14 : 0));

  const unownedSkills = AI_SKILLS.filter((s) => !ownedSkillIds.includes(s.id));
  let skill: SkillDef | null = null;
  if (unownedSkills.length > 0 && rng() < finalSkillChance) {
    skill = pickRandom(unownedSkills, rng);
  }

  const cardChoices = shuffleArray(REWARD_CARD_POOL, rng).slice(0, 3);

  return {
    weight,
    noDamageTaken,
    gold,
    atkGain,
    hpHeal,
    shieldGain,
    item,
    skill,
    cardChoices,
  };
}
