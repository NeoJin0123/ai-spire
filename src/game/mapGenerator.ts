import { ENEMIES, FLOOR3_BOSS_IDS } from '../data/enemies';
import { EndingRoute, EnemyId, FloorMap, MapNode, NodeType } from '../types/game';
import { generateEncounter } from './encounterGenerator';
import { createRng, pickRandom } from './rng';

export const FLOOR_STEPS: Record<number, number> = {
  1: 5,
  2: 7,
  3: 8,
  4: 10,
  5: 10,
  6: 4,
};

function getFloor5Boss(route: EndingRoute): EnemyId {
  if (route === 'ending2') return 'lone-warrior';
  if (route === 'ending3') return 'fighter';
  return 'liang-wufeng';
}

export function generateAllFloors(seed: number, floor3BossId?: EnemyId): {
  floors: FloorMap[];
  floor3BossId: EnemyId;
} {
  const rng = createRng(seed);
  const chosenBoss3 = floor3BossId ?? pickRandom(FLOOR3_BOSS_IDS, rng);
  const floors: FloorMap[] = [];

  for (let floor = 1; floor <= 6; floor++) {
    floors.push(generateSingleFloor(floor, chosenBoss3, 'ending1', rng));
  }

  return { floors, floor3BossId: chosenBoss3 };
}

export function generateSingleFloor(
  floor: number,
  floor3BossId: EnemyId,
  endingRoute: EndingRoute,
  rng: () => number
): FloorMap {
  const steps = FLOOR_STEPS[floor];
  const nodes: MapNode[] = [];
  const laneCount = floor === 6 ? 2 : 3;

  const makeNodeId = (s: number, l: number) => `f${floor}-s${s}-l${l}`;

  for (let step = 1; step <= steps; step++) {
    const isFinalStep = step === steps;
    const isBossFloor = floor === 3 || floor === 5 || floor === 6;

    if (isFinalStep && isBossFloor) {
      // Single centered Boss node
      const bossId: EnemyId =
        floor === 3
          ? floor3BossId
          : floor === 5
            ? getFloor5Boss(endingRoute)
            : 'terminator-claude';
      nodes.push({
        id: makeNodeId(step, 1),
        floor,
        step,
        lane: 1,
        type: 'boss',
        nextIds: [],
        cleared: false,
        bossId,
        enemyIds: [bossId],
        encounterWeight: ENEMIES[bossId].weight,
      });
      continue;
    }

    const lanesInStep = step === 1 ? 2 : laneCount;
    for (let l = 0; l < lanesInStep; l++) {
      const lane = lanesInStep === 2 && laneCount === 3 ? (l === 0 ? 0 : 2) : l;
      const type = pickNodeTypeForStep(floor, step, lane, steps, rng);
      let enemyIds: EnemyId[] | undefined;
      let encounterWeight: number | undefined;

      if (type === 'combat' || type === 'elite') {
        const requireElite = type === 'elite' || floor === 4 || floor === 5;
        const enc = generateEncounter(floor, requireElite, rng);
        enemyIds = enc.enemyIds;
        encounterWeight = enc.totalWeight;
      }

      nodes.push({
        id: makeNodeId(step, lane),
        floor,
        step,
        lane,
        type,
        nextIds: [],
        cleared: false,
        enemyIds,
        encounterWeight,
      });
    }
  }

  // Connect steps with guaranteed forward paths and zero unreachable nodes
  for (let step = 1; step < steps; step++) {
    const current = nodes.filter((n) => n.step === step);
    const next = nodes.filter((n) => n.step === step + 1);
    const incoming = new Set<string>();

    for (const c of current) {
      // Sort next nodes by lane distance
      const sorted = [...next].sort((a, b) => Math.abs(a.lane - c.lane) - Math.abs(b.lane - c.lane));
      const primary = sorted[0];
      c.nextIds.push(primary.id);
      incoming.add(primary.id);

      if (sorted.length > 1 && rng() < 0.55) {
        c.nextIds.push(sorted[1].id);
        incoming.add(sorted[1].id);
      }
    }

    // Ensure every node in `next` has at least one incoming edge
    for (const n of next) {
      if (!incoming.has(n.id)) {
        const closest = [...current].sort((a, b) => Math.abs(a.lane - n.lane) - Math.abs(b.lane - n.lane))[0];
        if (!closest.nextIds.includes(n.id)) {
          closest.nextIds.push(n.id);
        }
      }
    }
  }

  return { floor, steps, nodes };
}

function pickNodeTypeForStep(
  floor: number,
  step: number,
  lane: number,
  totalSteps: number,
  rng: () => number
): NodeType {
  // Step 1 is always combat (or elite on F4/F5)
  if (step === 1) {
    return floor >= 4 ? 'elite' : 'combat';
  }

  // Floor 2: guarantee at least 1 elite on EVERY path by placing an elite layer at step 5
  if (floor === 2 && step === 5) {
    return 'elite';
  }

  // Floor 3: guarantee at least 2 elites on EVERY path by placing elite layers at step 3 and step 6
  if (floor === 3 && (step === 3 || step === 6)) {
    return 'elite';
  }

  // Pre-boss step on Boss floors (F3 step 7, F5 step 9, F6 step 3): rest or shop
  if ((floor === 3 || floor === 5 || floor === 6) && step === totalSteps - 1) {
    return lane === 1 ? 'shop' : 'rest';
  }

  // Floor 4 & 5: every combat node is elite (guaranteed at least 1 elite per combat node!)
  // Still include rest, shop, and event nodes for Spire variety
  if (floor === 4 || floor === 5) {
    if (step === 4 || step === 8) return lane === 1 ? 'shop' : 'rest';
    if (step === 3 || step === 6) return lane === 1 ? 'elite' : 'event';
    const r = rng();
    if (r < 0.62) return 'elite';
    if (r < 0.78) return 'event';
    if (r < 0.9) return 'rest';
    return 'shop';
  }

  // Floor 6: 4 steps -> Step 1 combat, Step 2 event/elite, Step 3 rest, Step 4 Boss
  if (floor === 6) {
    if (step === 2) return lane === 0 ? 'event' : 'elite';
    return 'rest';
  }

  // General Floors 1, 2, 3 mix — vary across lanes so every column has meaningful choices
  if (step === 2) {
    return lane === 1 ? 'event' : rng() < 0.6 ? 'combat' : 'event';
  }
  if (step === 4) {
    if (lane === 0) return 'rest';
    if (lane === 1) return 'shop';
    return 'combat';
  }

  const r = rng();
  if (r < 0.46) return 'combat';
  if (r < 0.66) return 'event';
  if (r < 0.8) return 'rest';
  if (r < 0.92) return 'shop';
  return floor >= 2 ? 'elite' : 'combat';
}

export function updateFloor5BossInFloors(floors: FloorMap[], route: EndingRoute): FloorMap[] {
  const newBossId = getFloor5Boss(route);
  return floors.map((f) => {
    if (f.floor !== 5) return f;
    return {
      ...f,
      nodes: f.nodes.map((n) => {
        if (n.type !== 'boss') return n;
        return {
          ...n,
          bossId: newBossId,
          enemyIds: [newBossId],
          encounterWeight: ENEMIES[newBossId].weight,
        };
      }),
    };
  });
}
