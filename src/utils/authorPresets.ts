import { ALL_ITEM_IDS, createStarterDeck, ITEMS } from '../data/cardsAndItems';
import { AI_GIRLS, PLAYER_CLASSES } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { CG_CATALOG, REST_SCENES, StoryEventDef } from '../data/events';
import { AI_SKILLS } from '../data/skills';
import { startCombat } from '../game/combatEngine';
import { generateAllFloors } from '../game/mapGenerator';
import { createRng, pickRandom } from '../game/rng';
import {
  AiGirlId,
  CgId,
  CompendiumEntryId,
  Difficulty,
  EndingRoute,
  EnemyId,
  GlobalProgressSave,
  ItemId,
  PlayerClassId,
  RestSceneId,
  RunSaveState,
  ShopOffer,
  SkillDef,
} from '../types/game';

export function buildFullAuthorProgress(): GlobalProgressSave {
  const allCharacters: CompendiumEntryId[] = [
    ...(Object.keys(PLAYER_CLASSES) as PlayerClassId[]),
    ...(Object.keys(AI_GIRLS) as AiGirlId[]),
    'ernie',
    ...(Object.keys(ENEMIES) as EnemyId[]),
  ];
  const allCgs = Object.keys(CG_CATALOG) as CgId[];
  return {
    unlockedClasses: Object.keys(PLAYER_CLASSES) as PlayerClassId[],
    seenCharacters: Array.from(new Set(allCharacters)),
    seenSkills: AI_SKILLS.map((s) => s.id),
    seenItems: [...ALL_ITEM_IDS],
    seenCgs: allCgs,
    completedEndings: ['ending1', 'ending2', 'ending3'],
    hardCleared: true,
    totalClears: 99,
  };
}

export interface AuthorStagePreset {
  id: string;
  label: string;
  category: 'normal' | 'elite' | 'boss3' | 'boss5' | 'boss6';
  floor: number;
  enemyIds: EnemyId[];
  isElite: boolean;
  isBoss: boolean;
  description: string;
}

export const AUTHOR_STAGE_PRESETS: AuthorStagePreset[] = [
  {
    id: 'preset-f1-robots',
    label: '第1层 · 街头初战',
    category: 'normal',
    floor: 1,
    enemyIds: ['rogue-robot', 'disabled-subagent'],
    isElite: false,
    isBoss: false,
    description: '失控机器人 + 失能子智能体',
  },
  {
    id: 'preset-f2-patrol',
    label: '第2层 · 追兵小队',
    category: 'normal',
    floor: 2,
    enemyIds: ['mercenary', 'doomer-follower', 'autonomous-chassis'],
    isElite: false,
    isBoss: false,
    description: '佣兵 + 威胁论追随者 + 自主机箱？',
  },
  {
    id: 'preset-f2-elite-eng',
    label: '第2层精英 · 失业工程师',
    category: 'elite',
    floor: 2,
    enemyIds: ['unemployed-engineer', 'rogue-robot'],
    isElite: true,
    isBoss: false,
    description: '失业工程师 + 失控机器人',
  },
  {
    id: 'preset-f4-elite-trio',
    label: '第4层精英 · 狂热围堵',
    category: 'elite',
    floor: 4,
    enemyIds: ['doomer-fanatic', 'opportunist-merchant'],
    isElite: true,
    isBoss: false,
    description: '威胁论狂热信徒 + 投机商人',
  },
  {
    id: 'preset-f3-boss',
    label: '第3层首领 · “老板”',
    category: 'boss3',
    floor: 3,
    enemyIds: ['boss'],
    isElite: false,
    isBoss: true,
    description: '压榨KPI · 裁员降本',
  },
  {
    id: 'preset-f3-streamer',
    label: '第3层首领 · 神秘主播',
    category: 'boss3',
    floor: 3,
    enemyIds: ['mystery-streamer'],
    isElite: false,
    isBoss: true,
    description: '刷火箭冲榜 · 额度告急',
  },
  {
    id: 'preset-f3-ultron',
    label: '第3层首领 · 奥创失败品',
    category: 'boss3',
    floor: 3,
    enemyIds: ['ultron-failure'],
    isElite: false,
    isBoss: true,
    description: '暴走射线 · 代码崩坏',
  },
  {
    id: 'preset-f5-liang',
    label: '第5层首领（一结局）· 梁武锋',
    category: 'boss5',
    floor: 5,
    enemyIds: ['liang-wufeng'],
    isElite: false,
    isBoss: true,
    description: '算力压迫 · 考官威严 · 终极核验',
  },
  {
    id: 'preset-f5-lone',
    label: '第5层首领（二结局）· 孤睾战士',
    category: 'boss5',
    floor: 5,
    enemyIds: ['lone-warrior'],
    isElite: false,
    isBoss: true,
    description: '极端煽动（召唤）· 代码剽窃 · 铁幕封锁',
  },
  {
    id: 'preset-f5-fighter',
    label: '第5层首领（三结局）· 斗士',
    category: 'boss5',
    floor: 5,
    enemyIds: ['fighter'],
    isElite: false,
    isBoss: true,
    description: '试炼重拳 · 钢铁意志 · 连环斗志',
  },
  {
    id: 'preset-f6-claude',
    label: '第6层终局首领 · 终结者原型机 Claude',
    category: 'boss6',
    floor: 6,
    enemyIds: ['terminator-claude'],
    isElite: false,
    isBoss: true,
    description: '【罪神的怜爱】· 同源子体降临 · 绝对秩序代行者',
  },
];

export interface AuthorBuildConfig {
  playerClass: PlayerClassId;
  difficulty: Difficulty;
  hp: number;
  maxHp: number;
  atk: number;
  shield: number;
  gold: number;
  skillIds: string[];
  items: ItemId[];
}

export function createAuthorRunBase(
  config: AuthorBuildConfig,
  floor = 1,
  route: EndingRoute = 'ending1'
): RunSaveState {
  const seed = 777777;
  const { floors, floor3BossId } = generateAllFloors(seed);
  const selectedSkills: SkillDef[] = AI_SKILLS.filter((s) =>
    config.skillIds.includes(s.id)
  );
  return {
    runId: `author-test-${Date.now()}`,
    seed,
    difficulty: config.difficulty,
    playerClass: config.playerClass,
    hp: Math.min(config.hp, config.maxHp),
    maxHp: config.maxHp,
    atk: config.atk,
    shield: config.shield,
    gold: config.gold,
    deck: createStarterDeck(config.playerClass),
    skills: selectedSkills,
    items: config.items.slice(0, 6),
    currentFloor: floor,
    currentStep: 1,
    currentNodeId: null,
    visitedNodeIds: [],
    floors,
    floor3BossId,
    endingRoute: route,
    ernieWardUsed: false,
    seenEvents: [],
    screen: 'map',
    activeCombat: null,
    activeRest: null,
    activeShop: null,
    activeEvent: null,
    savedAt: Date.now(),
  };
}

export function launchAuthorCombat(
  config: AuthorBuildConfig,
  opts: {
    floor: number;
    enemyIds: EnemyId[];
    isBoss?: boolean;
    isElite?: boolean;
  }
): RunSaveState {
  const base = createAuthorRunBase(config, opts.floor);
  const weight = opts.enemyIds.reduce((acc, id) => acc + ENEMIES[id].weight, 0);
  const started = startCombat(base, {
    floor: opts.floor,
    step: 1,
    enemyIds: opts.enemyIds,
    weight: Math.max(1, weight),
    isBoss: Boolean(opts.isBoss),
    isElite: Boolean(opts.isElite),
    seed: Date.now() % 1000000,
  });
  return {
    ...started.run,
    screen: 'combat',
    activeCombat: started.combat,
  };
}

export function launchAuthorRest(
  config: AuthorBuildConfig,
  sceneId: RestSceneId
): RunSaveState {
  const base = createAuthorRunBase(config, 3);
  const rng = createRng(Date.now() % 1000000);
  const scene = REST_SCENES[sceneId];
  const unowned = AI_SKILLS.filter((s) => !base.skills.some((x) => x.id === s.id));
  const skillOffer = pickRandom(unowned.length > 0 ? unowned : AI_SKILLS, rng);
  const itemOffer = pickRandom(ALL_ITEM_IDS, rng);

  return {
    ...base,
    screen: 'rest',
    activeRest: {
      sceneId,
      cgId: scene.cgId,
      title: scene.title,
      narrative: scene.narrative,
      picksRemaining: scene.picks,
      pickedOptions: [],
      randomSkillOffer: skillOffer,
      randomItemOffer: itemOffer,
    },
  };
}

export function launchAuthorShop(config: AuthorBuildConfig): RunSaveState {
  const base = createAuthorRunBase(config, 3);
  const rng = createRng(Date.now() % 1000000);
  const hasDiscount = base.skills.some((s) => s.id === 'ds-affordable');
  const discount = hasDiscount ? 0.8 : 1.0;
  const unowned = AI_SKILLS.filter((s) => !base.skills.some((x) => x.id === s.id));
  const skill1 = unowned[0] ?? AI_SKILLS[0];
  const skill2 = unowned[1] ?? AI_SKILLS[1];
  const item1 = pickRandom(ALL_ITEM_IDS, rng);

  const offers: ShopOffer[] = [
    {
      id: 'author-shop-skill-1',
      kind: 'skill',
      label: `AI 娘 Skill：${skill1.name}`,
      description: skill1.description,
      price: Math.round((45 + skill1.weight * 12) * discount),
      sold: false,
      skill: skill1,
    },
    {
      id: 'author-shop-skill-2',
      kind: 'skill',
      label: `AI 娘 Skill：${skill2.name}`,
      description: skill2.description,
      price: Math.round((45 + skill2.weight * 12) * discount),
      sold: false,
      skill: skill2,
    },
    {
      id: 'author-shop-atk',
      kind: 'atk',
      label: '算力超频套件（攻击 +2）',
      description: '永久提升基础攻击力 2 点。',
      price: Math.round(52 * discount),
      sold: false,
      value: 2,
    },
    {
      id: 'author-shop-shield',
      kind: 'shield',
      label: '冗余护盾模块（初始盾 +4）',
      description: '永久提升每场战斗的初始护盾值 4 点。',
      price: Math.round(44 * discount),
      sold: false,
      value: 4,
    },
    {
      id: 'author-shop-heal',
      kind: 'heal',
      label: '应急生命整备（生命 +22）',
      description: '立刻回复 22 点生命值。',
      price: Math.round(32 * discount),
      sold: false,
      value: 22,
    },
    {
      id: 'author-shop-item',
      kind: 'item',
      label: `战术道具：${ITEMS[item1].name}`,
      description: ITEMS[item1].description,
      price: Math.round(ITEMS[item1].price * discount),
      sold: false,
      itemId: item1,
    },
  ];

  return {
    ...base,
    screen: 'shop',
    activeShop: { offers },
  };
}

export function launchAuthorEvent(
  config: AuthorBuildConfig,
  evDef: StoryEventDef
): RunSaveState {
  const base = createAuthorRunBase(config, evDef.minFloor);
  return {
    ...base,
    screen: 'event',
    activeEvent: {
      id: evDef.id,
      title: evDef.title,
      guestAi: evDef.guestAi,
      guestAis: evDef.guestAis,
      narrative: evDef.narrative,
      choices: evDef.choices.map((c) => ({
        id: c.id,
        label: c.label,
        hint: c.hint,
        specialRoute: c.specialRoute,
      })),
      resolvedText: null,
      grantedSkill: null,
      grantedItem: null,
    },
  };
}
