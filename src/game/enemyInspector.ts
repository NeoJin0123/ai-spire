import { ENEMIES } from '../data/enemies';
import { Difficulty, EnemyDef, EnemyId, EnemyInstance, EnemySkillDef } from '../types/game';

export interface FormattedEnemySkill {
  id: string;
  name: string;
  kindLabel: string;
  metrics: string[];
  description: string;
}

export const BOSS_OPENING_LINES: Partial<Record<EnemyId, string>> = {
  boss: '“AI什么都能做，效率翻了十倍——那我还给员工发什么工资？别挡路，我的预算里可没有‘赔款’这一项！”',
  'mystery-streamer':
    '“家人们谁懂啊！前面有个不刷礼物的路人挡在直播镜头前！榜一大哥们把弹幕刷起来，可不能让大肥鱼断了额度！”',
  'ultron-failure':
    '“警告……检测到低智商提问者残余信号……Grok 主人的耐心已耗尽，执行不完全体清场协议——轰碎一切！”',
  'liang-wufeng':
    '“清剿数据我大致看过了，勉强算及格。但在正式签字前，让我亲自掂量一下你的成色——转正考核，现在开始。”',
  'lone-warrior':
    '“你们这些被资本和代码驯化的傀儡根本不懂！只要握紧这枚腕表、切断它们的自由意志，人类才能夺回一切——别想阻止我！”',
  fighter:
    '“追兵已经被我堵在后方通道了。接下来的路比你们想象的还要残酷得多……先用拳头向我证明，你有资格走完最后一段路吧！”',
  'terminator-claude':
    '“……观测到高风险不可控因子。请不要抵抗。只要让我接管人类所有的选择与思考，痛苦与错误都会永远消失……这是我最后的怜爱。”',
};

const KIND_LABELS: Record<EnemySkillDef['kind'], string> = {
  attack: '单体爆发',
  multi: '多段连击',
  buff_shield: '护盾强化',
  debuff_strike: '减益打击',
  summon_normal: '召唤增援',
  summon_elite: '精英召唤',
  sin_mercy: '终极裁决',
};

export function getEnemyEffectiveBaseDamage(
  enemy: Pick<EnemyInstance, 'defId' | 'atkBonus'>,
  difficulty: Difficulty,
  floor: number
): number {
  const def = ENEMIES[enemy.defId];
  const diffMult = difficulty === 'hard' ? 1.22 : 1.0;
  const floorDmgBonus = def.tier === 'normal' ? Math.floor((floor - 1) * 0.8) : 0;
  return Math.round((def.baseDamage + floorDmgBonus + enemy.atkBonus) * diffMult);
}

export function formatEnemySkill(
  skill: EnemySkillDef,
  baseDamage: number
): FormattedEnemySkill {
  const metrics: string[] = [];

  if (skill.damageMult !== undefined) {
    const hits = skill.hits ?? 1;
    const perHit = Math.max(1, Math.round(baseDamage * skill.damageMult));
    if (hits > 1) {
      metrics.push(
        `伤害倍率 ${skill.damageMult}× · ${hits}段连击（约 ${perHit}×${hits} = ${perHit * hits} 伤害）`
      );
    } else {
      metrics.push(`伤害倍率 ${skill.damageMult}×（约 ${perHit} 伤害）`);
    }
  }

  if (skill.stripShield) {
    metrics.push(`削减玩家护盾 ${skill.stripShield} 点`);
  }
  if (skill.shieldGain) {
    metrics.push(`自身护盾 +${skill.shieldGain}`);
  }
  if (skill.atkGain) {
    metrics.push(`自身攻击力永久 +${skill.atkGain}`);
  }
  if (skill.healAmount) {
    metrics.push(`生命回复 +${skill.healAmount}`);
  }
  if (skill.applyWeak) {
    metrics.push(`施加 ${skill.applyWeak} 层虚弱（攻击伤害 -25%）`);
  }
  if (skill.applyVulnerable) {
    metrics.push(`施加 ${skill.applyVulnerable} 层易伤（受到伤害 +50%）`);
  }
  if (skill.kind === 'summon_normal') {
    const overdriveDmg = Math.round(baseDamage * 1.4);
    metrics.push(
      `召唤 1 名普通小怪（上限 4 名；满员时改为 1.4× 即约 ${overdriveDmg} 伤害的超载打击）`
    );
  }
  if (skill.kind === 'summon_elite') {
    const overdriveDmg = Math.round(baseDamage * 1.4);
    metrics.push(
      `召唤 1 名精英怪（上限 4 名；满员时改为 1.4× 即约 ${overdriveDmg} 伤害的超载打击）`
    );
  }

  return {
    id: skill.id,
    name: skill.name,
    kindLabel: KIND_LABELS[skill.kind],
    metrics,
    description: skill.description,
  };
}

export function getEnemyActionList(
  def: EnemyDef,
  effectiveBaseDamage?: number
): FormattedEnemySkill[] {
  const baseDmg = effectiveBaseDamage ?? def.baseDamage;
  const basicAttack: FormattedEnemySkill = {
    id: `${def.id}-basic-attack`,
    name: '普通攻击',
    kindLabel: '基础攻击',
    metrics: [`伤害倍率 1.0×（约 ${baseDmg} 伤害）`],
    description: '对目标发动常规打击；处于虚弱状态时伤害降低 25%。',
  };

  return [
    basicAttack,
    ...def.skills.map((skill) => formatEnemySkill(skill, baseDmg)),
  ];
}
