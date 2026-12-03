import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, ChevronDown, ChevronUp, RotateCcw, Sparkles } from 'lucide-react';
import { PLAYER_CLASSES } from '../data/characters';
import { CG_CATALOG, ENDINGS } from '../data/events';
import { EndingRoute, PlayerClassId, RunSaveState } from '../types/game';
import { EndingTheater } from './EndingTheater';
import { SkillCard } from './SkillCard';

interface EndingModalProps {
  run: RunSaveState;
  route: EndingRoute;
  newlyUnlockedClass: PlayerClassId | null;
  onReturnToTitle: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  run,
  route,
  newlyUnlockedClass,
  onReturnToTitle,
}) => {
  const [phase, setPhase] = useState<'theater' | 'summary'>('theater');
  const [showSkills, setShowSkills] = useState(false);

  const ending = ENDINGS[route];
  const cg = CG_CATALOG[ending.cgId];
  const unlockedDef = newlyUnlockedClass ? PLAYER_CLASSES[newlyUnlockedClass] : null;

  if (phase === 'theater') {
    return (
      <EndingTheater
        route={route}
        onComplete={() => setPhase('summary')}
        skipLabel="跳过演出"
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 lg:px-8"
    >
      <div className="overflow-hidden rounded-2xl border border-amber-500/40 bg-[#101520] shadow-2xl">
        <div className="relative aspect-video w-full overflow-hidden bg-black">
          <img src={cg.path} alt={ending.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101520] via-transparent to-transparent" />
          <div className="absolute bottom-4 left-6 right-6">
            <div className="text-xs font-semibold text-amber-400">{ending.subtitle}</div>
            <h1 className="mt-1 font-display text-3xl font-bold text-white">
              {ending.title}
            </h1>
          </div>
        </div>

        <div className="space-y-5 p-6 lg:p-8">
          {unlockedDef && (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/50 bg-emerald-950/50 p-4 text-sm text-emerald-200">
              <Award className="h-5 w-5 shrink-0 text-emerald-400" />
              <span>
                新角色解锁：<strong>{unlockedDef.name}</strong>（{unlockedDef.title}）已可在主界面选用！
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-xs font-mono-num sm:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3.5">
              <div className="text-slate-400">出战角色</div>
              <div className="mt-1 font-bold text-white">
                {PLAYER_CLASSES[run.playerClass].name}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3.5">
              <div className="text-slate-400">行动难度</div>
              <div className="mt-1 font-bold text-amber-300">
                {run.difficulty === 'hard' ? '困难模式' : '标准模式'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900 p-3.5">
              <div className="text-slate-400">最终攻击 / 生命</div>
              <div className="mt-1 font-bold text-rose-300">
                {run.atk} / {run.hp}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSkills((v) => !v)}
              aria-expanded={showSkills}
              aria-label={`查看本局收集的 ${run.skills.length} 个 Skill`}
              className="flex flex-col justify-between rounded-lg border border-sky-500/50 bg-sky-950/35 p-3.5 text-left transition-colors hover:border-sky-400 hover:bg-sky-950/55 cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1 text-sky-300">
                <span>收集 Skill 数</span>
                {showSkills ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-base font-bold text-sky-200">{run.skills.length}</span>
                <span className="text-[10px] text-sky-300/90">
                  {showSkills ? '收起列表' : '点击查看详情'}
                </span>
              </div>
            </button>
          </div>

          {/* Expandable Collected Skills Breakdown */}
          <AnimatePresence>
            {showSkills && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                  <div className="mb-3 flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Sparkles className="h-4 w-4 text-sky-400" />
                    <span>本局收集到的 AI 娘 Skill（共 {run.skills.length} 张）</span>
                  </div>
                  {run.skills.length === 0 ? (
                    <p className="text-xs text-slate-400">本局未收集任何 AI 娘 Skill 卡片。</p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {run.skills.map((sk) => (
                        <SkillCard key={sk.id} skill={sk} />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => setPhase('theater')}
              className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-amber-400/60 hover:text-white cursor-pointer"
            >
              重新观看本局结局演出
            </button>

            <button
              type="button"
              data-start="true"
              onClick={onReturnToTitle}
              className="flex items-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              返回主菜单
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
