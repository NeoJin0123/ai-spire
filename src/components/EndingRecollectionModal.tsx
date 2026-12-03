import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Film, Lock, Play, X } from 'lucide-react';
import { CG_CATALOG, ENDINGS } from '../data/events';
import { EndingRoute, GlobalProgressSave } from '../types/game';
import { EndingTheater } from './EndingTheater';

interface EndingRecollectionModalProps {
  progress: GlobalProgressSave;
  onClose: () => void;
  onReplayEnd?: () => void;
}

const ROUTES: EndingRoute[] = ['ending1', 'ending2', 'ending3'];

export const EndingRecollectionModal: React.FC<EndingRecollectionModalProps> = ({
  progress,
  onClose,
  onReplayEnd,
}) => {
  const [replayingRoute, setReplayingRoute] = useState<EndingRoute | null>(null);

  if (replayingRoute) {
    return (
      <EndingTheater
        route={replayingRoute}
        skipLabel="结束回想"
        onComplete={() => {
          setReplayingRoute(null);
          onReplayEnd?.();
        }}
      />
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        role="dialog"
        aria-label="结局回想"
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#101520] text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Film className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-xl font-bold text-white">结局回想</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              已解锁 {progress.completedEndings.length} / {ROUTES.length} 条结局路线（点击已解锁结局即可完整回想演出）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭结局回想"
            className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 overflow-y-auto p-6 md:grid-cols-3">
          {ROUTES.map((route) => {
            const unlocked = progress.completedEndings.includes(route);
            const ed = ENDINGS[route];
            const cg = CG_CATALOG[ed.cgId];

            return (
              <div
                key={route}
                className={`flex flex-col overflow-hidden rounded-xl border ${
                  unlocked
                    ? 'border-slate-700 bg-slate-900/95'
                    : 'border-slate-800 bg-slate-950/80 opacity-70'
                }`}
              >
                <div className="aspect-video w-full overflow-hidden bg-black">
                  {unlocked ? (
                    <img src={cg.path} alt={ed.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-600">
                      <Lock className="h-7 w-7" />
                      <span className="text-xs">未解锁结局</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="text-xs font-semibold text-amber-400">
                      {unlocked ? ed.subtitle : '通关对应路线后解锁'}
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-white">
                      {unlocked ? ed.title : '？？？'}
                    </h3>
                  </div>

                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setReplayingRoute(route)}
                    className={`mt-4 flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
                      unlocked
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                        : 'bg-slate-900 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        播放结局回想
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        尚未达成
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>
    </motion.div>
  );
};
