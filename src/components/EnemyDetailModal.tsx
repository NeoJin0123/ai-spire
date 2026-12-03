import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Shield, Skull, Sword, X } from 'lucide-react';
import { ENEMIES } from '../data/enemies';
import { getEnemyActionList, getEnemyEffectiveBaseDamage } from '../game/enemyInspector';
import { Difficulty, EnemyInstance } from '../types/game';

interface EnemyDetailModalProps {
  enemy: EnemyInstance | null;
  difficulty: Difficulty;
  floor: number;
  onClose: () => void;
}

export const EnemyDetailModal: React.FC<EnemyDetailModalProps> = ({
  enemy,
  difficulty,
  floor,
  onClose,
}) => {
  useEffect(() => {
    if (!enemy) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enemy, onClose]);

  const def = enemy ? ENEMIES[enemy.defId] : null;
  const effectiveBaseDmg = enemy
    ? getEnemyEffectiveBaseDamage(enemy, difficulty, floor)
    : 0;
  const actions = def ? getEnemyActionList(def, effectiveBaseDmg) : [];
  const tierLabel =
    def?.tier === 'normal'
      ? '普通敌方单位'
      : def?.tier === 'elite'
        ? '精英敌方单位'
        : '关底首领';

  return (
    <AnimatePresence>
      {enemy && def && (
        <motion.div
          key="enemy-detail-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/88 p-4 backdrop-blur-xs sm:p-6"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label={`${enemy.name} 详情预览`}
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0D121C] text-slate-100 shadow-2xl md:h-[min(86vh,720px)] md:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Portrait Column */}
            <div className="flex max-h-[30vh] shrink-0 flex-col items-center justify-center bg-slate-950 p-4 md:max-h-none md:w-5/12 md:p-5">
              <img
                src={def.portrait}
                alt={enemy.name}
                className="max-h-[24vh] w-full rounded-xl object-contain md:max-h-[68vh]"
              />
            </div>

            {/* Info & Skills Column */}
            <div className="flex min-h-0 flex-1 flex-col border-t border-slate-800 md:border-t-0 md:border-l">
              {/* Pinned Header */}
              <div className="shrink-0 space-y-3 border-b border-slate-800/80 px-6 pt-5 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
                    <Skull className="h-3.5 w-3.5" />
                    {tierLabel}
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="关闭敌人详情"
                    className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <h3 className="font-display text-2xl font-bold text-white">{enemy.name}</h3>
                  <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-mono-num">
                    <span className="rounded-md border border-rose-500/40 bg-rose-950/40 px-2.5 py-1 text-rose-200">
                      生命 {enemy.hp} / {enemy.maxHp}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-950/40 px-2.5 py-1 text-amber-200">
                      <Sword className="h-3 w-3" />
                      当前基础伤害 {effectiveBaseDmg}
                      {enemy.atkBonus > 0 ? ` (含强化 +${enemy.atkBonus})` : ''}
                    </span>
                    {enemy.shield > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-sky-500/40 bg-sky-950/40 px-2.5 py-1 text-sky-200">
                        <Shield className="h-3 w-3" />
                        当前护盾 {enemy.shield}
                      </span>
                    )}
                    {enemy.weak > 0 && (
                      <span className="rounded-md border border-amber-500/40 bg-slate-900 px-2.5 py-1 text-amber-300">
                        虚弱 {enemy.weak} 回合
                      </span>
                    )}
                    {enemy.vulnerable > 0 && (
                      <span className="rounded-md border border-purple-500/40 bg-slate-900 px-2.5 py-1 text-purple-300">
                        易伤 {enemy.vulnerable} 回合
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Scrollable Bio + Enemy Skills Region */}
              <div
                data-testid="enemy-detail-scroll"
                className="custom-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-6 py-4"
              >
                <p className="text-sm leading-relaxed text-slate-300">{def.description}</p>

                <div className="space-y-2.5 border-t border-slate-800 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-wide text-amber-300">
                      技能与行动机制（含当前关卡实际倍率与数值）
                    </span>
                    <span className="text-[11px] text-slate-400">可滚轮上下翻阅</span>
                  </div>
                  <div className="space-y-2.5">
                    {actions.map((act) => (
                      <div
                        key={act.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{act.name}</span>
                          <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                            {act.kindLabel}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-mono-num">
                          {act.metrics.map((m) => (
                            <span
                              key={m}
                              className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 text-amber-200"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-300">
                          {act.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pinned Footer */}
              <div className="flex shrink-0 justify-end border-t border-slate-800/80 px-6 py-3.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  关闭预览
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
