export type GameScreen = 'title' | 'map' | 'combat' | 'rest' | 'shop' | 'event' | 'ending';

export type Difficulty = 'normal' | 'hard';

export type EndingRoute = 'ending1' | 'ending2' | 'ending3';

export type PlayerClassId = 'normal-user' | 'programmer' | 'developer';

export type AiGirlId =
  | 'deepseek'
  | 'glm'
  | 'kimi'
  | 'qwen'
  | 'grok'
  | 'gemini'
  | 'chatgpt'
  | 'claude';

export type EnemyTier = 'normal' | 'elite' | 'boss3' | 'boss5' | 'boss6';

export type EnemyId =
  | 'rogue-robot'
  | 'disabled-subagent'
  | 'mercenary'
  | 'doomer-follower'
  | 'autonomous-chassis'
  | 'unemployed-engineer'
  | 'doomer-fanatic'
  | 'opportunist-merchant'
  | 'boss'
  | 'mystery-streamer'
  | 'ultron-failure'
  | 'liang-wufeng'
  | 'lone-warrior'
  | 'fighter'
  | 'terminator-claude';

export type CompendiumEntryId =
  | PlayerClassId
  | AiGirlId
  | EnemyId
  | 'ernie';

export type CgId =
  | 'cg-glm-shop'
  | 'cg-grok-shelter'
  | 'cg-qwen-house'
  | 'cg-ernie-hospital'
  | 'cg-ending-01'
  | 'cg-ending-02'
  | 'cg-ending-03';

export interface PlayerClassDef {
  id: PlayerClassId;
  name: string;
  title: string;
  description: string;
  unlockHint: string;
  maxHp: number;
  baseAtk: number;
  baseShield: number;
  portrait: string;
  sprites: {
    idle: string;
    attack: string;
    hurt: string;
    defeated: string;
  };
  accent: string;
}

export interface AiGirlDef {
  id: AiGirlId;
  name: string;
  title: string;
  description: string;
  portrait: string;
  chibi: string;
  accent: string;
}

export type SkillKind = 'passive' | 'active';

export interface SkillDef {
  id: string;
  name: string;
  owner: AiGirlId;
  ownerName: string;
  kind: SkillKind;
  weight: number;
  cost: number; // energy cost for active skills (0 for passive)
  cooldown: number; // turn cooldown for active skills
  description: string;
  chibi: string;
  accent: string;
}

export type CardType = 'attack' | 'skill';

export interface CardDef {
  id: string;
  name: string;
  type: CardType;
  cost: number;
  description: string;
  atkScale?: number; // multiplier on player.atk
  flatDamage?: number;
  hits?: number;
  shield?: number;
  draw?: number;
  energyGain?: number;
  heal?: number;
  applyWeak?: number;
  applyVulnerable?: number;
  ignoreShield?: boolean;
  exhaust?: boolean;
}

export interface CardInstance extends CardDef {
  uid: string;
  tempZeroCost?: boolean;
}

export type ItemId =
  | 'energy-pack'
  | 'nano-gel'
  | 'emp-grenade'
  | 'armor-plate'
  | 'overclock-cap';

export interface ItemDef {
  id: ItemId;
  name: string;
  description: string;
  price: number;
}

export interface EnemySkillDef {
  id: string;
  name: string;
  kind: 'attack' | 'multi' | 'buff_shield' | 'debuff_strike' | 'summon_normal' | 'summon_elite' | 'sin_mercy';
  damageMult?: number;
  hits?: number;
  shieldGain?: number;
  atkGain?: number;
  applyWeak?: number;
  applyVulnerable?: number;
  stripShield?: number;
  healAmount?: number;
  description: string;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  tier: EnemyTier;
  weight: number;
  maxHp: number;
  baseDamage: number;
  description: string;
  portrait: string;
  sprites: {
    idle: string;
    attack?: string;
    skill?: string;
    hurt?: string;
    defeated?: string;
    entrance?: string;
  };
  accent: string;
  skills: EnemySkillDef[];
}

export type NodeType = 'combat' | 'elite' | 'rest' | 'shop' | 'event' | 'boss';

export interface MapNode {
  id: string;
  floor: number; // 1..6
  step: number; // 1..stepsInFloor
  lane: number; // 0..2
  type: NodeType;
  nextIds: string[];
  cleared: boolean;
  encounterWeight?: number;
  enemyIds?: EnemyId[];
  bossId?: EnemyId;
}

export interface FloorMap {
  floor: number;
  steps: number;
  nodes: MapNode[];
}

export interface EnemyInstance {
  uid: string;
  defId: EnemyId;
  name: string;
  tier: EnemyTier;
  hp: number;
  maxHp: number;
  shield: number;
  atkBonus: number;
  weak: number;
  vulnerable: number;
  silencedTurns: number;
  stunBasicAttack: boolean;
  turnIndex: number;
  intent: EnemyIntent;
  animState: 'entrance' | 'idle' | 'attack' | 'skill' | 'hurt' | 'defeated';
}

export interface EnemyIntent {
  label: string;
  kind: 'attack' | 'skill' | 'buff' | 'summon';
  damage: number;
  hits: number;
  skill?: EnemySkillDef;
}

export interface CombatReward {
  weight: number;
  noDamageTaken: boolean;
  gold: number;
  atkGain: number;
  hpHeal: number;
  shieldGain: number;
  item: ItemId | null;
  skill: SkillDef | null;
  cardChoices: CardDef[];
}

export interface CombatState {
  floor: number;
  step: number;
  isBoss: boolean;
  isElite: boolean;
  weight: number;
  turn: number;
  energy: number;
  maxEnergy: number;
  playerShield: number;
  drawPile: CardInstance[];
  hand: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  enemies: EnemyInstance[];
  skillCooldowns: Record<string, number>;
  damageTakenInCombat: number;
  cardsPlayedThisTurn: number;
  playedAttackThisTurn: boolean;
  playedSkillThisTurn: boolean;
  tempAtkBonus: number;
  thornsReflect: number;
  carryShieldNextTurn: number;
  freeCardsThisTurn: boolean;
  playerAnimState: 'idle' | 'attack' | 'hurt' | 'defeated';
  animSeq?: number;
  logs: string[];
  status: 'active' | 'victory' | 'defeat';
  reward: CombatReward | null;
}

export type RestSceneId = 'qwen-house' | 'ernie-hospital' | 'grok-shelter';

export interface RestSession {
  sceneId: RestSceneId;
  cgId: CgId;
  title: string;
  narrative: string;
  picksRemaining: number;
  pickedOptions: string[];
  randomSkillOffer: SkillDef;
  randomItemOffer: ItemId;
}

export interface ShopOffer {
  id: string;
  kind: 'skill' | 'heal' | 'atk' | 'shield' | 'item';
  label: string;
  description: string;
  price: number;
  sold: boolean;
  skill?: SkillDef;
  itemId?: ItemId;
  value?: number;
}

export interface ShopSession {
  offers: ShopOffer[];
}

export interface EventChoice {
  id: string;
  label: string;
  hint: string;
  specialRoute?: 'ending2' | 'ending3';
}

export interface EventSession {
  id: string;
  title: string;
  guestAi: AiGirlId;
  guestAis?: AiGirlId[];
  narrative: string;
  choices: EventChoice[];
  resolvedText: string | null;
  grantedSkill?: SkillDef | null;
  grantedItem?: ItemId | null;
}

export interface RunSaveState {
  runId: string;
  seed: number;
  difficulty: Difficulty;
  playerClass: PlayerClassId;
  hp: number;
  maxHp: number;
  atk: number;
  shield: number; // starting combat shield / persistent armor pool
  gold: number;
  deck: CardDef[];
  skills: SkillDef[];
  items: ItemId[];
  currentFloor: number;
  currentStep: number;
  currentNodeId: string | null;
  visitedNodeIds: string[];
  floors: FloorMap[];
  floor3BossId: EnemyId;
  endingRoute: EndingRoute;
  ernieWardUsed: boolean;
  seenEvents: string[];
  screen: GameScreen;
  activeCombat: CombatState | null;
  activeRest: RestSession | null;
  activeShop: ShopSession | null;
  activeEvent: EventSession | null;
  savedAt: number;
}

export interface GlobalProgressSave {
  unlockedClasses: PlayerClassId[];
  seenCharacters: CompendiumEntryId[];
  seenSkills: string[];
  seenItems: ItemId[];
  seenCgs: CgId[];
  completedEndings: EndingRoute[];
  hardCleared: boolean;
  totalClears: number;
}
