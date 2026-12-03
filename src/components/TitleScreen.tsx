import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookOpen,
  Film,
  Heart,
  Image as ImageIcon,
  Lock,
  Play,
  RotateCcw,
  Shield,
  Sword,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PLAYER_CLASSES } from '../data/characters';
import { Difficulty, GlobalProgressSave, PlayerClassId, RunSaveState } from '../types/game';
import { SpriteImage } from './SpriteImage';

interface TitleScreenProps {
  selectedClass: PlayerClassId;
  onSelectClass: (id: PlayerClassId) => void;
  difficulty: Difficulty;
  onSelectDifficulty: (d: Difficulty) => void;
  savedRun: RunSaveState | null;
  progress: GlobalProgressSave;
  muted: boolean;
  onToggleMute: () => void;
  onStartNew: () => void;
  onContinueRun: () => void;
  onOpenCompendium: () => void;
  onOpenGallery: () => void;
  onOpenRecollection: () => void;
}

const CLASS_ORDER: PlayerClassId[] = ['normal-user', 'programmer', 'developer'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedClass,
  onSelectClass,
  difficulty,
  onSelectDifficulty,
  savedRun,
  progress,
  muted,
  onToggleMute,
  onStartNew,
  onContinueRun,
  onOpenCompendium,
  onOpenGallery,
  onOpenRecollection,
}) => {
  const activeDef = PLAYER_CLASSES[selectedClass];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        onStartNew();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartNew]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0B0E14] text-slate-100">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src="/src/assets/images/title_spire_bg_1795441540719.jpg"
        alt="AI 尖塔主题背景"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0E14]/90 via-[#0B0E14]/55 to-[#0B0E14]/35" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-[1320px] flex-col justify-between px-6 py-8 lg:px-12">
        {/* Top utility row */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 36 36" className="h-8 w-8 shrink-0" aria-hidden="true">
              <polygon
                points="18,3 31,30 23,30 18,19 13,30 5,30"
                fill="#F59E0B"
                stroke="#FDE68A"
                strokeWidth="1.5"
              />
              <circle cx="18" cy="12" r="2.2" fill="#0B0E14" />
            </svg>
            <span className="font-display text-xl font-bold tracking-wider text-slate-100 whitespace-nowrap">
              AI 尖塔 · Protocol Ascent
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onOpenCompendium}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-amber-400" />
              角色 / 技能 / 道具图鉴
              <span className="font-mono-num text-xs text-slate-400">
                ({progress.seenCharacters.length + (progress.seenSkills?.length ?? 0) + (progress.seenItems?.length ?? 0)}/59)
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenGallery}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImageIcon className="h-4 w-4 text-sky-400" />
              CG 图鉴
              <span className="font-mono-num text-xs text-slate-400">
                ({progress.seenCgs.length}/7)
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenRecollection}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="h-4 w-4 text-purple-400" />
              结局回想
              <span className="font-mono-num text-xs text-slate-400">
                ({progress.completedEndings.length}/3)
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? '取消静音' : '静音'}
              title={muted ? '开启背景音乐与音效 (M)' : '静音背景音乐与音效 (M)'}
              className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 p-2 text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-amber-300" />}
            </button>
          </div>
        </div>

        {/* Main 2-column stage */}
        <div className="my-6 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          {/* Left: Title Lockup, Story Hook, Difficulty & CTAs */}
          <div className="flex flex-col gap-6 lg:col-span-6">
            <div>
              <h1 className="font-display text-3xl font-bold leading-snug tracking-normal text-white sm:text-5xl sm:leading-tight text-balance">
                清剿暴乱智能体，接受终局算力检验
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300">
                部分人工智能突然失控暴走。你将从城市废墟底层出发，在卡牌对决中集结来自各路 AI 娘的专属 Skill 卡片，历经休息、交易与奇遇抉择，迎战考官梁武锋——或揭开隐藏在暗网协议背后的真相。
              </p>
            </div>

            {/* Character Selection Tabs */}
            <div>
              <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-slate-400">
                <span>选择出战角色</span>
                <span>已解锁 {progress.unlockedClasses.length} / 3</span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {CLASS_ORDER.map((cid) => {
                  const def = PLAYER_CLASSES[cid];
                  const unlocked = progress.unlockedClasses.includes(cid);
                  const active = selectedClass === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onSelectClass(cid)}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? 'border-amber-400 bg-slate-800/95 shadow-lg shadow-amber-500/10'
                          : unlocked
                            ? 'border-slate-700/80 bg-slate-900/75 hover:border-slate-500'
                            : 'border-slate-800 bg-slate-950/60 opacity-60 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-bold text-slate-100 whitespace-nowrap">{def.name}</span>
                        {!unlocked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
                      </div>
                      <span className="mt-1 text-xs text-slate-400">
                        {unlocked ? def.title : def.unlockHint}
                      </span>
                      <div className="mt-2.5 flex items-center gap-3 text-xs font-mono-num text-slate-300">
                        <span>生命 {def.maxHp}</span>
                        <span>攻击 {def.baseAtk}</span>
                        <span>护盾 {def.baseShield}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Difficulty & Primary Actions */}
            <div className="flex flex-col gap-4 border-t border-slate-800/80 pt-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-medium text-slate-300">行动难度：</span>
                <div className="inline-flex rounded-lg border border-slate-700 bg-slate-900 p-1">
                  <button
                    type="button"
                    onClick={() => onSelectDifficulty('normal')}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      difficulty === 'normal'
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    标准模式
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectDifficulty('hard')}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      difficulty === 'hard'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    困难模式（敌方强化）
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  data-start="true"
                  onClick={onStartNew}
                  className="flex items-center gap-2.5 rounded-xl bg-amber-500 px-7 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition-transform hover:-translate-y-0.5 hover:bg-amber-400 whitespace-nowrap"
                >
                  <Play className="h-5 w-5 fill-current" />
                  开始清剿任务
                </button>

                {savedRun && (
                  <button
                    type="button"
                    onClick={onContinueRun}
                    className="flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/50 px-5 py-3.5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-emerald-900/60 whitespace-nowrap"
                  >
                    <RotateCcw className="h-4 w-4" />
                    继续存档（第 {savedRun.currentFloor} 层 · 第 {savedRun.currentStep} 步）
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right: Selected Character Portrait Showcase */}
          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 p-6 backdrop-blur-xs">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedClass}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="grid grid-cols-1 items-center gap-6 sm:grid-cols-12"
                >
                  <div className="sm:col-span-6">
                    <div className="aspect-[3/4] w-full overflow-hidden rounded-xl border border-slate-700/60 bg-gradient-to-b from-slate-800/80 to-slate-950 p-3">
                      <SpriteImage
                        src={activeDef.portrait}
                        alt={activeDef.name}
                        removeSolidBg={true}
                        className="h-full w-full drop-shadow-[0_12px_24px_rgba(0,0,0,0.65)]"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-4 sm:col-span-6">
                    <div>
                      <div className="text-xs font-medium text-amber-400">{activeDef.title}</div>
                      <h2 className="mt-1 font-display text-2xl font-bold text-white">
                        {activeDef.name}
                      </h2>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-300">
                      {activeDef.description}
                    </p>
                    <div className="space-y-2.5 border-t border-slate-800 pt-4 text-sm font-mono-num">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-400">
                          <Heart className="h-4 w-4 text-rose-400" /> 初始生命
                        </span>
                        <span className="font-bold text-rose-300">{activeDef.maxHp}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-400">
                          <Sword className="h-4 w-4 text-amber-400" /> 基础攻击
                        </span>
                        <span className="font-bold text-amber-300">{activeDef.baseAtk}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-slate-400">
                          <Shield className="h-4 w-4 text-sky-400" /> 初始护盾
                        </span>
                        <span className="font-bold text-sky-300">{activeDef.baseShield}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Clean single-line bottom control hint */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/70 pt-4 text-xs text-slate-400">
          <span>操作提示：Enter / Space 快速开始 · 战斗中点击手牌与 AI 娘主动 Skill 卡片即可出击 · 本地自动存档支持离线游玩</span>
          <span className="font-mono-num">
            已达成结局：{progress.completedEndings.length} / 3 · 总通关次数：{progress.totalClears}
          </span>
        </div>
      </div>
    </div>
  );
};
