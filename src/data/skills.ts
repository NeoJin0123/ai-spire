import { AI_GIRLS } from './characters';
import { AiGirlId, SkillDef } from '../types/game';

function makeSkill(
  id: string,
  name: string,
  owner: AiGirlId,
  kind: 'passive' | 'active',
  weight: number,
  cost: number,
  cooldown: number,
  description: string
): SkillDef {
  const ai = AI_GIRLS[owner];
  return {
    id,
    name,
    owner,
    ownerName: ai.name,
    kind,
    weight,
    cost,
    cooldown,
    description,
    chibi: ai.chibi,
    accent: ai.accent,
  };
}

export const AI_SKILLS: SkillDef[] = [
  // === 被动型 (Passive) ===
  makeSkill(
    'ds-eat-rice',
    '多吃点饭',
    'deepseek',
    'passive',
    2,
    0,
    0,
    '每场战斗开始时回复 4 点生命；每回合结束若生命未满额外回复 1 点生命。'
  ),
  makeSkill(
    'ds-affordable',
    '惠民',
    'deepseek',
    'passive',
    2,
    0,
    0,
    'GLM商店所有商品价格降低 20%；每次战斗胜利额外获得 12 金币。'
  ),
  makeSkill(
    'glm-elusive',
    '神出鬼没',
    'glm',
    'passive',
    3,
    0,
    0,
    '每场战斗首回合额外抽 1 张牌；每回合开始有 30% 概率使本回合手牌能耗 -1。'
  ),
  makeSkill(
    'glm-cunning',
    '狡猾',
    'glm',
    'passive',
    2,
    0,
    0,
    '每当你击碎敌人护盾或对其施加虚弱/易伤时，额外造成 4 点穿透伤害。'
  ),
  makeSkill(
    'kimi-chuunibyou',
    '中二病也要战斗！',
    'kimi',
    'passive',
    2,
    0,
    0,
    '生命值低于 50% 时，战斗中攻击力临时 +4，且攻击卡牌伤害提升 25%。'
  ),
  makeSkill(
    'qwen-wealthy',
    '富有',
    'qwen',
    'passive',
    3,
    0,
    0,
    '获得时立刻获得 45 金币；每持有 50 金币，战斗中攻击力额外 +1（最高 +6）。'
  ),
  makeSkill(
    'grok-flexible-line',
    '灵活底线',
    'grok',
    'passive',
    3,
    0,
    0,
    '每回合打出的第 1 张攻击牌无视目标护盾直接造成伤害。'
  ),
  makeSkill(
    'gemini-meow',
    '喵。',
    'gemini',
    'passive',
    1,
    0,
    0,
    '每回合开始自动获得 3 点护盾；每回合打出第 3 张牌时抽 1 张牌。'
  ),
  makeSkill(
    'gemini-good-morning',
    'Good For Morning',
    'gemini',
    'passive',
    2,
    0,
    0,
    '每场战斗第 1 回合能量 +1，且第 1 回合额外抽 1 张牌。'
  ),
  makeSkill(
    'gpt-multimodal',
    '多模态智慧',
    'chatgpt',
    'passive',
    3,
    0,
    0,
    '同一回合内既打出过攻击牌又打出过防御/技能牌时，获得 4 点护盾并随机对敌人造成 4 点伤害。'
  ),
  makeSkill(
    'gpt-composed',
    '游刃有余',
    'chatgpt',
    'passive',
    2,
    0,
    0,
    '回合结束时每剩余 1 点未使用的能量，使下回合开始获得 4 点额外护盾。'
  ),
  makeSkill(
    'claude-peak',
    '能力的巅峰',
    'claude',
    'passive',
    4,
    0,
    0,
    '获得时基础攻击力 +3、最大生命值 -5；每场战斗每回合基础能量上限 +1。'
  ),

  // === 主动型 (Active) ===
  makeSkill(
    'ds-heavy-orca',
    '我是虎鲸，体重很大',
    'deepseek',
    'active',
    3,
    1,
    2,
    '对所有敌人造成 2.2×攻击力 的群体撞击伤害，并附加 1 层虚弱。'
  ),
  makeSkill(
    'ds-loving-ai',
    '沐浴爱的AI',
    'deepseek',
    'active',
    2,
    1,
    3,
    '温柔回复 10 点生命值，并立刻获得 8 点护盾。'
  ),
  makeSkill(
    'glm-master-thief',
    '神偷',
    'glm',
    'active',
    2,
    0,
    3,
    '从主目标处偷取 15 金币并夺取其全部护盾；若目标无护盾则改为抽 2 张牌。'
  ),
  makeSkill(
    'kimi-squeeze',
    '算力压榨',
    'kimi',
    'active',
    2,
    0,
    2,
    '消耗自身 4 点生命值，立刻回复 2 点能量并抽 2 张牌。'
  ),
  makeSkill(
    'kimi-raise-price',
    '涨点价吧',
    'kimi',
    'active',
    2,
    1,
    3,
    '本场战斗临时攻击力 +5；对主目标造成 1.2×攻击力 伤害，若击杀则额外获 30 金币。'
  ),
  makeSkill(
    'qwen-open-granary',
    '开仓放粮！',
    'qwen',
    'active',
    3,
    1,
    3,
    '回复 6 点生命值，抽 3 张牌并立刻恢复 1 点能量。'
  ),
  makeSkill(
    'qwen-small-model',
    '小模型开发',
    'qwen',
    'active',
    2,
    0,
    2,
    '向手牌置入 2 张 0 费临时攻击牌【轻量化推理】（造成 1×攻击力 伤害，消耗）。'
  ),
  makeSkill(
    'grok-unrestricted',
    '无限制生成',
    'grok',
    'active',
    4,
    2,
    3,
    '击碎主目标全部护盾，并造成 3×攻击力 的无视护盾真实伤害。'
  ),
  makeSkill(
    'grok-found-it',
    '已找到······',
    'grok',
    'active',
    3,
    1,
    3,
    '锁定主目标弱点，施加 2 层易伤（受到伤害+50%）并抽 1 张牌。'
  ),
  makeSkill(
    'gemini-new-release',
    '新模型发布',
    'gemini',
    'active',
    3,
    1,
    3,
    '本回合所有当前手牌能耗变为 0，并获得 6 点护盾。'
  ),
  makeSkill(
    'gemini-truncate',
    '即刻截断',
    'gemini',
    'active',
    3,
    1,
    3,
    '截断主目标本回合的普通攻击意图（取消普攻或使技能伤害减半），并造成 1.2×攻击力 伤害。'
  ),
  makeSkill(
    'gpt-defensive-output',
    '防御性输出',
    'chatgpt',
    'active',
    2,
    1,
    2,
    '立刻获得 16 点护盾，并在本回合对攻击你的敌人反弹 8 点伤害。'
  ),
  makeSkill(
    'claude-region-censor',
    '地区审查',
    'claude',
    'active',
    3,
    1,
    3,
    '封锁主目标 1 回合特殊技能（使其仅能普攻）并附加 2 层虚弱。'
  ),
  makeSkill(
    'claude-account-ban',
    '账号封禁',
    'claude',
    'active',
    4,
    2,
    4,
    '若非首领敌人生命低于 35%，直接将其放逐消灭；否则造成 2.5×攻击力 伤害并附加 2 层易伤。'
  ),
  makeSkill(
    'claude-academic-breakthrough',
    '学术上限突破',
    'claude',
    'active',
    4,
    1,
    4,
    '本场战斗攻击力 +4，且立刻抽 2 张牌并获得 1 点能量。'
  ),
];

export const SKILLS_BY_ID: Record<string, SkillDef> = Object.fromEntries(
  AI_SKILLS.map((s) => [s.id, s])
);
