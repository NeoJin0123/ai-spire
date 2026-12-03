import { CardDef, ItemDef, ItemId, PlayerClassId } from '../types/game';

export const BASIC_CARDS: Record<string, CardDef> = {
  strike: {
    id: 'strike',
    name: '常规打击',
    type: 'attack',
    cost: 1,
    atkScale: 1,
    flatDamage: 2,
    description: '对目标造成 1×攻击力 + 2 点伤害。',
  },
  defend: {
    id: 'defend',
    name: '协议防护',
    type: 'skill',
    cost: 1,
    shield: 7,
    description: '获得 7 点护盾。',
  },
  heavyStrike: {
    id: 'heavyStrike',
    name: '强力清剿',
    type: 'attack',
    cost: 2,
    atkScale: 1.8,
    flatDamage: 5,
    applyVulnerable: 1,
    description: '对目标造成 1.8×攻击力 + 5 点伤害，并附加 1 层易伤。',
  },
  quickPatch: {
    id: 'quickPatch',
    name: '热修复',
    type: 'skill',
    cost: 0,
    shield: 4,
    draw: 1,
    description: '获得 4 点护盾，并抽 1 张牌。',
  },
  breakpoint: {
    id: 'breakpoint',
    name: '断点调试',
    type: 'attack',
    cost: 1,
    atkScale: 0.9,
    flatDamage: 2,
    applyWeak: 1,
    draw: 1,
    description: '造成 0.9×攻击力 + 2 点伤害，附加 1 层虚弱并抽 1 张牌。',
  },
  kernelOverclock: {
    id: 'kernelOverclock',
    name: '内核超频',
    type: 'attack',
    cost: 1,
    atkScale: 1.3,
    flatDamage: 3,
    ignoreShield: true,
    description: '无视护盾造成 1.3×攻击力 + 3 点伤害。',
  },
  zeroDayRefactor: {
    id: 'zeroDayRefactor',
    name: '零日重构',
    type: 'skill',
    cost: 1,
    shield: 9,
    energyGain: 1,
    exhaust: true,
    description: '获得 9 点护盾并恢复 1 点能量（消耗）。',
  },
  dailyBackup: {
    id: 'dailyBackup',
    name: '日常备份',
    type: 'skill',
    cost: 1,
    shield: 6,
    heal: 3,
    description: '获得 6 点护盾并回复 3 点生命。',
  },
  lightInference: {
    id: 'lightInference',
    name: '轻量化推理',
    type: 'attack',
    cost: 0,
    atkScale: 1,
    flatDamage: 0,
    exhaust: true,
    description: '造成 1×攻击力 点伤害（消耗）。',
  },
};

export const REWARD_CARD_POOL: CardDef[] = [
  BASIC_CARDS.heavyStrike,
  BASIC_CARDS.quickPatch,
  BASIC_CARDS.breakpoint,
  BASIC_CARDS.kernelOverclock,
  BASIC_CARDS.dailyBackup,
  {
    id: 'barrage',
    name: '并发请求',
    type: 'attack',
    cost: 1,
    atkScale: 0.55,
    flatDamage: 1,
    hits: 2,
    description: '连续造成 2 次 0.55×攻击力 + 1 点伤害。',
  },
  {
    id: 'firewall',
    name: '高墙阻断',
    type: 'skill',
    cost: 2,
    shield: 16,
    description: '获得 16 点护盾。',
  },
  {
    id: 'promptInjection',
    name: '提示词注入',
    type: 'attack',
    cost: 1,
    atkScale: 1.1,
    flatDamage: 2,
    applyWeak: 2,
    description: '造成 1.1×攻击力 + 2 点伤害，并施加 2 层虚弱。',
  },
];

export function createStarterDeck(playerClass: PlayerClassId): CardDef[] {
  const base: CardDef[] = [
    BASIC_CARDS.strike,
    BASIC_CARDS.strike,
    BASIC_CARDS.strike,
    BASIC_CARDS.strike,
    BASIC_CARDS.defend,
    BASIC_CARDS.defend,
    BASIC_CARDS.defend,
    BASIC_CARDS.defend,
  ];
  if (playerClass === 'normal-user') {
    return [...base, BASIC_CARDS.heavyStrike, BASIC_CARDS.dailyBackup];
  }
  if (playerClass === 'programmer') {
    return [...base, BASIC_CARDS.quickPatch, BASIC_CARDS.breakpoint];
  }
  return [...base, BASIC_CARDS.kernelOverclock, BASIC_CARDS.zeroDayRefactor];
}

export const ITEMS: Record<ItemId, ItemDef> = {
  'energy-pack': {
    id: 'energy-pack',
    name: '紧急算力包',
    description: '战斗中使用：立刻恢复 2 点能量并抽 1 张牌。',
    price: 38,
  },
  'nano-gel': {
    id: 'nano-gel',
    name: '纳米修复凝胶',
    description: '战斗中使用：立刻回复 18 点生命值。',
    price: 42,
  },
  'emp-grenade': {
    id: 'emp-grenade',
    name: '电磁干扰弹',
    description: '战斗中使用：对所有敌人造成 16 点伤害并施加 2 层虚弱。',
    price: 45,
  },
  'armor-plate': {
    id: 'armor-plate',
    name: '高密度防弹插板',
    description: '战斗中使用：立刻获得 20 点护盾。',
    price: 35,
  },
  'overclock-cap': {
    id: 'overclock-cap',
    name: '过载电容器',
    description: '战斗中使用：本场战斗临时攻击力 +4。',
    price: 48,
  },
};

export const ALL_ITEM_IDS: ItemId[] = Object.keys(ITEMS) as ItemId[];
