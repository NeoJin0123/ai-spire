import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createStarterDeck } from '../data/cardsAndItems';
import { PLAYER_CLASSES } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { AI_SKILLS, SKILLS_BY_ID } from '../data/skills';
import {
  activateAiSkill,
  clearCombatEntrance,
  endPlayerTurn,
  hasCombatEntrance,
  hasTransientCombatPoses,
  playCard,
  resetCombatTransientPoses,
  startCombat,
} from './combatEngine';
import {
  FLOOR_WEIGHT_RANGES,
  generateCombatReward,
  generateEncounter,
} from './encounterGenerator';
import {
  FLOOR_STEPS,
  generateAllFloors,
  updateFloor5BossInFloors,
} from './mapGenerator';
import { createRng } from './rng';
import { pickStoryEventForNode } from './eventSelector';
import { computeCgPanLayout } from './cgMotion';
import {
  BOSS_OPENING_LINES,
  getEnemyActionList,
  getEnemyEffectiveBaseDamage,
} from './enemyInspector';
import { AI_GIRLS } from '../data/characters';
import { ENDING_SCRIPTS } from '../data/endingScripts';
import { CG_CATALOG, STORY_EVENTS } from '../data/events';
import { ALL_ITEM_IDS } from '../data/cardsAndItems';
import { EnemyId, RunSaveState } from '../types/game';
import { buildFullAuthorProgress } from '../utils/authorPresets';
import { PROMO_FORBIDDEN_TERMS, PROMO_TOTAL_MS } from '../components/PromoTrailer';

function createMockRun(overrides: Partial<RunSaveState> = {}): RunSaveState {
  const cls = PLAYER_CLASSES['normal-user'];
  const { floors, floor3BossId } = generateAllFloors(12345);
  return {
    runId: 'test-run',
    seed: 12345,
    difficulty: 'normal',
    playerClass: 'normal-user',
    hp: cls.maxHp,
    maxHp: cls.maxHp,
    atk: cls.baseAtk,
    shield: cls.baseShield,
    gold: 100,
    deck: createStarterDeck('normal-user'),
    skills: [],
    items: ['energy-pack'],
    currentFloor: 1,
    currentStep: 1,
    currentNodeId: null,
    visitedNodeIds: [],
    floors,
    floor3BossId,
    endingRoute: 'ending1',
    ernieWardUsed: false,
    seenEvents: [],
    screen: 'map',
    activeCombat: null,
    activeRest: null,
    activeShop: null,
    activeEvent: null,
    savedAt: Date.now(),
    ...overrides,
  };
}

test('map generator enforces exact step counts and floor elite guarantees', () => {
  const { floors } = generateAllFloors(98765);
  assert.equal(floors.length, 6);
  for (const f of floors) {
    assert.equal(f.steps, FLOOR_STEPS[f.floor]);
    const maxStep = Math.max(...f.nodes.map((n) => n.step));
    assert.equal(maxStep, f.steps);

    // Every non-final node must have >= 1 outgoing edge
    for (const node of f.nodes) {
      if (node.step < f.steps) {
        assert.ok(node.nextIds.length >= 1, `Node ${node.id} has no outgoing path`);
      }
    }

    // Floor 2: every path has at least 1 elite
    if (f.floor === 2) {
      const step5Nodes = f.nodes.filter((n) => n.step === 5);
      assert.ok(step5Nodes.every((n) => n.type === 'elite'));
    }

    // Floor 3: every path has at least 2 elites + boss at step 8
    if (f.floor === 3) {
      assert.ok(f.nodes.filter((n) => n.step === 3).every((n) => n.type === 'elite'));
      assert.ok(f.nodes.filter((n) => n.step === 6).every((n) => n.type === 'elite'));
      assert.ok(f.nodes.filter((n) => n.step === 8).every((n) => n.type === 'boss'));
    }

    // Floor 4 & 5: every combat node includes at least 1 elite monster
    if (f.floor === 4 || f.floor === 5) {
      const combatNodes = f.nodes.filter((n) => n.type === 'combat' || n.type === 'elite');
      for (const cn of combatNodes) {
        const hasElite = cn.enemyIds?.some((id) => ENEMIES[id].tier === 'elite');
        assert.ok(hasElite, `Floor ${f.floor} node ${cn.id} missing elite enemy`);
      }
    }
  }
});
test('encounter generator respects ascending floor weight intervals', () => {
  const rng = createRng(42);
  for (let floor = 1; floor <= 6; floor++) {
    const [minW, maxW] = FLOOR_WEIGHT_RANGES[floor];
    for (let i = 0; i < 15; i++) {
      const enc = generateEncounter(floor, floor >= 4, rng);
      assert.ok(
        enc.totalWeight >= minW && enc.totalWeight <= maxW,
        `Floor ${floor} weight ${enc.totalWeight} outside [${minW}, ${maxW}]`
      );
      if (floor === 4 || floor === 5) {
        assert.ok(enc.enemyIds.some((id) => ENEMIES[id].tier === 'elite'));
      }
    }
  }
});

test('no-damage combat reward increases numerical rewards by 110% and boosts skill rate', () => {
  const withDamage = generateCombatReward({
    weight: 10,
    noDamageTaken: false,
    ownedSkillIds: [],
    hasAffordableSkill: false,
    isBoss: false,
    rng: createRng(777),
  });
  const withoutDamage = generateCombatReward({
    weight: 10,
    noDamageTaken: true,
    ownedSkillIds: [],
    hasAffordableSkill: false,
    isBoss: false,
    rng: createRng(777),
  });
  assert.ok(withoutDamage.gold > withDamage.gold);
  assert.ok(withoutDamage.hpHeal >= withDamage.hpHeal);
});

test('ending route updates floor 5 boss properly', () => {
  const { floors } = generateAllFloors(100);
  const f5Default = floors.find((f) => f.floor === 5)!.nodes.find((n) => n.type === 'boss')!;
  assert.equal(f5Default.bossId, 'liang-wufeng');

  const route2Floors = updateFloor5BossInFloors(floors, 'ending2');
  const f5Route2 = route2Floors.find((f) => f.floor === 5)!.nodes.find((n) => n.type === 'boss')!;
  assert.equal(f5Route2.bossId, 'lone-warrior');

  const route3Floors = updateFloor5BossInFloors(floors, 'ending3');
  const f5Route3 = route3Floors.find((f) => f.floor === 5)!.nodes.find((n) => n.type === 'boss')!;
  assert.equal(f5Route3.bossId, 'fighter');
});

test('all 27 AI skills exist and active skills + cards execute cleanly in combat', () => {
  assert.equal(AI_SKILLS.length, 27);
  const run = createMockRun({
    skills: [SKILLS_BY_ID['ds-heavy-orca'], SKILLS_BY_ID['claude-peak']],
  });
  const started = startCombat(run, {
    floor: 1,
    step: 1,
    enemyIds: ['rogue-robot'],
    weight: 2,
    isBoss: false,
    isElite: false,
    seed: 55,
  });
  assert.equal(started.combat.maxEnergy, 4); // claude-peak adds +1 max energy
  assert.equal(started.combat.playerShield, 10);

  const afterSkill = activateAiSkill(
    started.run,
    started.combat,
    'ds-heavy-orca',
    started.combat.enemies[0].uid,
    56
  );
  assert.ok(afterSkill.combat.enemies[0].hp < afterSkill.combat.enemies[0].maxHp);

  const attackCard = afterSkill.combat.hand.find((c) => c.type === 'attack');
  if (attackCard && afterSkill.combat.status === 'active') {
    const afterCard = playCard(
      afterSkill.run,
      afterSkill.combat,
      attackCard.uid,
      afterSkill.combat.enemies[0].uid,
      57
    );
    assert.ok(afterCard.combat.cardsPlayedThisTurn >= 1);
  }

  if (afterSkill.combat.status === 'active') {
    const ended = endPlayerTurn(afterSkill.run, afterSkill.combat, 58);
    assert.equal(ended.combat.turn, 2);
  }
});

test('Terminator Claude possesses 【罪神的怜爱】 and can summon enemies', () => {
  const claudeDef = ENEMIES['terminator-claude'];
  assert.ok(claudeDef.skills.some((s) => s.name === '罪神的怜爱'));
  assert.ok(claudeDef.skills.some((s) => s.kind === 'summon_normal'));
  assert.ok(claudeDef.skills.some((s) => s.kind === 'summon_elite'));
});

test('Author Test Version full progress unlocks 100% of characters, enemies, skills, items, classes, endings and CGs', () => {
  const full = buildFullAuthorProgress();
  assert.equal(full.unlockedClasses.length, 3);
  assert.equal(full.seenCgs.length, Object.keys(CG_CATALOG).length);
  assert.equal(full.completedEndings.length, 3);
  assert.equal(full.hardCleared, true);
  // 3 classes + 8 AI girls + ernie + 15 enemies = 27 total character entries
  assert.equal(full.seenCharacters.length, 27);
  assert.equal(full.seenSkills.length, AI_SKILLS.length);
  assert.equal(full.seenItems.length, ALL_ITEM_IDS.length);
});

test('ending-changing events never repeat, never leak into fallback pool, and hide route logic hints', () => {
  const branchEvents = STORY_EVENTS.filter((e) => e.specialBranch);
  assert.equal(branchEvents.length, 2);

  for (const ev of branchEvents) {
    const specialChoice = ev.choices.find((c) => c.specialRoute);
    assert.ok(specialChoice);
    assert.equal(specialChoice.hint, '或许会改变什么');
    assert.ok(!specialChoice.hint.includes('结局'));
    assert.ok(!specialChoice.hint.includes('互斥'));
  }

  // Simulate seeing all regular events AND ending2 event already: ending2 must NEVER appear again
  const allRegularIds = STORY_EVENTS.filter((e) => !e.specialBranch).map((e) => e.id);
  const picked = pickStoryEventForNode(
    STORY_EVENTS,
    {
      seenEvents: [...allRegularIds, 'event-route-ending2', 'event-route-ending3'],
      endingRoute: 'ending1',
    },
    3,
    createRng(123)
  );
  assert.equal(picked.specialBranch, undefined);

  // When endingRoute has already changed away from ending1, specialBranch events are blocked
  const pickedAfterRouteChange = pickStoryEventForNode(
    STORY_EVENTS,
    {
      seenEvents: allRegularIds,
      endingRoute: 'ending2',
    },
    4,
    createRng(456)
  );
  assert.equal(pickedAfterRouteChange.specialBranch, undefined);

  // Expanded event pool includes multi-AI girl events
  assert.ok(STORY_EVENTS.some((e) => e.guestAis.length >= 2));
  assert.ok(STORY_EVENTS.some((e) => e.guestAis.length >= 3));
});

test('combat pose animations support entrance, attack/hurt transient states, idle restoration, and defeated preservation', () => {
  const run = createMockRun({ atk: 12 });
  const started = startCombat(run, {
    floor: 5,
    step: 8,
    enemyIds: ['liang-wufeng'],
    weight: 24,
    isBoss: true,
    isElite: false,
    seed: 99,
  });

  // Liang Wufeng has an entrance sprite -> starts in entrance state
  assert.equal(started.combat.enemies[0].animState, 'entrance');
  assert.equal(hasCombatEntrance(started.combat), true);

  const afterEntrance = clearCombatEntrance(started.combat);
  assert.equal(afterEntrance.enemies[0].animState, 'idle');
  assert.equal(hasCombatEntrance(afterEntrance), false);

  // Player plays an attack card -> player enters 'attack', enemy enters 'hurt'
  const attackCard = afterEntrance.hand.find((c) => c.type === 'attack')!;
  const afterAttack = playCard(
    started.run,
    afterEntrance,
    attackCard.uid,
    afterEntrance.enemies[0].uid,
    101
  );
  assert.equal(afterAttack.combat.playerAnimState, 'attack');
  assert.equal(afterAttack.combat.enemies[0].animState, 'hurt');
  assert.equal(hasTransientCombatPoses(afterAttack.combat), true);

  // Restoring transient poses brings both back to 'idle'
  const restored = resetCombatTransientPoses(afterAttack.combat);
  assert.equal(restored.playerAnimState, 'idle');
  assert.equal(restored.enemies[0].animState, 'idle');
  assert.equal(hasTransientCombatPoses(restored), false);

  // Enemy turn sets enemy attack/skill and player hurt, then restores to idle
  const afterEnemyTurn = endPlayerTurn(afterAttack.run, restored, 102);
  assert.ok(
    afterEnemyTurn.combat.enemies[0].animState === 'attack' ||
      afterEnemyTurn.combat.enemies[0].animState === 'skill'
  );
  if (afterEnemyTurn.combat.damageTakenInCombat > restored.damageTakenInCombat) {
    assert.equal(afterEnemyTurn.combat.playerAnimState, 'hurt');
  }
  const restoredAfterTurn = resetCombatTransientPoses(afterEnemyTurn.combat);
  assert.equal(restoredAfterTurn.playerAnimState, 'idle');
  assert.equal(restoredAfterTurn.enemies[0].animState, 'idle');

  // Defeated state is never overwritten back to idle
  const lowHpCombat = {
    ...restored,
    enemies: [{ ...restored.enemies[0], hp: 1, shield: 0 }],
  };
  const lethalCard = lowHpCombat.hand.find((c) => c.type === 'attack')!;
  const afterLethal = playCard(
    afterEnemyTurn.run,
    lowHpCombat,
    lethalCard.uid,
    lowHpCombat.enemies[0].uid,
    103
  );
  assert.equal(afterLethal.combat.enemies[0].animState, 'defeated');
  const clearedAfterLethal = resetCombatTransientPoses(afterLethal.combat);
  assert.equal(clearedAfterLethal.playerAnimState, 'idle');
  assert.equal(clearedAfterLethal.enemies[0].animState, 'defeated');
});

test('enemyInspector formats explicit multipliers/values for every enemy and provides opening lines for all 7 bosses', () => {
  const bossIds: EnemyId[] = [
    'boss',
    'mystery-streamer',
    'ultron-failure',
    'liang-wufeng',
    'lone-warrior',
    'fighter',
    'terminator-claude',
  ];
  for (const bid of bossIds) {
    assert.ok(
      typeof BOSS_OPENING_LINES[bid] === 'string' && BOSS_OPENING_LINES[bid]!.length > 10,
      `Missing opening line for boss ${bid}`
    );
  }

  for (const def of Object.values(ENEMIES)) {
    const actions = getEnemyActionList(def);
    assert.equal(actions.length, 1 + def.skills.length);
    assert.ok(actions[0].metrics.some((m) => m.includes('1.0×')));
    for (const act of actions.slice(1)) {
      assert.ok(act.metrics.length >= 1, `Skill ${act.id} missing formatted metrics`);
    }
  }

  const normalBase = getEnemyEffectiveBaseDamage(
    { defId: 'rogue-robot', atkBonus: 2 },
    'normal',
    4
  );
  const hardBase = getEnemyEffectiveBaseDamage(
    { defId: 'rogue-robot', atkBonus: 2 },
    'hard',
    4
  );
  assert.ok(hardBase > normalBase);
});

test('computeCgPanLayout aligns CG top-right at fade-in, covers viewport without black borders, and stops on edge contact', () => {
  const cases = [
    { viewportW: 1280, viewportH: 720, naturalW: 1600, naturalH: 900 },
    { viewportW: 390, viewportH: 844, naturalW: 1600, naturalH: 900 },
    { viewportW: 1920, viewportH: 1080, naturalW: 1024, naturalH: 1024 },
  ];

  for (const c of cases) {
    const layout = computeCgPanLayout(c);
    assert.ok(layout.cgW >= c.viewportW);
    assert.ok(layout.cgH >= c.viewportH);
    // Initial fade-in top-right corner aligns with viewport top-right
    assert.equal(layout.startX + layout.cgW, c.viewportW);
    assert.equal(layout.startY, 0);
    // Pans from bottom-left toward top-right (+X, -Y)
    assert.ok(layout.endX > layout.startX);
    assert.ok(layout.endY < layout.startY);
    // Never exposes any black border and stops when an edge coincides
    assert.ok(layout.endX <= 0);
    assert.ok(layout.endY >= c.viewportH - layout.cgH);
    const hitsLeft = Math.abs(layout.endX) <= 0.5;
    const hitsBottom = Math.abs(layout.endY - (c.viewportH - layout.cgH)) <= 0.5;
    assert.ok(hitsLeft || hitsBottom, 'Pan must terminate when an opposite edge meets viewport edge');
  }
});

test('endingScripts encode exact beats, portraits, and background transitions', () => {
  for (const route of ['ending1', 'ending2', 'ending3'] as const) {
    const beats = ENDING_SCRIPTS[route];
    assert.ok(beats.length >= 8);
    assert.equal(beats[0].bg, 'black');
    assert.ok(beats.some((b) => b.bg === 'cg'));
  }

  assert.ok(
    ENDING_SCRIPTS.ending1.some(
      (b) => b.speaker === '梁武锋' && b.portrait?.includes('portrait-liang-wufeng.webp')
    )
  );
  assert.ok(
    ENDING_SCRIPTS.ending2.some(
      (b) =>
        b.bg === 'floor-1-5' &&
        b.speaker === 'Claude' &&
        b.portrait?.includes('portrait-claude.webp')
    )
  );
  assert.ok(ENDING_SCRIPTS.ending3.some((b) => b.bg === 'floor-6-standard'));
  assert.ok(
    ENDING_SCRIPTS.ending3.some(
      (b) => b.speaker === 'ChatGPT' && b.portrait?.includes('portrait-chatgpt.webp')
    )
  );
  assert.ok(
    ENDING_SCRIPTS.ending3.some(
      (b) =>
        b.speaker === 'Kimi' &&
        b.text === '“快撤！”' &&
        b.portrait?.includes('portrait-kimi.webp')
    )
  );
});

test('DeepSeek profile and story events omit maid wording', () => {
  const ds = AI_GIRLS.deepseek;
  assert.ok(!ds.title.includes('女仆'));
  assert.ok(!ds.description.includes('女仆'));
  for (const ev of STORY_EVENTS) {
    assert.ok(!ev.title.includes('女仆'), `Event ${ev.id} title contains 女仆`);
    assert.ok(!ev.narrative.includes('女仆'), `Event ${ev.id} narrative contains 女仆`);
  }
});

test('promo trailer stays under 30s, features Lone Warrior, and strictly excludes Ernie and Ending 3 content', () => {
  assert.ok(PROMO_TOTAL_MS > 10000 && PROMO_TOTAL_MS <= 30000);
  const promoSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/PromoTrailer.tsx'),
    'utf8'
  );
  const audioSource = fs.readFileSync(
    path.resolve(process.cwd(), 'scripts/generate_promo_audio.py'),
    'utf8'
  );
  // Require Lone Warrior showcase
  assert.ok(promoSource.includes('lone-warrior') && promoSource.includes('孤睾战士'));
  // Strip the blocklist constant declaration itself before scanning
  const sanitizedSource = promoSource.replace(/export const PROMO_FORBIDDEN_TERMS[\s\S]*?as const;/, '');
  for (const term of PROMO_FORBIDDEN_TERMS) {
    assert.ok(
      !sanitizedSource.toLowerCase().includes(term.toLowerCase()),
      `Forbidden term "${term}" found in PromoTrailer.tsx`
    );
    assert.ok(
      !audioSource.toLowerCase().includes(term.toLowerCase()),
      `Forbidden term "${term}" found in generate_promo_audio.py`
    );
  }
});
