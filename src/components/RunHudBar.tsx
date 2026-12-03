import React from 'react';
import {
  BookOpen,
  Coins,
  Heart,
  Home,
  Image as ImageIcon,
  Layers,
  Save,
  Shield,
  Sword,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PLAYER_CLASSES } from '../data/characters';
import { GlobalProgressSave, RunSaveState } from '../types/game';

interface RunHudBarProps {
  run: RunSaveState;
  progress: GlobalProgressSave;
  muted: boolean;
  saveFlash: boolean;
  onToggleMute: () => void;
  onManualSave: () => void;
  onOpenDeckAndSkills: () => void;
  onOpenCompendium: () => void;
  onOpenGallery: () => void;
  onReturnToTitle: () => void;
}

export const RunHudBar: React.FC<RunHudBarProps> = ({
  run,
  progress,
  muted,
  saveFlash,
  onToggleMute,
  onManualSave,
  onOpenDeckAndSkills,
  onOpenCompendium,
  onOpenGallery,
  onReturnToTitle,
}) => {
  const cls = PLAYER_CLASSES[run.playerClass];

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-4 border-b border-slate-800 bg-[#0D111A]/95 px-4 text-xs text-slate-200 lg:px-8">
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 font-bold text-white whitespace-nowrap">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: cls.accent }}
          />
          <span>{cls.name}</span>
          <span className="text-slate-500 font-normal">
            ({run.difficulty === 'hard' ? '困难' : '标准'})
          </span>
        </div>

        <div className="flex items-center gap-4 font-mono-num">
          <span className="flex items-center gap-1 text-rose-300 font-semibold">
            <Heart className="h-3.5 w-3.5 text-rose-400" />
            {run.hp}/{run.maxHp}
          </span>
          <span className="flex items-center gap-1 text-amber-300 font-semibold">
            <Sword className="h-3.5 w-3.5 text-amber-400" />
            攻击 {run.atk}
          </span>
          <span className="flex items-center gap-1 text-sky-300 font-semibold">
            <Shield className="h-3.5 w-3.5 text-sky-400" />
            初始盾 {run.shield}
          </span>
          <span className="flex items-center gap-1 text-amber-200 font-semibold">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            {run.gold}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDeckAndSkills}
          aria-label={`查看牌组(${run.deck.length})、Skill(${run.skills.length})与道具(${run.items.length})`}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 hover:border-amber-400/60 whitespace-nowrap"
        >
          <Layers className="h-3.5 w-3.5 text-amber-400" />
          牌组({run.deck.length}) · Skill({run.skills.length}) · 道具({run.items.length})
        </button>

        <button
          type="button"
          onClick={onOpenCompendium}
          aria-label="打开角色与敌人图鉴"
          className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 hover:border-slate-500 whitespace-nowrap"
        >
          <BookOpen className="h-3.5 w-3.5 text-amber-400" />
          图鉴({progress.seenCharacters.length + (progress.seenSkills?.length ?? 0) + (progress.seenItems?.length ?? 0)})
        </button>

        <button
          type="button"
          onClick={onOpenGallery}
          aria-label="打开 CG 图鉴"
          className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 hover:border-slate-500 whitespace-nowrap"
        >
          <ImageIcon className="h-3.5 w-3.5 text-sky-400" />
          CG({progress.seenCgs.length})
        </button>

        <button
          type="button"
          onClick={onManualSave}
          aria-label="手动保存进度"
          className="flex items-center gap-1.5 rounded-lg border border-emerald-700/70 bg-emerald-950/50 px-3 py-1.5 text-emerald-200 hover:bg-emerald-900/60 whitespace-nowrap"
        >
          <Save className="h-3.5 w-3.5" />
          {saveFlash ? '已存档' : '存档'}
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? '取消静音' : '静音'}
          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onReturnToTitle}
          aria-label="返回标题"
          className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
        >
          <Home className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
