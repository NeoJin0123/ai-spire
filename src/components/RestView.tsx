import React from 'react';
import { Heart, Package, Sparkles, ArrowRight } from 'lucide-react';
import { ITEMS } from '../data/cardsAndItems';
import { CG_CATALOG } from '../data/events';
import { RestSession, RunSaveState } from '../types/game';
import { SkillCard } from './SkillCard';

interface RestViewProps {
  run: RunSaveState;
  rest: RestSession;
  onPickOption: (option: 'heal' | 'item' | 'skill') => void;
  onLeave: () => void;
}

export const RestView: React.FC<RestViewProps> = ({
  run,
  rest,
  onPickOption,
  onLeave,
}) => {
  const cg = CG_CATALOG[rest.cgId];
  const healAmount = Math.max(18, Math.round(run.maxHp * 0.35));
  const finished = rest.picksRemaining <= 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-7">
            <img
              src={cg.path}
              alt={cg.title}
              className="h-full max-h-[380px] w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-between p-6 md:col-span-5">
            <div>
              <div className="text-xs font-semibold text-emerald-400">
                休息节点 · 剩余可选次数：{rest.picksRemaining}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">{rest.title}</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-300">
                {rest.narrative}
              </p>
            </div>
            {rest.sceneId === 'ernie-hospital' && (
              <div className="mt-4 rounded-lg border border-sky-500/40 bg-sky-950/50 p-3 text-xs text-sky-200">
                稀有事件【文心一言的病房】：本次休息可额外多选择 1 次奖励（共 2 项）！
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          disabled={finished || rest.pickedOptions.includes('heal')}
          onClick={() => onPickOption('heal')}
          className="flex flex-col justify-between rounded-xl border border-rose-500/40 bg-slate-900 p-5 text-left transition-colors hover:border-rose-400 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
        >
          <div>
            <Heart className="h-6 w-6 text-rose-400" />
            <h3 className="mt-3 font-bold text-white">恢复生命值</h3>
            <p className="mt-1 text-xs text-slate-300">
              回复 {healAmount} 点生命值（当前 {run.hp}/{run.maxHp}）。
            </p>
          </div>
          <span className="mt-4 text-xs font-semibold text-rose-300">
            {rest.pickedOptions.includes('heal') ? '已选择' : '选择此项'}
          </span>
        </button>

        <button
          type="button"
          disabled={finished || rest.pickedOptions.includes('item')}
          onClick={() => onPickOption('item')}
          className="flex flex-col justify-between rounded-xl border border-sky-500/40 bg-slate-900 p-5 text-left transition-colors hover:border-sky-400 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
        >
          <div>
            <Package className="h-6 w-6 text-sky-400" />
            <h3 className="mt-3 font-bold text-white">
              获得道具：{ITEMS[rest.randomItemOffer].name}
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              {ITEMS[rest.randomItemOffer].description}
            </p>
          </div>
          <span className="mt-4 text-xs font-semibold text-sky-300">
            {rest.pickedOptions.includes('item') ? '已选择' : '选择此项'}
          </span>
        </button>

        <button
          type="button"
          disabled={finished || rest.pickedOptions.includes('skill')}
          onClick={() => onPickOption('skill')}
          className="flex flex-col justify-between rounded-xl border border-amber-500/40 bg-slate-900 p-5 text-left transition-colors hover:border-amber-400 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
        >
          <div>
            <div className="flex items-center gap-2 text-amber-400">
              <Sparkles className="h-5 w-5" />
              <span className="text-sm font-bold text-white">获得随机 Skill</span>
            </div>
            <div className="mt-3 flex justify-center">
              <SkillCard skill={rest.randomSkillOffer} compact />
            </div>
          </div>
          <span className="mt-3 text-xs font-semibold text-amber-300">
            {rest.pickedOptions.includes('skill') ? '已选择' : '选择此项'}
          </span>
        </button>
      </div>

      {finished && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onLeave}
            className="flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            整备完毕，继续前进
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
};
