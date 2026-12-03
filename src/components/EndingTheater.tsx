import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FastForward, Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { ENDING_SCRIPTS, EndingBgMode } from '../data/endingScripts';
import { CG_CATALOG, ENDINGS } from '../data/events';
import { computeCgPanLayout } from '../game/cgMotion';
import { EndingRoute } from '../types/game';
import { soundFx } from '../utils/audio';

interface EndingTheaterProps {
  route: EndingRoute;
  onComplete: () => void;
  skipLabel?: string;
}

const BG_IMAGE_MAP: Partial<Record<EndingBgMode, string>> = {
  'floor-1-5': '/assets/game/assets/backgrounds/background-floor-1-5.webp',
  'floor-6-standard': '/assets/game/assets/backgrounds/background-floor-6-standard.webp',
};

export const EndingTheater: React.FC<EndingTheaterProps> = ({
  route,
  onComplete,
  skipLabel = '跳过演出',
}) => {
  const script = ENDING_SCRIPTS[route];
  const endingMeta = ENDINGS[route];
  const cgMeta = CG_CATALOG[endingMeta.cgId];

  const [beatIndex, setBeatIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [muted, setMuted] = useState(soundFx.muted);

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const [cgNatural, setCgNatural] = useState<{ w: number; h: number }>({ w: 1600, h: 900 });
  const [cgOffset, setCgOffset] = useState<{ x: number; y: number } | null>(null);

  const cgStartTimeRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const beat = script[beatIndex] ?? script[script.length - 1];
  const fullText = beat.text;
  const isTypingDone = typedCount >= fullText.length;

  // Ensure appropriate ending BGM plays during theater / recollection
  useEffect(() => {
    soundFx.setBgm(route);
  }, [route]);

  // Reset on route change
  useEffect(() => {
    setBeatIndex(0);
    setTypedCount(0);
    setAutoPlay(false);
  }, [route]);

  // Track viewport resize cleanly
  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Typewriter reveal for current line
  useEffect(() => {
    setTypedCount(0);
  }, [beatIndex, route]);

  useEffect(() => {
    if (typedCount >= fullText.length) return;
    const timer = window.setTimeout(() => {
      setTypedCount((c) => Math.min(fullText.length, c + 1));
    }, 26);
    return () => window.clearTimeout(timer);
  }, [typedCount, fullText]);

  // Auto-advance timer when Auto mode is enabled
  useEffect(() => {
    if (!autoPlay || !isTypingDone) return;
    const timer = window.setTimeout(() => {
      if (beatIndex + 1 < script.length) {
        setBeatIndex((i) => i + 1);
      } else {
        onComplete();
      }
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [autoPlay, isTypingDone, beatIndex, script.length, onComplete]);

  // Compute exact CG pan layout (top-right aligned at fade-in, bottom-left -> top-right gentle motion)
  const cgLayout = useMemo(
    () =>
      computeCgPanLayout({
        viewportW: viewport.w,
        viewportH: viewport.h,
        naturalW: cgNatural.w,
        naturalH: cgNatural.h,
        overscan: 1.12,
        speedPxPerSec: 11,
      }),
    [viewport.w, viewport.h, cgNatural.w, cgNatural.h]
  );

  // Animate CG position smoothly while bg === 'cg'
  const showCg = beat.bg === 'cg';
  useEffect(() => {
    if (!showCg) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      cgStartTimeRef.current = null;
      setCgOffset(null);
      return;
    }

    cgStartTimeRef.current = null;
    setCgOffset({ x: cgLayout.startX, y: cgLayout.startY });

    const step = (ts: number) => {
      if (cgStartTimeRef.current === null) {
        cgStartTimeRef.current = ts;
      }
      const elapsed = ts - cgStartTimeRef.current;
      const progress = Math.min(1, elapsed / cgLayout.durationMs);
      // Smooth linear/gentle easeOutQuad near edge contact
      const eased = 1 - Math.pow(1 - progress, 1.35);
      const x = cgLayout.startX + (cgLayout.endX - cgLayout.startX) * eased;
      const y = cgLayout.startY + (cgLayout.endY - cgLayout.startY) * eased;
      setCgOffset({ x, y });

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [showCg, cgLayout]);

  const handleAdvance = useCallback(() => {
    if (!isTypingDone) {
      setTypedCount(fullText.length);
      return;
    }
    if (beatIndex + 1 < script.length) {
      setBeatIndex((i) => i + 1);
    } else {
      onComplete();
    }
  }, [isTypingDone, fullText.length, beatIndex, script.length, onComplete]);

  // Keyboard Space / Enter advance
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAdvance]);

  const sceneBgUrl = BG_IMAGE_MAP[beat.bg];
  const currentCgPos = cgOffset ?? { x: cgLayout.startX, y: cgLayout.startY };

  return (
    <div
      data-testid="ending-theater"
      data-ending-route={route}
      data-ending-bg={beat.bg}
      onClick={handleAdvance}
      className="fixed inset-0 z-50 select-none overflow-hidden bg-black text-slate-100 cursor-pointer"
    >
      {/* Layer 1: Black or Combat Stage Background */}
      <AnimatePresence mode="sync">
        {sceneBgUrl && (
          <motion.img
            key={beat.bg}
            src={sceneBgUrl}
            alt="结局场景背景"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.92 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.75, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        )}
      </AnimatePresence>

      {/* Layer 2: Full-screen Ending CG with Top-Right Fade-in & Slow Bottom-Left -> Top-Right Pan */}
      <AnimatePresence>
        {showCg && (
          <motion.div
            key="ending-cg-layer"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.95, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <img
              src={cgMeta.path}
              alt={cgMeta.title}
              data-testid="ending-cg-image"
              onLoad={(e) => {
                const img = e.currentTarget;
                if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                  setCgNatural({ w: img.naturalWidth, h: img.naturalHeight });
                }
              }}
              style={{
                width: `${cgLayout.cgW}px`,
                height: `${cgLayout.cgH}px`,
                maxWidth: 'none',
                maxHeight: 'none',
                transform: `translate3d(${currentCgPos.x}px, ${currentCgPos.y}px, 0)`,
              }}
              className="absolute left-0 top-0 will-change-transform"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle Bottom Legibility Scrim */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/92 via-black/55 to-transparent" />

      {/* Top Controls Bar */}
      <div
        className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-5 py-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-lg border border-white/15 bg-black/65 px-3.5 py-1.5 text-xs backdrop-blur-sm">
          <span className="font-bold text-amber-300">{endingMeta.title}</span>
          <span className="ml-2.5 font-mono-num text-slate-300">
            {beatIndex + 1} / {script.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundFx.muted = !soundFx.muted;
              setMuted(soundFx.muted);
            }}
            aria-label={muted ? '取消静音' : '静音'}
            className="rounded-lg border border-white/15 bg-black/70 p-2 text-slate-200 transition-colors hover:border-amber-400/60 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            aria-pressed={autoPlay}
            className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              autoPlay
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-white/20 bg-black/70 text-slate-100 hover:border-amber-400/70'
            }`}
          >
            {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            AUTO
          </button>

          <button
            type="button"
            onClick={onComplete}
            className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-black/70 px-3.5 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:border-rose-400 hover:text-white cursor-pointer"
          >
            <FastForward className="h-3.5 w-3.5" />
            {skipLabel}
          </button>
        </div>
      </div>

      {/* Character Speaking Portrait */}
      <AnimatePresence mode="wait">
        {beat.portrait && (
          <motion.div
            key={`${beat.speaker}-${beat.portrait}`}
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute inset-x-0 bottom-36 z-10 flex justify-center px-4 sm:bottom-40"
          >
            <img
              src={beat.portrait}
              alt={beat.speaker ?? '角色立绘'}
              className="max-h-[56vh] w-auto rounded-2xl border border-white/15 object-contain shadow-[0_18px_48px_rgba(0,0,0,0.85)]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Galgame Dialogue Box */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 mx-auto max-w-4xl px-4 pb-6 sm:px-6 sm:pb-8">
        <motion.div
          key={beat.id}
          initial={{ opacity: 0.88, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="rounded-2xl border border-slate-600/60 bg-[#0B0F18]/92 px-6 py-5 shadow-2xl backdrop-blur-md sm:px-8 sm:py-6"
        >
          {beat.speaker && (
            <div className="mb-2 inline-flex items-center rounded-md border border-amber-400/50 bg-amber-500/15 px-3 py-0.5 text-xs font-bold tracking-wide text-amber-300">
              {beat.speaker}
            </div>
          )}

          <p className="min-h-[3.5rem] text-base leading-relaxed text-slate-100 sm:text-lg">
            {fullText.slice(0, typedCount)}
            {!isTypingDone && (
              <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-amber-400 align-middle" />
            )}
          </p>

          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
            <span>{autoPlay ? '自动推进中…' : '点击屏幕任意位置或按 Space 继续'}</span>
            <span className="font-mono-num text-amber-300">
              {beatIndex + 1 === script.length && isTypingDone
                ? skipLabel === '结束回想'
                  ? '结束回想 ▸'
                  : '进入结算 ▸'
                : '下一句 ▸'}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
