import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Lock, X } from 'lucide-react';
import { CG_CATALOG } from '../data/events';
import { CgId, GlobalProgressSave } from '../types/game';

interface GalleryModalProps {
  progress: GlobalProgressSave;
  onClose: () => void;
}

const CG_LIST = Object.values(CG_CATALOG);

export const GalleryModal: React.FC<GalleryModalProps> = ({ progress, onClose }) => {
  const [activeCg, setActiveCg] = useState<CgId | null>(null);
  const fullCg = activeCg ? CG_CATALOG[activeCg] : null;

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
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#101520] text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white">CG 图鉴</h2>
            <p className="text-xs text-slate-400">
              已解锁 {progress.seenCgs.length} / {CG_LIST.length} 张剧情插画（点击已解锁 CG 可放大鉴赏）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭 CG 图鉴"
            className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 overflow-y-auto p-6 sm:grid-cols-2 lg:grid-cols-3">
          {CG_LIST.map((cg) => {
            const seen = progress.seenCgs.includes(cg.id);
            return (
              <button
                key={cg.id}
                type="button"
                disabled={!seen}
                onClick={() => setActiveCg(cg.id)}
                className={`flex flex-col overflow-hidden rounded-xl border text-left transition-transform ${
                  seen
                    ? 'border-slate-700 bg-slate-900 hover:-translate-y-0.5 hover:border-amber-400 cursor-pointer'
                    : 'border-slate-800 bg-slate-950 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="h-44 w-full shrink-0 overflow-hidden bg-slate-950">
                  {seen ? (
                    <img src={cg.path} alt={cg.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-600">
                      <Lock className="h-6 w-6" />
                      <span className="text-xs">未解锁场景</span>
                    </div>
                  )}
                </div>
                <div className="p-3.5">
                  <div className="text-xs text-sky-400">{seen ? cg.subtitle : '未知场景'}</div>
                  <div className="mt-0.5 font-bold text-white">{seen ? cg.title : '？？？'}</div>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">
                    {seen ? cg.description : '触发对应休息区、商店或结局后解锁此 CG。'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </motion.div>

      <AnimatePresence>
        {fullCg && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/95 p-6"
            onClick={() => setActiveCg(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-950"
              onClick={(e) => e.stopPropagation()}
            >
              <img src={fullCg.path} alt={fullCg.title} className="max-h-[72vh] w-full object-contain" />
              <div className="flex items-center justify-between gap-4 border-t border-slate-800 px-6 py-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-white">{fullCg.title}</h3>
                  <p className="mt-1 text-sm text-slate-300">{fullCg.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCg(null)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800 shrink-0 cursor-pointer"
                >
                  返回图鉴
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
