import React from 'react';
import { SkillDef } from '../types/game';
import { SpriteImage } from './SpriteImage';

interface SkillCardProps {
  skill: SkillDef;
  cooldownRemaining?: number;
  canActivate?: boolean;
  onActivate?: () => void;
  compact?: boolean;
}

export const SkillCard: React.FC<SkillCardProps> = ({
  skill,
  cooldownRemaining = 0,
  canActivate = false,
  onActivate,
  compact = false,
}) => {
  const isActive = skill.kind === 'active';
  const disabled = !isActive || !canActivate || cooldownRemaining > 0;

  const content = (
    <div
      className={`relative flex flex-col justify-between rounded-lg border text-left transition-transform duration-150 ${
        compact ? 'w-36 p-2' : 'w-44 p-2.5'
      } ${
        isActive
          ? canActivate && cooldownRemaining === 0
            ? 'border-amber-400/80 bg-[#F4EFE6] text-slate-900 shadow-md hover:-translate-y-1 cursor-pointer'
            : 'border-slate-400/50 bg-[#E6E0D4] text-slate-800 opacity-80'
          : 'border-slate-500/40 bg-[#1B2230] text-slate-100'
      }`}
      style={{
        borderTopWidth: '3px',
        borderTopColor: skill.accent,
      }}
    >
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium">
            <span
              className={
                isActive
                  ? 'text-amber-800 font-semibold'
                  : 'text-emerald-300 font-semibold'
              }
            >
              {isActive ? '主动' : '被动'}
            </span>
            <span className={isActive ? 'text-slate-500' : 'text-slate-400'}>·</span>
            <span className={`truncate ${isActive ? 'text-slate-600' : 'text-slate-300'}`}>
              {skill.ownerName}
            </span>
          </div>
          <div className="mt-0.5 truncate text-xs font-bold leading-tight">
            {skill.name}
          </div>
        </div>

        <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-black/10 p-0.5">
          <SpriteImage
            src={skill.chibi}
            alt={`${skill.ownerName} Q版`}
            className="h-full w-full"
          />
        </div>
      </div>

      <p
        className={`mt-1.5 text-[11px] leading-snug ${
          isActive ? 'text-slate-700' : 'text-slate-300'
        }`}
      >
        {skill.description}
      </p>

      <div className="mt-2 flex items-center justify-between border-t border-current/10 pt-1 text-[10px] font-mono-num">
        {isActive ? (
          <>
            <span className="font-semibold text-amber-900">能耗 {skill.cost}</span>
            <span className="text-slate-600">
              {cooldownRemaining > 0 ? `冷却 ${cooldownRemaining} 回合` : `CD ${skill.cooldown}`}
            </span>
          </>
        ) : (
          <span className="text-emerald-300">常驻生效</span>
        )}
      </div>
    </div>
  );

  if (isActive && onActivate) {
    return (
      <button
        type="button"
        onClick={onActivate}
        disabled={disabled}
        aria-label={`发动技能 ${skill.name}`}
        className="focus-visible:outline-2 focus-visible:outline-amber-400 disabled:cursor-not-allowed"
      >
        {content}
      </button>
    );
  }

  return content;
};
