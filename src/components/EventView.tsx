import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Package, Sparkles } from 'lucide-react';
import { ITEMS } from '../data/cardsAndItems';
import { AI_GIRLS } from '../data/characters';
import { EventSession } from '../types/game';
import { SkillCard } from './SkillCard';

interface EventViewProps {
  event: EventSession;
  onSelectChoice: (choiceId: string) => void;
  onLeave: () => void;
}

export const EventView: React.FC<EventViewProps> = ({
  event,
  onSelectChoice,
  onLeave,
}) => {
  const aiIds =
    event.guestAis && event.guestAis.length > 0 ? event.guestAis : [event.guestAi];
  const guests = aiIds.map((id) => AI_GIRLS[id]);
  const isMulti = guests.length > 1;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/95 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Guest AI Girl Portrait Showcase (single or fanned multi-portrait spread) */}
          <div
            className={`flex flex-col justify-center bg-slate-950 p-4 sm:p-5 ${
              isMulti ? 'md:col-span-6' : 'md:col-span-5'
            }`}
          >
            {guests.length === 1 ? (
              <>
                <div
                  className="aspect-[3/4] w-full overflow-hidden rounded-xl border bg-black"
                  style={{ borderColor: `${guests[0].accent}66` }}
                >
                  <img
                    src={guests[0].portrait}
                    alt={guests[0].name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="mt-3 text-center">
                  <div className="font-bold text-white">{guests[0].name}</div>
                  <div className="text-xs text-amber-400">{guests[0].title}</div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <div
                  className={`grid items-end gap-3 ${
                    guests.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
                  }`}
                >
                  {guests.map((ai, idx) => {
                    const fanClass =
                      guests.length === 2
                        ? idx === 0
                          ? 'sm:-rotate-1 sm:translate-y-1'
                          : 'sm:rotate-1 sm:-translate-y-1'
                        : idx === 0
                          ? 'sm:-rotate-2 sm:translate-y-1'
                          : idx === 1
                            ? 'z-10 sm:-translate-y-2'
                            : 'sm:rotate-2 sm:translate-y-1';

                    return (
                      <motion.div
                        key={ai.id}
                        initial={{ opacity: 0, y: 16, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{
                          duration: 0.3,
                          delay: idx * 0.08,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`flex flex-col overflow-hidden rounded-xl border bg-slate-900/90 shadow-lg transition-transform ${fanClass}`}
                        style={{
                          borderColor: `${ai.accent}88`,
                          boxShadow: `0 10px 24px -10px ${ai.accent}55`,
                        }}
                      >
                        <div className="aspect-[3/4] w-full overflow-hidden bg-black">
                          <img
                            src={ai.portrait}
                            alt={ai.name}
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <div className="border-t border-slate-800 px-2 py-2 text-center">
                          <div className="truncate text-xs font-bold text-white">
                            {ai.name}
                          </div>
                          <div className="truncate text-[10px] text-amber-400">
                            {ai.title}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Narrative & Choices */}
          <div
            className={`flex flex-col justify-between p-6 ${
              isMulti ? 'md:col-span-6' : 'md:col-span-7'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
                <Sparkles className="h-4 w-4" />
                <span>奇遇事件</span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {event.title}
              </h2>
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-200">
                {event.resolvedText ?? event.narrative}
              </p>

              {/* Explicit reward notifications for random Skill / Item gains */}
              <AnimatePresence>
                {event.resolvedText !== null && (event.grantedSkill || event.grantedItem) && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-5 space-y-3 rounded-xl border border-amber-500/40 bg-slate-950/80 p-4"
                  >
                    {event.grantedSkill && (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                          <Sparkles className="h-4 w-4 text-amber-400" />
                          <span>
                            获得 AI 娘 Skill：【{event.grantedSkill.ownerName} · {event.grantedSkill.name}】
                          </span>
                        </div>
                        <SkillCard skill={event.grantedSkill} compact />
                      </div>
                    )}

                    {event.grantedItem && (
                      <div className="flex items-start gap-3 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs">
                        <Package className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <div>
                          <div className="font-bold text-emerald-200">
                            获得战术道具：【{ITEMS[event.grantedItem].name}】
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-300">
                            {ITEMS[event.grantedItem].description}
                          </div>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-col gap-3 border-t border-slate-800 pt-5">
              {event.resolvedText === null ? (
                event.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectChoice(ch.id)}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-colors cursor-pointer ${
                      ch.specialRoute
                        ? 'border-amber-500/60 bg-amber-950/30 hover:border-amber-400 hover:bg-amber-950/50'
                        : 'border-slate-700 bg-slate-800/70 hover:border-sky-400 hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-sm font-bold text-white">{ch.label}</span>
                    <span className="mt-1 text-xs text-slate-300">{ch.hint}</span>
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  onClick={onLeave}
                  className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  继续攀登尖塔
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
