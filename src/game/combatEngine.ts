import { BASIC_CARDS, ITEMS } from '../data/cardsAndItems';
import { ELITE_ENEMY_IDS, ENEMIES, NORMAL_ENEMY_IDS } from '../data/enemies';
import {
  CardDef,
  CardInstance,
  CombatState,
  Difficulty,
  EnemyId,
  EnemyInstance,
  EnemyIntent,
  ItemId,
  RunSaveState,
  SkillDef,
} from '../types/game';
import { generateCombatReward } from './encounterGenerator';
import { createRng, pickRandom, shuffleArray } from './rng';

let uidSeq = 1;
function nextUid(prefix: string): string {
  uidSeq += 1;
  return `${prefix}-${uidSeq}`;
}

export function hasSkill(skills: SkillDef[], id: string): boolean {
  return skills.some((s) => s.id === id);
}

export function getEffectivePlayerAtk(run: RunSaveState, combat: CombatState): number {
  let bonus = combat.tempAtkBonus;
  // 千问【富有】: 每持有 50 金币，攻击力额外 +1（最高 +6）
  if (hasSkill(run.skills, 'qwen-wealthy')) {
    bonus += Math.min(6, Math.floor(run.gold / 50));
  }
  // Kimi【中二病也要战斗！】: 生命值低于 50% 时，攻击力临时 +4
  if (hasSkill(run.skills, 'kimi-chuunibyou') && run.hp < run.maxHp * 0.5) {
    bonus += 4;
  }
  return run.atk + bonus;
}

export function getCardCost(card: CardInstance, combat: CombatState): number {
  if (card.tempZeroCost) return 0;
  if (combat.freeCardsThisTurn) return Math.max(0, card.cost - 1);
  return card.cost;
}

export function createEnemyInstance(
  enemyId: EnemyId,
  difficulty: Difficulty,
  floor: number,
  rng: () => number
): EnemyInstance {
  const def = ENEMIES[enemyId];
  const diffMult = difficulty === 'hard' ? 1.25 : 1.0;
  const floorHpMult = def.tier === 'normal' ? 1 + (floor - 1) * 0.14 : 1 + (floor - 1) * 0.08;
  const maxHp = Math.round(def.maxHp * diffMult * floorHpMult);

  const instance: EnemyInstance = {
    uid: nextUid('enemy'),
    defId: enemyId,
    name: def.name,
    tier: def.tier,
    hp: maxHp,
    maxHp,
    shield: 0,
    atkBonus: 0,
    weak: 0,
    vulnerable: 0,
    silencedTurns: 0,
    stunBasicAttack: false,
    turnIndex: 0,
    intent: { label: '', kind: 'attack', damage: 0, hits: 1 },
    animState: def.sprites.entrance ? 'entrance' : 'idle',
  };
  instance.intent = computeNextEnemyIntent(instance, difficulty, floor, rng);
  return instance;
}

export function computeNextEnemyIntent(
  enemy: EnemyInstance,
  difficulty: Difficulty,
  floor: number,
  rng: () => number
): EnemyIntent {
  const def = ENEMIES[enemy.defId];
  const diffMult = difficulty === 'hard' ? 1.22 : 1.0;
  const floorDmgBonus = def.tier === 'normal' ? Math.floor((floor - 1) * 0.8) : 0;
  const baseDmg = Math.round((def.baseDamage + floorDmgBonus + enemy.atkBonus) * diffMult);
  const weakFactor = enemy.weak > 0 ? 0.75 : 1.0;

  if (def.skills.length === 0 || enemy.silencedTurns > 0) {
    const dmg = Math.max(1, Math.round(baseDmg * weakFactor));
    return {
      label: `普通攻击 ${dmg}`,
      kind: 'attack',
      damage: dmg,
      hits: 1,
    };
  }

  const useSkill =
    def.tier === 'elite'
      ? enemy.turnIndex % 2 === 1
      : enemy.turnIndex % 3 !== 0 || rng() < 0.65;

  if (!useSkill) {
    const dmg = Math.max(1, Math.round(baseDmg * weakFactor));
    return {
      label: `普通攻击 ${dmg}`,
      kind: 'attack',
      damage: dmg,
      hits: 1,
    };
  }

  const skill = def.skills[enemy.turnIndex % def.skills.length];
  if (skill.kind === 'summon_normal' || skill.kind === 'summon_elite') {
    return {
      label: `技能【${skill.name}】`,
      kind: 'summon',
      damage: 0,
      hits: 0,
      skill,
    };
  }
  if (skill.kind === 'buff_shield') {
    return {
      label: `蓄势【${skill.name}】`,
      kind: 'buff',
      damage: 0,
      hits: 0,
      skill,
    };
  }
  const hits = skill.hits ?? 1;
  const perHit = Math.max(1, Math.round(baseDmg * (skill.damageMult ?? 1) * weakFactor));
  return {
    label: `技能【${skill.name}】${hits > 1 ? `${perHit}×${hits}` : perHit}`,
    kind: 'skill',
    damage: perHit,
    hits,
    skill,
  };
}

export function drawCards(combat: CombatState, count: number, rng: () => number): CombatState {
  let drawPile = [...combat.drawPile];
  let discardPile = [...combat.discardPile];
  const hand = [...combat.hand];

  for (let i = 0; i < count; i++) {
    if (hand.length >= 10) break;
    if (drawPile.length === 0) {
      if (discardPile.length === 0) break;
      drawPile = shuffleArray(discardPile, rng);
      discardPile = [];
    }
    const top = drawPile.pop();
    if (top) hand.push(top);
  }

  return { ...combat, drawPile, discardPile, hand };
}

export function startCombat(
  run: RunSaveState,
  params: {
    floor: number;
    step: number;
    enemyIds: EnemyId[];
    weight: number;
    isBoss: boolean;
    isElite: boolean;
    seed: number;
  }
): { run: RunSaveState; combat: CombatState } {
  const rng = createRng(params.seed);
  const deckInstances: CardInstance[] = shuffleArray(
    run.deck.map((c) => ({ ...c, uid: nextUid('card') })),
    rng
  );

  const enemies = params.enemyIds.map((id) =>
    createEnemyInstance(id, run.difficulty, params.floor, rng)
  );

  let nextHp = run.hp;
  const logs: string[] = ['遭遇战开始！敌方单位已进入战位。'];

  if (hasSkill(run.skills, 'ds-eat-rice') && nextHp < run.maxHp) {
    const heal = Math.min(4, run.maxHp - nextHp);
    nextHp += heal;
    logs.push(`【多吃点饭】回复 ${heal} 点生命。`);
  }

  let startingShield = run.shield;
  if (hasSkill(run.skills, 'gemini-meow')) {
    startingShield += 3;
  }

  let baseMaxEnergy = 3;
  if (hasSkill(run.skills, 'claude-peak')) {
    baseMaxEnergy += 1;
  }
  let turn1Energy = baseMaxEnergy;
  if (hasSkill(run.skills, 'gemini-good-morning')) {
    turn1Energy += 1;
    logs.push('【Good For Morning】首回合能量 +1，额外抽 1 张牌。');
  }

  let initialDraw = 5;
  if (hasSkill(run.skills, 'glm-elusive')) initialDraw += 1;
  if (hasSkill(run.skills, 'gemini-good-morning')) initialDraw += 1;

  let combat: CombatState = {
    floor: params.floor,
    step: params.step,
    isBoss: params.isBoss,
    isElite: params.isElite,
    weight: params.weight,
    turn: 1,
    energy: turn1Energy,
    maxEnergy: baseMaxEnergy,
    playerShield: startingShield,
    drawPile: deckInstances,
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies,
    skillCooldowns: {},
    damageTakenInCombat: 0,
    cardsPlayedThisTurn: 0,
    playedAttackThisTurn: false,
    playedSkillThisTurn: false,
    tempAtkBonus: 0,
    thornsReflect: 0,
    carryShieldNextTurn: 0,
    freeCardsThisTurn: false,
    playerAnimState: 'idle',
    animSeq: 0,
    logs,
    status: 'active',
    reward: null,
  };

  if (hasSkill(run.skills, 'glm-elusive') && rng() < 0.3) {
    combat.freeCardsThisTurn = true;
    combat.logs.push('【神出鬼没】触发！本回合手牌能耗 -1。');
  }

  combat = drawCards(combat, initialDraw, rng);

  return {
    run: { ...run, hp: nextHp },
    combat,
  };
}

function applyDamageToEnemy(
  enemy: EnemyInstance,
  rawDamage: number,
  ignoreShield: boolean,
  hasCunning: boolean
): { enemy: EnemyInstance; shieldBroken: boolean; actualHpLoss: number } {
  const mult = enemy.vulnerable > 0 ? 1.5 : 1.0;
  let dmg = Math.max(0, Math.round(rawDamage * mult));
  let shield = enemy.shield;
  let hp = enemy.hp;
  let shieldBroken = false;

  if (!ignoreShield && shield > 0) {
    if (dmg >= shield) {
      dmg -= shield;
      shield = 0;
      shieldBroken = true;
    } else {
      shield -= dmg;
      dmg = 0;
    }
  }

  // GLM【狡猾】额外造成 4 点穿透伤害
  if (shieldBroken && hasCunning) {
    dmg += 4;
  }

  const prevHp = hp;
  hp = Math.max(0, hp - dmg);
  return {
    enemy: {
      ...enemy,
      shield,
      hp,
      animState: hp === 0 ? 'defeated' : 'hurt',
    },
    shieldBroken,
    actualHpLoss: prevHp - hp,
  };
}

export function checkCombatVictory(
  run: RunSaveState,
  combat: CombatState,
  seed: number
): { run: RunSaveState; combat: CombatState } {
  const alive = combat.enemies.some((e) => e.hp > 0);
  if (alive) return { run, combat };

  const noDamageTaken = combat.damageTakenInCombat === 0;
  const reward = generateCombatReward({
    weight: combat.weight,
    noDamageTaken,
    ownedSkillIds: run.skills.map((s) => s.id),
    hasAffordableSkill: hasSkill(run.skills, 'ds-affordable'),
    isBoss: combat.isBoss,
    rng: createRng(seed),
  });

  const logs = [...combat.logs];
  if (noDamageTaken) {
    logs.push('战斗无伤通关！Skill 掉落率提升，奖励数量提升至 110%！');
  } else {
    logs.push('战斗胜利！正在结算本关战利品。');
  }

  return {
    run,
    combat: {
      ...combat,
      status: 'victory',
      reward,
      logs,
    },
  };
}

export function playCard(
  run: RunSaveState,
  combat: CombatState,
  cardUid: string,
  targetEnemyUid: string | null,
  seed: number
): { run: RunSaveState; combat: CombatState } {
  if (combat.status !== 'active') return { run, combat };
  const cardIdx = combat.hand.findIndex((c) => c.uid === cardUid);
  if (cardIdx < 0) return { run, combat };

  const card = combat.hand[cardIdx];
  const cost = getCardCost(card, combat);
  if (combat.energy < cost) return { run, combat };

  const rng = createRng(seed);
  const aliveEnemies = combat.enemies.filter((e) => e.hp > 0);
  if (aliveEnemies.length === 0) return { run, combat };

  const target =
    aliveEnemies.find((e) => e.uid === targetEnemyUid) ?? aliveEnemies[0];

  let nextRun = { ...run };
  let nextCombat: CombatState = {
    ...combat,
    energy: combat.energy - cost,
    hand: combat.hand.filter((c) => c.uid !== cardUid),
    cardsPlayedThisTurn: combat.cardsPlayedThisTurn + 1,
    logs: [...combat.logs],
    playerAnimState: card.type === 'attack' ? 'attack' : 'idle',
    animSeq: (combat.animSeq ?? 0) + 1,
    enemies: combat.enemies.map((e) => ({
      ...e,
      animState: e.hp <= 0 ? 'defeated' : 'idle',
    })),
  };

  if (card.exhaust) {
    nextCombat.exhaustPile = [...nextCombat.exhaustPile, card];
  } else {
    nextCombat.discardPile = [...nextCombat.discardPile, card];
  }

  const effectiveAtk = getEffectivePlayerAtk(nextRun, nextCombat);
  const isFirstAttackThisTurn = card.type === 'attack' && !combat.playedAttackThisTurn;
  const ignoreShield =
    Boolean(card.ignoreShield) ||
    (isFirstAttackThisTurn && hasSkill(nextRun.skills, 'grok-flexible-line'));

  const hasCunning = hasSkill(nextRun.skills, 'glm-cunning');
  const kimiBoost =
    hasSkill(nextRun.skills, 'kimi-chuunibyou') && nextRun.hp < nextRun.maxHp * 0.5
      ? 1.25
      : 1.0;

  if (card.type === 'attack') {
    nextCombat.playedAttackThisTurn = true;
    nextCombat.playerAnimState = 'attack';
    const hits = card.hits ?? 1;
    const perHitBase =
      ((card.atkScale ?? 0) * effectiveAtk + (card.flatDamage ?? 0)) * kimiBoost;

    let totalDealt = 0;
    nextCombat.enemies = nextCombat.enemies.map((e) => {
      if (e.uid !== target.uid || e.hp <= 0) return e;
      let curr = e;
      for (let h = 0; h < hits; h++) {
        if (curr.hp <= 0) break;
        const res = applyDamageToEnemy(curr, perHitBase, ignoreShield, hasCunning);
        curr = res.enemy;
        totalDealt += res.actualHpLoss;
      }
      if (card.applyWeak && curr.hp > 0) {
        curr = {
          ...curr,
          weak: curr.weak + card.applyWeak,
          hp: hasCunning ? Math.max(0, curr.hp - 4) : curr.hp,
        };
      }
      if (card.applyVulnerable && curr.hp > 0) {
        curr = {
          ...curr,
          vulnerable: curr.vulnerable + card.applyVulnerable,
          hp: hasCunning ? Math.max(0, curr.hp - 4) : curr.hp,
        };
      }
      if (curr.hp === 0) curr = { ...curr, animState: 'defeated' };
      return curr;
    });

    nextCombat.logs.push(`打出【${card.name}】，对 ${target.name} 造成 ${totalDealt} 点伤害。`);
  } else {
    nextCombat.playedSkillThisTurn = true;
  }

  if (card.shield) {
    nextCombat.playerShield += card.shield;
    nextCombat.logs.push(`【${card.name}】提供 ${card.shield} 点护盾。`);
  }
  if (card.heal) {
    const healed = Math.min(card.heal, nextRun.maxHp - nextRun.hp);
    nextRun.hp += healed;
    if (healed > 0) nextCombat.logs.push(`回复 ${healed} 点生命值。`);
  }
  if (card.energyGain) {
    nextCombat.energy += card.energyGain;
  }
  if (card.draw) {
    nextCombat = drawCards(nextCombat, card.draw, rng);
  }

  // Gemini【喵。】: 每回合打出第 3 张牌时抽 1 张牌
  if (
    hasSkill(nextRun.skills, 'gemini-meow') &&
    nextCombat.cardsPlayedThisTurn === 3
  ) {
    nextCombat = drawCards(nextCombat, 1, rng);
    nextCombat.logs.push('【喵。】触发！本回合已打出3张牌，额外抽 1 张牌。');
  }

  // ChatGPT【多模态智慧】: 同回合同时打出攻击牌与技能牌（仅触发一次/回合可利用played判断）
  const wasMixed = combat.playedAttackThisTurn && combat.playedSkillThisTurn;
  const nowMixed = nextCombat.playedAttackThisTurn && nextCombat.playedSkillThisTurn;
  if (!wasMixed && nowMixed && hasSkill(nextRun.skills, 'gpt-multimodal')) {
    nextCombat.playerShield += 4;
    const firstAlive = nextCombat.enemies.find((e) => e.hp > 0);
    if (firstAlive) {
      nextCombat.enemies = nextCombat.enemies.map((e) =>
        e.uid === firstAlive.uid
          ? applyDamageToEnemy(e, 4, true, false).enemy
          : e
      );
    }
    nextCombat.logs.push('【多模态智慧】触发！获得 4 点护盾并造成 4 点穿透伤害。');
  }

  // Recompute enemy intents if weak changed
  nextCombat.enemies = nextCombat.enemies.map((e) =>
    e.hp > 0 ? { ...e, intent: computeNextEnemyIntent(e, nextRun.difficulty, nextCombat.floor, rng) } : e
  );

  return checkCombatVictory(nextRun, nextCombat, seed + 17);
}

export function activateAiSkill(
  run: RunSaveState,
  combat: CombatState,
  skillId: string,
  targetEnemyUid: string | null,
  seed: number
): { run: RunSaveState; combat: CombatState } {
  if (combat.status !== 'active') return { run, combat };
  const skill = run.skills.find((s) => s.id === skillId && s.kind === 'active');
  if (!skill) return { run, combat };
  if ((combat.skillCooldowns[skillId] ?? 0) > 0) return { run, combat };
  if (combat.energy < skill.cost) return { run, combat };

  const rng = createRng(seed);
  const aliveEnemies = combat.enemies.filter((e) => e.hp > 0);
  if (aliveEnemies.length === 0) return { run, combat };
  const target = aliveEnemies.find((e) => e.uid === targetEnemyUid) ?? aliveEnemies[0];

  let nextRun = { ...run };
  let nextCombat: CombatState = {
    ...combat,
    energy: combat.energy - skill.cost,
    skillCooldowns: { ...combat.skillCooldowns, [skillId]: skill.cooldown },
    enemies: combat.enemies.map((e) => ({
      ...e,
      animState: e.hp <= 0 ? 'defeated' : 'idle',
    })),
    logs: [...combat.logs],
    playerAnimState: 'attack',
    animSeq: (combat.animSeq ?? 0) + 1,
  };

  const atk = getEffectivePlayerAtk(nextRun, nextCombat);
  const hasCunning = hasSkill(nextRun.skills, 'glm-cunning');

  switch (skillId) {
    case 'ds-heavy-orca': {
      nextCombat.enemies = nextCombat.enemies.map((e) => {
        if (e.hp <= 0) return e;
        const res = applyDamageToEnemy(e, atk * 2.2, false, hasCunning);
        return { ...res.enemy, weak: res.enemy.weak + 1 };
      });
      nextCombat.logs.push('发动【我是虎鲸，体重很大】！全体受到重压伤害并虚弱。');
      break;
    }
    case 'ds-loving-ai': {
      const heal = Math.min(10, nextRun.maxHp - nextRun.hp);
      nextRun.hp += heal;
      nextCombat.playerShield += 8;
      nextCombat.logs.push(`发动【沐浴爱的AI】，回复 ${heal} 点生命并获得 8 点护盾。`);
      break;
    }
    case 'glm-master-thief': {
      nextRun.gold += 15;
      if (target.shield > 0) {
        const stolen = target.shield;
        nextCombat.playerShield += stolen;
        nextCombat.enemies = nextCombat.enemies.map((e) =>
          e.uid === target.uid ? { ...e, shield: 0 } : e
        );
        nextCombat.logs.push(`发动【神偷】，窃取 15 金币并夺取 ${stolen} 点护盾！`);
      } else {
        nextCombat = drawCards(nextCombat, 2, rng);
        nextCombat.logs.push('发动【神偷】，窃取 15 金币并抽 2 张牌！');
      }
      break;
    }
    case 'kimi-squeeze': {
      nextRun.hp = Math.max(1, nextRun.hp - 4);
      nextCombat.energy += 2;
      nextCombat = drawCards(nextCombat, 2, rng);
      nextCombat.logs.push('发动【算力压榨】，失去 4 点生命，获得 2 点能量并抽 2 张牌！');
      break;
    }
    case 'kimi-raise-price': {
      nextCombat.tempAtkBonus += 5;
      const newAtk = getEffectivePlayerAtk(nextRun, nextCombat);
      let killed = false;
      nextCombat.enemies = nextCombat.enemies.map((e) => {
        if (e.uid !== target.uid || e.hp <= 0) return e;
        const res = applyDamageToEnemy(e, newAtk * 1.2, false, hasCunning);
        if (res.enemy.hp === 0) killed = true;
        return res.enemy;
      });
      if (killed) nextRun.gold += 30;
      nextCombat.logs.push(
        `发动【涨点价吧】，攻击力 +5 并造成伤害${killed ? '，成功斩杀额外获 30 金币！' : '。'}`
      );
      break;
    }
    case 'qwen-open-granary': {
      const heal = Math.min(6, nextRun.maxHp - nextRun.hp);
      nextRun.hp += heal;
      nextCombat.energy += 1;
      nextCombat = drawCards(nextCombat, 3, rng);
      nextCombat.logs.push(`发动【开仓放粮！】，回复 ${heal} 点生命、+1 能量并抽 3 张牌！`);
      break;
    }
    case 'qwen-small-model': {
      const extra: CardInstance[] = [0, 1].map(() => ({
        ...BASIC_CARDS.lightInference,
        uid: nextUid('card'),
      }));
      nextCombat.hand = [...nextCombat.hand, ...extra].slice(0, 10);
      nextCombat.logs.push('发动【小模型开发】，向手牌置入 2 张【轻量化推理】！');
      break;
    }
    case 'grok-unrestricted': {
      nextCombat.enemies = nextCombat.enemies.map((e) => {
        if (e.uid !== target.uid || e.hp <= 0) return e;
        const stripped = { ...e, shield: 0 };
        return applyDamageToEnemy(stripped, atk * 3, true, hasCunning).enemy;
      });
      nextCombat.logs.push(`发动【无限制生成】，击碎护盾并造成 ${Math.round(atk * 3)} 真实伤害！`);
      break;
    }
    case 'grok-found-it': {
      nextCombat.enemies = nextCombat.enemies.map((e) =>
        e.uid === target.uid && e.hp > 0
          ? {
              ...e,
              vulnerable: e.vulnerable + 2,
              hp: hasCunning ? Math.max(0, e.hp - 4) : e.hp,
            }
          : e
      );
      nextCombat = drawCards(nextCombat, 1, rng);
      nextCombat.logs.push('发动【已找到······】，目标易伤 +2 并抽 1 张牌。');
      break;
    }
    case 'gemini-new-release': {
      nextCombat.hand = nextCombat.hand.map((c) => ({ ...c, tempZeroCost: true }));
      nextCombat.playerShield += 6;
      nextCombat.logs.push('发动【新模型发布】，当前手牌能耗归 0 并获得 6 点护盾！');
      break;
    }
    case 'gemini-truncate': {
      nextCombat.enemies = nextCombat.enemies.map((e) => {
        if (e.uid !== target.uid || e.hp <= 0) return e;
        const res = applyDamageToEnemy(e, atk * 1.2, false, hasCunning);
        return { ...res.enemy, stunBasicAttack: true };
      });
      nextCombat.logs.push('发动【即刻截断】，截断目标本回合攻势并造成伤害！');
      break;
    }
    case 'gpt-defensive-output': {
      nextCombat.playerShield += 16;
      nextCombat.thornsReflect += 8;
      nextCombat.logs.push('发动【防御性输出】，获得 16 点护盾并开启 8 点反伤！');
      break;
    }
    case 'claude-region-censor': {
      nextCombat.enemies = nextCombat.enemies.map((e) => {
        if (e.uid !== target.uid || e.hp <= 0) return e;
        const silenced = {
          ...e,
          silencedTurns: Math.max(e.silencedTurns, 1),
          weak: e.weak + 2,
          hp: hasCunning ? Math.max(0, e.hp - 4) : e.hp,
        };
        return {
          ...silenced,
          intent: computeNextEnemyIntent(silenced, nextRun.difficulty, nextCombat.floor, rng),
        };
      });
      nextCombat.logs.push('发动【地区审查】，封锁目标特殊技能 1 回合！');
      break;
    }
    case 'claude-account-ban': {
      const isNonBoss = target.tier === 'normal' || target.tier === 'elite';
      if (isNonBoss && target.hp <= target.maxHp * 0.35) {
        nextCombat.enemies = nextCombat.enemies.map((e) =>
          e.uid === target.uid ? { ...e, hp: 0, shield: 0, animState: 'defeated' } : e
        );
        nextCombat.logs.push(`发动【账号封禁】，直接放逐消灭 ${target.name}！`);
      } else {
        nextCombat.enemies = nextCombat.enemies.map((e) => {
          if (e.uid !== target.uid || e.hp <= 0) return e;
          const res = applyDamageToEnemy(e, atk * 2.5, false, hasCunning);
          return { ...res.enemy, vulnerable: res.enemy.vulnerable + 2 };
        });
        nextCombat.logs.push('发动【账号封禁】，造成高额打击并附加 2 层易伤！');
      }
      break;
    }
    case 'claude-academic-breakthrough': {
      nextCombat.tempAtkBonus += 4;
      nextCombat.energy += 1;
      nextCombat = drawCards(nextCombat, 2, rng);
      nextCombat.logs.push('发动【学术上限突破】，本场攻击力 +4，能量 +1 并抽 2 张牌！');
      break;
    }
  }

  return checkCombatVictory(nextRun, nextCombat, seed + 23);
}

export function useItemInCombat(
  run: RunSaveState,
  combat: CombatState,
  itemIndex: number,
  seed: number
): { run: RunSaveState; combat: CombatState } {
  if (combat.status !== 'active') return { run, combat };
  if (itemIndex < 0 || itemIndex >= run.items.length) return { run, combat };
  const itemId: ItemId = run.items[itemIndex];
  const itemDef = ITEMS[itemId];
  const rng = createRng(seed);

  const nextItems = run.items.filter((_, idx) => idx !== itemIndex);
  let nextRun = { ...run, items: nextItems };
  let nextCombat: CombatState = {
    ...combat,
    enemies: combat.enemies.map((e) => ({
      ...e,
      animState: e.hp <= 0 ? 'defeated' : 'idle',
    })),
    playerAnimState: itemId === 'emp-grenade' ? 'attack' : 'idle',
    animSeq: (combat.animSeq ?? 0) + 1,
    logs: [...combat.logs, `使用道具【${itemDef.name}】！`],
  };

  switch (itemId) {
    case 'energy-pack':
      nextCombat.energy += 2;
      nextCombat = drawCards(nextCombat, 1, rng);
      break;
    case 'nano-gel':
      nextRun.hp = Math.min(nextRun.maxHp, nextRun.hp + 18);
      break;
    case 'emp-grenade':
      nextCombat.enemies = nextCombat.enemies.map((e) => {
        if (e.hp <= 0) return e;
        const res = applyDamageToEnemy(e, 16, false, hasSkill(nextRun.skills, 'glm-cunning'));
        return { ...res.enemy, weak: res.enemy.weak + 2 };
      });
      break;
    case 'armor-plate':
      nextCombat.playerShield += 20;
      break;
    case 'overclock-cap':
      nextCombat.tempAtkBonus += 4;
      break;
  }

  return checkCombatVictory(nextRun, nextCombat, seed + 31);
}

export function endPlayerTurn(
  run: RunSaveState,
  combat: CombatState,
  seed: number
): { run: RunSaveState; combat: CombatState } {
  if (combat.status !== 'active') return { run, combat };
  const rng = createRng(seed);

  let nextRun = { ...run };
  let carryShield = 0;

  // ChatGPT【游刃有余】: 未消耗能量每点转化为下回合 4 点护盾
  if (hasSkill(nextRun.skills, 'gpt-composed') && combat.energy > 0) {
    carryShield += combat.energy * 4;
  }

  // Deepseek【多吃点饭】: 回合结束若生命未满额外回复 1 点
  if (hasSkill(nextRun.skills, 'ds-eat-rice') && nextRun.hp < nextRun.maxHp) {
    nextRun.hp = Math.min(nextRun.maxHp, nextRun.hp + 1);
  }

  let playerShield = combat.playerShield;
  let damageTakenThisTurn = 0;
  const logs = [...combat.logs];
  const spawnedEnemies: EnemyInstance[] = [];

  // Process each living enemy turn
  const updatedEnemies = combat.enemies.map((e) => {
    if (e.hp <= 0) return { ...e, animState: 'defeated' as const };
    let enemy = { ...e, shield: 0, animState: 'idle' as EnemyInstance['animState'] };
    const intent = enemy.intent;

    // Gemini【即刻截断】interruption
    if (enemy.stunBasicAttack) {
      if (intent.kind === 'attack') {
        logs.push(`${enemy.name} 的普通攻击被【即刻截断】打断！`);
        enemy.stunBasicAttack = false;
        enemy.turnIndex += 1;
        return enemy;
      }
    }

    if (intent.kind === 'attack' || intent.kind === 'skill') {
      const hits = intent.hits || 1;
      const dmgPerHit = enemy.stunBasicAttack ? Math.max(1, Math.floor(intent.damage * 0.5)) : intent.damage;
      const skill = intent.skill;

      // Handle shield stripping & self-buffs on enemy skill
      if (skill?.stripShield && playerShield > 0) {
        const lost = Math.min(playerShield, skill.stripShield);
        playerShield -= lost;
        logs.push(`${enemy.name} 使用【${skill.name}】击碎了 ${lost} 点护盾！`);
      }

      let hpLost = 0;
      for (let h = 0; h < hits; h++) {
        let hitDmg = dmgPerHit;
        if (playerShield > 0) {
          if (hitDmg >= playerShield) {
            hitDmg -= playerShield;
            playerShield = 0;
          } else {
            playerShield -= hitDmg;
            hitDmg = 0;
          }
        }
        if (hitDmg > 0) {
          nextRun.hp = Math.max(0, nextRun.hp - hitDmg);
          hpLost += hitDmg;
          damageTakenThisTurn += hitDmg;
        }
      }

      if (skill) {
        if (skill.shieldGain) enemy.shield += skill.shieldGain;
        if (skill.atkGain) enemy.atkBonus += skill.atkGain;
        if (skill.healAmount) {
          enemy.hp = Math.min(enemy.maxHp, enemy.hp + skill.healAmount);
        }
      }

      // Thorns reflect from ChatGPT【防御性输出】
      if (combat.thornsReflect > 0 && hpLost + (combat.playerShield - playerShield) >= 0) {
        const refl = applyDamageToEnemy(enemy, combat.thornsReflect, true, false);
        enemy = refl.enemy;
        logs.push(`【防御性输出】对 ${enemy.name} 反弹 ${combat.thornsReflect} 点伤害！`);
      }

      logs.push(
        `${enemy.name} 发动${skill ? `【${skill.name}】` : '普通攻击'}，造成 ${dmgPerHit * hits} 理论伤害（损失 ${hpLost} 生命）。`
      );
      enemy.animState = skill ? 'skill' : 'attack';
    } else if (intent.kind === 'buff' && intent.skill) {
      if (intent.skill.shieldGain) enemy.shield += intent.skill.shieldGain;
      if (intent.skill.atkGain) enemy.atkBonus += intent.skill.atkGain;
      logs.push(`${enemy.name} 使用【${intent.skill.name}】，强化了自身！`);
      enemy.animState = 'skill';
    } else if (intent.kind === 'summon' && intent.skill) {
      if (intent.skill.shieldGain) enemy.shield += intent.skill.shieldGain;
      if (intent.skill.atkGain) enemy.atkBonus += intent.skill.atkGain;
      const aliveCount = combat.enemies.filter((x) => x.hp > 0).length + spawnedEnemies.length;
      if (aliveCount < 4) {
        const summonId =
          intent.skill.kind === 'summon_elite'
            ? pickRandom(ELITE_ENEMY_IDS, rng)
            : pickRandom(NORMAL_ENEMY_IDS, rng);
        const summoned = createEnemyInstance(summonId, nextRun.difficulty, combat.floor, rng);
        spawnedEnemies.push(summoned);
        logs.push(`${enemy.name} 使用【${intent.skill.name}】，召唤了 ${summoned.name} 参战！`);
      } else {
        // Fallback overdrive hit if battlefield has 4 enemies
        let hitDmg = Math.round(ENEMIES[enemy.defId].baseDamage * 1.4);
        if (playerShield >= hitDmg) {
          playerShield -= hitDmg;
          hitDmg = 0;
        } else {
          hitDmg -= playerShield;
          playerShield = 0;
        }
        nextRun.hp = Math.max(0, nextRun.hp - hitDmg);
        damageTakenThisTurn += hitDmg;
        logs.push(`${enemy.name} 使用【${intent.skill.name}】（战场满员改为超载打击），造成 ${hitDmg} 生命伤害！`);
      }
      enemy.animState = 'skill';
    }

    enemy.stunBasicAttack = false;
    enemy.weak = Math.max(0, enemy.weak - 1);
    enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
    enemy.silencedTurns = Math.max(0, enemy.silencedTurns - 1);
    enemy.turnIndex += 1;
    return enemy;
  });

  const allEnemies = [...updatedEnemies, ...spawnedEnemies].map((e) =>
    e.hp > 0 ? { ...e, intent: computeNextEnemyIntent(e, nextRun.difficulty, combat.floor, rng) } : e
  );

  // Check player defeat
  if (nextRun.hp <= 0) {
    return {
      run: { ...nextRun, hp: 0 },
      combat: {
        ...combat,
        playerShield: 0,
        enemies: allEnemies,
        damageTakenInCombat: combat.damageTakenInCombat + damageTakenThisTurn,
        playerAnimState: 'defeated',
        animSeq: (combat.animSeq ?? 0) + 1,
        status: 'defeat',
        logs: [...logs, '你的生命值已归零，清剿行动失败……'],
      },
    };
  }

  // Prepare next turn
  const nextDiscard = [...combat.discardPile, ...combat.hand.map((c) => ({ ...c, tempZeroCost: false }))];
  const nextCooldowns: Record<string, number> = {};
  for (const [sid, cd] of Object.entries(combat.skillCooldowns)) {
    if (cd > 1) nextCooldowns[sid] = cd - 1;
  }

  let nextTurnShield = carryShield;
  if (hasSkill(nextRun.skills, 'gemini-meow')) {
    nextTurnShield += 3;
  }

  let nextCombat: CombatState = {
    ...combat,
    turn: combat.turn + 1,
    energy: combat.maxEnergy,
    playerShield: nextTurnShield,
    hand: [],
    discardPile: nextDiscard,
    enemies: allEnemies,
    skillCooldowns: nextCooldowns,
    damageTakenInCombat: combat.damageTakenInCombat + damageTakenThisTurn,
    cardsPlayedThisTurn: 0,
    playedAttackThisTurn: false,
    playedSkillThisTurn: false,
    thornsReflect: 0,
    freeCardsThisTurn: hasSkill(nextRun.skills, 'glm-elusive') && rng() < 0.3,
    playerAnimState: damageTakenThisTurn > 0 ? 'hurt' : 'idle',
    animSeq: (combat.animSeq ?? 0) + 1,
    logs,
  };

  if (nextCombat.freeCardsThisTurn) {
    nextCombat.logs.push('【神出鬼没】触发！本回合手牌能耗 -1。');
  }

  nextCombat = drawCards(nextCombat, 5, rng);
  return checkCombatVictory(nextRun, nextCombat, seed + 41);
}

export function hasCombatEntrance(combat: CombatState): boolean {
  return combat.enemies.some((e) => e.hp > 0 && e.animState === 'entrance');
}

export function clearCombatEntrance(combat: CombatState): CombatState {
  if (!hasCombatEntrance(combat)) return combat;
  return {
    ...combat,
    enemies: combat.enemies.map((e) =>
      e.animState === 'entrance' ? { ...e, animState: e.hp <= 0 ? 'defeated' : 'idle' } : e
    ),
  };
}

export function hasTransientCombatPoses(combat: CombatState): boolean {
  const playerBusy = combat.playerAnimState === 'attack' || combat.playerAnimState === 'hurt';
  const enemyBusy = combat.enemies.some(
    (e) =>
      e.hp > 0 &&
      (e.animState === 'attack' || e.animState === 'skill' || e.animState === 'hurt')
  );
  return playerBusy || enemyBusy;
}

export function resetCombatTransientPoses(combat: CombatState): CombatState {
  if (!hasTransientCombatPoses(combat)) return combat;
  return {
    ...combat,
    playerAnimState:
      combat.playerAnimState === 'defeated' || combat.status === 'defeat'
        ? 'defeated'
        : 'idle',
    enemies: combat.enemies.map((e) => {
      if (e.hp <= 0 || e.animState === 'defeated') {
        return { ...e, animState: 'defeated' };
      }
      if (e.animState === 'attack' || e.animState === 'skill' || e.animState === 'hurt') {
        return { ...e, animState: 'idle' };
      }
      return e;
    }),
  };
}
