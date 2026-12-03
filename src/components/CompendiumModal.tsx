import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, Package, Sparkles, X } from 'lucide-react';
import { ALL_ITEM_IDS, ITEMS } from '../data/cardsAndItems';
import { AI_GIRLS, EXTRA_COMPENDIUM_PROFILE, PLAYER_CLASSES } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { AI_SKILLS } from '../data/skills';
import { getEnemyActionList } from '../game/enemyInspector';
import { CompendiumEntryId, EnemyId, GlobalProgressSave, ItemId, SkillDef } from '../types/game';
import { SpriteImage } from './SpriteImage';

interface CompendiumModalProps {
  progress: GlobalProgressSave;
  onClose: () => void;
}

interface CompendiumItem {
  id: CompendiumEntryId;
  name: string;
  subtitle: string;
  badge: string;
  description: string;
  portrait: string;
  stats?: string[];
  cutoutPortrait?: boolean;
}

export const CompendiumModal: React.FC<CompendiumModalProps> = ({ progress, onClose }) => {
  const [tab, setTab] = useState<'allies' | 'enemies' | 'skills' | 'items'>('allies');
  const [selectedId, setSelectedId] = useState<CompendiumEntryId | null>(null);
  const [selectedSkill, setSelectedSkill] = useState<SkillDef | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);

  const seenSkills = progress.seenSkills ?? [];
  const seenItems = progress.seenItems ?? [];

  const allyEntries: CompendiumItem[] = [
    ...Object.values(PLAYER_CLASSES).map((c) => ({
      id: c.id as CompendiumEntryId,
      name: c.name,
      subtitle: `主角 · ${c.title}`,
      badge: '主角',
      description: c.description,
      portrait: c.portrait,
      cutoutPortrait: true,
      stats: [`初始生命 ${c.maxHp}`, `基础攻击 ${c.baseAtk}`, `初始护盾 ${c.baseShield}`],
    })),
    ...Object.values(AI_GIRLS).map((a) => ({
      id: a.id as CompendiumEntryId,
      name: a.name,
      subtitle: `AI 娘 · ${a.title}`,
      badge: 'AI 娘',
      description: a.description,
      portrait: a.portrait,
    })),
    {
      id: 'ernie',
      name: EXTRA_COMPENDIUM_PROFILE.ernie.name,
      subtitle: EXTRA_COMPENDIUM_PROFILE.ernie.title,
      badge: '特别人物',
      description: EXTRA_COMPENDIUM_PROFILE.ernie.description,
      portrait: EXTRA_COMPENDIUM_PROFILE.ernie.portrait,
    },
  ];

  const enemyEntries: CompendiumItem[] = Object.values(ENEMIES).map((e) => {
    const tierLabel =
      e.tier === 'normal'
        ? '普通敌方单位'
        : e.tier === 'elite'
          ? '精英敌方单位'
          : '关底首领';
    const tierBadge =
      e.tier === 'normal' ? '普通' : e.tier === 'elite' ? '精英' : '首领';
    return {
      id: e.id as CompendiumEntryId,
      name: e.name,
      subtitle: tierLabel,
      badge: tierBadge,
      description: e.description,
      portrait: e.portrait,
      stats: [`基础生命 ${e.maxHp}`, `基础攻击 ${e.baseDamage}`, e.skills.length > 0 ? `专属技能 ${e.skills.length}` : '仅普通攻击'],
    };
  });

  const allCharacterEntries = [...allyEntries, ...enemyEntries];
  const charEntries = tab === 'allies' ? allyEntries : enemyEntries;
  const activeEntry = selectedId
    ? allCharacterEntries.find((item) => item.id === selectedId) ?? null
    : null;
  const activeEnemyDef =
    activeEntry && activeEntry.id in ENEMIES
      ? ENEMIES[activeEntry.id as EnemyId]
      : null;
  const activeEnemyActions = activeEnemyDef ? getEnemyActionList(activeEnemyDef) : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#101520] text-slate-100 shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-6 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">尖塔综合图鉴</h2>
              <p className="text-xs text-slate-400">点击已解锁条目可查看完整档案、Skill 效果或道具说明</p>
            </div>
            <div className="flex flex-wrap rounded-lg border border-slate-700 bg-slate-900 p-1 text-xs">
              <button
                type="button"
                onClick={() => setTab('allies')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  tab === 'allies' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                角色与 AI 娘 ({allyEntries.filter((x) => progress.seenCharacters.includes(x.id)).length}/{allyEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('enemies')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  tab === 'enemies' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:text-white'
                }`}
              >
                敌方单位 ({enemyEntries.filter((x) => progress.seenCharacters.includes(x.id)).length}/{enemyEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('skills')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  tab === 'skills' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                Skill 卡片 ({AI_SKILLS.filter((s) => seenSkills.includes(s.id)).length}/{AI_SKILLS.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('items')}
                className={`rounded-md px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  tab === 'items' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                战术道具 ({ALL_ITEM_IDS.filter((id) => seenItems.includes(id)).length}/{ALL_ITEM_IDS.length})
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭图鉴"
            className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {(tab === 'allies' || tab === 'enemies') && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {charEntries.map((entry) => {
                const seen = progress.seenCharacters.includes(entry.id);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    disabled={!seen}
                    onClick={() => setSelectedId(entry.id)}
                    aria-label={seen ? `查看 ${entry.name} 详情` : '未解锁图鉴条目'}
                    className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all ${
                      seen
                        ? 'border-slate-700/90 bg-slate-900/90 hover:-translate-y-0.5 hover:border-amber-400 cursor-pointer'
                        : 'border-slate-800 bg-slate-950/80 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div
                      className={`relative aspect-[3/4] w-full shrink-0 overflow-hidden ${
                        seen && !entry.cutoutPortrait ? 'bg-black' : 'bg-slate-950'
                      }`}
                    >
                      {seen ? (
                        entry.cutoutPortrait ? (
                          <div className="flex h-full w-full items-center justify-center bg-gradient-to-b from-slate-800/70 to-slate-950 p-2">
                            <SpriteImage
                              src={entry.portrait}
                              alt={entry.name}
                              removeSolidBg={true}
                              className="h-full w-full transition-transform duration-200 group-hover:scale-105"
                            />
                          </div>
                        ) : (
                          <img
                            src={entry.portrait}
                            alt={entry.name}
                            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-105"
                          />
                        )
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-600">
                          <Lock className="h-6 w-6" />
                          <span className="text-[11px]">未解锁</span>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-800/80 px-3 py-2.5">
                      <span className="truncate text-xs font-bold text-white">
                        {seen ? entry.name : '？？？'}
                      </span>
                      <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                        {seen ? entry.badge : '未知'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'skills' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {AI_SKILLS.map((sk) => {
                const seen = seenSkills.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={!seen}
                    onClick={() => setSelectedSkill(sk)}
                    aria-label={seen ? `查看 Skill ${sk.name} 详情` : '未解锁 Skill 卡片'}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                      seen
                        ? 'border-slate-700 bg-slate-900/95 hover:-translate-y-0.5 hover:border-sky-400 cursor-pointer'
                        : 'border-slate-800 bg-slate-950/80 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <span
                            className="rounded px-1.5 py-0.5 font-semibold"
                            style={{
                              backgroundColor: seen ? `${sk.accent}25` : '#1E293B',
                              color: seen ? '#FDE68A' : '#64748B',
                            }}
                          >
                            {seen ? (sk.kind === 'active' ? '主动' : '被动') : '未知'}
                          </span>
                          <span className="text-slate-400">
                            {seen ? sk.ownerName : '？？？'}
                          </span>
                        </div>
                        <h3 className="mt-1.5 truncate text-sm font-bold text-white">
                          {seen ? sk.name : '？？？'}
                        </h3>
                      </div>

                      {seen ? (
                        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950 p-1">
                          <SpriteImage
                            src={sk.chibi}
                            alt={`${sk.ownerName} Q版`}
                            className="h-full w-full"
                          />
                        </div>
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-950 text-slate-600">
                          <Lock className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
                      {seen ? sk.description : '在爬塔战斗、商店、安全屋或奇遇中获得此 Skill 后解锁图鉴。'}
                    </p>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px] font-mono-num text-slate-400">
                      {seen ? (
                        sk.kind === 'active' ? (
                          <>
                            <span className="text-amber-300">能耗 {sk.cost}</span>
                            <span>冷却 {sk.cooldown} 回合</span>
                          </>
                        ) : (
                          <span className="text-emerald-300">常驻被动生效</span>
                        )
                      ) : (
                        <span>未获取</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {tab === 'items' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_ITEM_IDS.map((itemId) => {
                const item = ITEMS[itemId];
                const seen = seenItems.includes(itemId);
                return (
                  <button
                    key={itemId}
                    type="button"
                    disabled={!seen}
                    onClick={() => setSelectedItemId(itemId)}
                    aria-label={seen ? `查看道具 ${item.name} 详情` : '未解锁道具条目'}
                    className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all ${
                      seen
                        ? 'border-emerald-700/50 bg-slate-900/95 hover:-translate-y-0.5 hover:border-emerald-400 cursor-pointer'
                        : 'border-slate-800 bg-slate-950/80 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-950/80 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <Package className="h-3.5 w-3.5" />
                          {seen ? '一次性战术道具' : '未解锁道具'}
                        </span>
                        {seen && (
                          <span className="font-mono-num text-xs text-amber-300">
                            商店参考价 {item.price} 金币
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 text-base font-bold text-white">
                        {seen ? item.name : '？？？'}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {seen ? item.description : '在局内获得或购买此道具后解锁完整档案。'}
                      </p>
                    </div>
                    <div className="mt-4 border-t border-slate-800 pt-2.5 text-[11px] text-slate-400">
                      {seen ? '点击查看详情' : '尚未发现'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>

      {/* Character / Enemy Detail Overlay */}
      <AnimatePresence>
        {activeEntry && (
          <motion.div
            key="compendium-char-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/92 p-4 sm:p-6"
            onClick={() => setSelectedId(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0D121C] shadow-2xl md:h-[min(86vh,720px)] md:flex-row"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex max-h-[30vh] shrink-0 items-center justify-center bg-slate-950 p-4 md:max-h-none md:w-5/12 md:p-5">
                {activeEntry.cutoutPortrait ? (
                  <SpriteImage
                    src={activeEntry.portrait}
                    alt={activeEntry.name}
                    removeSolidBg={true}
                    className="max-h-[24vh] w-full object-contain md:max-h-[68vh]"
                  />
                ) : (
                  <img
                    src={activeEntry.portrait}
                    alt={activeEntry.name}
                    className="max-h-[24vh] w-full rounded-lg object-contain md:max-h-[68vh]"
                  />
                )}
              </div>

              <div className="flex min-h-0 flex-1 flex-col border-t border-slate-800 md:border-t-0 md:border-l">
                {/* Pinned Header */}
                <div className="shrink-0 space-y-3 border-b border-slate-800/80 px-6 pt-5 pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-amber-400">{activeEntry.subtitle}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      aria-label="关闭详情"
                      className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="font-display text-2xl font-bold text-white">{activeEntry.name}</h3>

                  {activeEntry.stats && activeEntry.stats.length > 0 && (
                    <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                      {activeEntry.stats.map((st) => (
                        <span
                          key={st}
                          className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200"
                        >
                          {st}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scrollable Description & Enemy Skills */}
                <div
                  data-testid="compendium-detail-scroll"
                  className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-4"
                >
                  <p className="text-sm leading-relaxed text-slate-300">{activeEntry.description}</p>

                  {activeEnemyDef && (
                    <div className="space-y-2.5 border-t border-slate-800 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold tracking-wide text-rose-300">
                          敌方技能与能力预览（基于基础攻击力 {activeEnemyDef.baseDamage}）
                        </span>
                        <span className="text-[11px] text-slate-400">可滚轮上下翻阅</span>
                      </div>
                      <div className="space-y-2">
                        {activeEnemyActions.map((act) => (
                          <div
                            key={act.id}
                            className="rounded-xl border border-slate-800 bg-slate-900/90 p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{act.name}</span>
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                {act.kindLabel}
                              </span>
                            </div>
                            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-mono-num">
                              {act.metrics.map((m) => (
                                <span
                                  key={m}
                                  className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 text-amber-200"
                                >
                                  {m}
                                </span>
                              ))}
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                              {act.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Pinned Footer */}
                <div className="flex shrink-0 justify-end border-t border-slate-800/80 px-6 py-3.5">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800 cursor-pointer"
                  >
                    返回图鉴
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Skill Detail Overlay */}
      {selectedSkill && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/92 p-4 sm:p-6"
          onClick={() => setSelectedSkill(null)}
        >
          <div
            className="grid max-h-[88vh] w-full max-w-2xl grid-cols-1 overflow-hidden rounded-2xl border border-slate-700 bg-[#0D121C] shadow-2xl md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col items-center justify-center gap-3 bg-slate-950 p-5 md:col-span-5">
              <img
                src={AI_GIRLS[selectedSkill.owner].portrait}
                alt={selectedSkill.ownerName}
                className="max-h-60 w-full rounded-xl object-contain"
              />
              <div className="text-center">
                <div className="text-sm font-bold text-white">{selectedSkill.ownerName}</div>
                <div className="text-xs text-amber-400">{AI_GIRLS[selectedSkill.owner].title}</div>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 border-t border-slate-800 p-6 md:col-span-7 md:border-t-0 md:border-l">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    {selectedSkill.kind === 'active' ? '主动型 AI 娘 Skill' : '被动型 AI 娘 Skill'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedSkill(null)}
                    aria-label="关闭 Skill 详情"
                    className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <h3 className="font-display text-2xl font-bold text-white">{selectedSkill.name}</h3>

                <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                  {selectedSkill.kind === 'active' ? (
                    <>
                      <span className="rounded-md border border-amber-500/40 bg-amber-950/40 px-2.5 py-1 text-amber-200">
                        释放能耗：{selectedSkill.cost}
                      </span>
                      <span className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200">
                        冷却时间：{selectedSkill.cooldown} 回合
                      </span>
                    </>
                  ) : (
                    <span className="rounded-md border border-emerald-500/40 bg-emerald-950/40 px-2.5 py-1 text-emerald-200">
                      常驻被动触发
                    </span>
                  )}
                </div>

                <p className="text-sm leading-relaxed text-slate-200">{selectedSkill.description}</p>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedSkill(null)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  返回图鉴
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Item Detail Overlay */}
      {selectedItemId && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/92 p-4 sm:p-6"
          onClick={() => setSelectedItemId(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-emerald-700/50 bg-[#0D121C] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Package className="h-4 w-4" />
                战术消耗道具档案
              </span>
              <button
                type="button"
                onClick={() => setSelectedItemId(null)}
                aria-label="关闭道具详情"
                className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <h3 className="mt-3 font-display text-2xl font-bold text-white">
              {ITEMS[selectedItemId].name}
            </h3>
            <div className="mt-2 inline-block rounded-md border border-amber-500/40 bg-amber-950/30 px-2.5 py-1 font-mono-num text-xs text-amber-200">
              GLM 商店参考价：{ITEMS[selectedItemId].price} 金币
            </div>
            <p className="mt-4 text-sm leading-relaxed text-slate-200">
              {ITEMS[selectedItemId].description}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedItemId(null)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800 cursor-pointer"
              >
                返回图鉴
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
