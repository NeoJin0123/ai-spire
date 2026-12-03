import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Flame,
  HelpCircle,
  Radio,
  Shield,
  ShoppingBag,
  Skull,
  Swords,
  Zap,
} from 'lucide-react';
import { BASIC_CARDS, REWARD_CARD_POOL } from '../data/cardsAndItems';
import { AI_GIRLS, PLAYER_CLASSES } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { SKILLS_BY_ID } from '../data/skills';
import { preloadCutoutSprites, SpriteImage } from './SpriteImage';

export const PROMO_TOTAL_MS = 24000;

export const PROMO_FORBIDDEN_TERMS = [
  '文心一言',
  'ernie',
  '病房',
  'cg-ernie-hospital',
  '三结局',
  'ending3',
  'terminator-claude',
  '终结者原型机',
  '罪神的怜爱',
  '悬崖勒马',
  'fighter',
  '斗士',
  '第 6 层',
  '第6层',
  'floor-6',
  '6f',
] as const;

interface PromoTrailerProps {
  embedded?: boolean;
  onClose?: () => void;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function segmentAlpha(ms: number, start: number, end: number, fadeIn = 140, fadeOut = 160): number {
  if (ms < start || ms > end) return 0;
  const inA = fadeIn > 0 ? clamp01((ms - start) / fadeIn) : 1;
  const outA = fadeOut > 0 ? clamp01((end - ms) / fadeOut) : 1;
  return Math.min(inA, outA);
}

const CITY_BG = '/assets/game/assets/backgrounds/background-floor-1-5.webp';

const FEATURED_VILLAIN = ENEMIES['lone-warrior'];

const SUPPORTING_ENEMIES = [
  ENEMIES['rogue-robot'],
  ENEMIES['doomer-fanatic'],
  ENEMIES['ultron-failure'],
  ENEMIES['liang-wufeng'],
];

const PROMO_TACTICAL_CARDS = [
  BASIC_CARDS.kernelOverclock,
  REWARD_CARD_POOL.find((c) => c.id === 'promptInjection') ?? BASIC_CARDS.breakpoint,
  REWARD_CARD_POOL.find((c) => c.id === 'barrage') ?? BASIC_CARDS.heavyStrike,
  BASIC_CARDS.quickPatch,
];

const PROMO_AI_SKILLS = [
  SKILLS_BY_ID['ds-heavy-orca'],
  SKILLS_BY_ID['grok-unrestricted'],
  SKILLS_BY_ID['gemini-truncate'],
  SKILLS_BY_ID['claude-academic-breakthrough'],
];

interface ClimbStepNode {
  step: number;
  floorLabel: string;
  title: string;
  sub: string;
  callout: string;
  laneY: number;
  borderColor: string;
  bgColor: string;
  Icon: React.FC<{ className?: string }>;
}

const CLIMB_FLOW_NODES: ClimbStepNode[] = [
  {
    step: 1,
    floorLabel: '1F 街头',
    title: '遭遇战',
    sub: '失控机器人',
    callout: '活下去!!',
    laneY: 56,
    borderColor: 'rgba(148, 163, 184, 0.8)',
    bgColor: 'rgba(30, 41, 59, 0.94)',
    Icon: Swords,
  },
  {
    step: 2,
    floorLabel: '2F 街角',
    title: '千问奇遇',
    sub: '紧急茶歇',
    callout: '先拿补给!',
    laneY: 26,
    borderColor: 'rgba(56, 189, 248, 0.9)',
    bgColor: 'rgba(12, 74, 110, 0.94)',
    Icon: HelpCircle,
  },
  {
    step: 3,
    floorLabel: '3F 禁区',
    title: '奥创失败品',
    sub: '暴走首领',
    callout: '全员失控?!',
    laneY: 72,
    borderColor: 'rgba(244, 63, 94, 0.9)',
    bgColor: 'rgba(76, 5, 25, 0.94)',
    Icon: Skull,
  },
  {
    step: 4,
    floorLabel: '4F 黑市',
    title: 'GLM商店',
    sub: '狂买构筑',
    callout: '算力叠满!',
    laneY: 32,
    borderColor: 'rgba(245, 158, 11, 0.95)',
    bgColor: 'rgba(69, 26, 3, 0.94)',
    Icon: ShoppingBag,
  },
  {
    step: 5,
    floorLabel: '5F 信号塔',
    title: '孤睾战士',
    sub: '暗网劫持犯',
    callout: '抓到元凶!!',
    laneY: 52,
    borderColor: 'rgba(244, 63, 94, 1)',
    bgColor: 'rgba(127, 29, 29, 0.95)',
    Icon: Crown,
  },
];

declare global {
  interface Window {
    __PROMO_START__?: () => void;
    __PROMO_SEEK__?: (ms: number) => void;
  }
}

export const PromoTrailer: React.FC<PromoTrailerProps> = ({ embedded = false, onClose }) => {
  const query = useMemo(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const waitStart = !embedded && query.get('waitStart') === '1';
  const cleanMode = !embedded && (query.get('clean') === '1' || waitStart);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(!waitStart);
  const [elapsedMs, setElapsedMs] = useState(0);
  const elapsedRef = useRef(0);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  useEffect(() => {
    let cancelled = false;

    const cutoutUrls = [
      PLAYER_CLASSES['normal-user'].sprites.idle,
      PLAYER_CLASSES.programmer.sprites.idle,
      PLAYER_CLASSES.programmer.sprites.attack,
      PLAYER_CLASSES.programmer.sprites.hurt,
      PLAYER_CLASSES.developer.sprites.idle,
      FEATURED_VILLAIN.sprites.idle,
      FEATURED_VILLAIN.sprites.attack!,
      FEATURED_VILLAIN.sprites.skill!,
      FEATURED_VILLAIN.sprites.hurt!,
      ENEMIES['doomer-follower'].sprites.idle,
      AI_GIRLS.deepseek.chibi,
      AI_GIRLS.grok.chibi,
      AI_GIRLS.gemini.chibi,
      AI_GIRLS.claude.chibi,
    ];

    const regularUrls = [
      CITY_BG,
      FEATURED_VILLAIN.portrait,
      ...SUPPORTING_ENEMIES.map((e) => e.portrait),
    ];

    const preloadRegular = Promise.all(
      regularUrls.map(
        (url) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = url;
          })
      )
    );

    Promise.all([preloadCutoutSprites(cutoutUrls), preloadRegular]).then(() => {
      if (!cancelled) {
        setReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    window.__PROMO_START__ = () => {
      elapsedRef.current = 0;
      setElapsedMs(0);
      setPlaying(true);
    };
    window.__PROMO_SEEK__ = (ms: number) => {
      const clamped = Math.max(0, Math.min(PROMO_TOTAL_MS, ms));
      elapsedRef.current = clamped;
      setPlaying(false);
      setElapsedMs(clamped);
    };
    return () => {
      delete window.__PROMO_START__;
      delete window.__PROMO_SEEK__;
    };
  }, []);

  useEffect(() => {
    if (!ready || !playing) return;
    let rafId = 0;
    const baseElapsed = elapsedRef.current >= PROMO_TOTAL_MS ? 0 : elapsedRef.current;
    const startPerf = performance.now();

    const tick = (ts: number) => {
      if (!playingRef.current) return;
      const next = Math.min(PROMO_TOTAL_MS, baseElapsed + Math.max(0, ts - startPerf));
      elapsedRef.current = next;
      setElapsedMs(next);
      if (next < PROMO_TOTAL_MS) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setPlaying(false);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [ready, playing]);

  const replay = () => {
    elapsedRef.current = 0;
    setElapsedMs(0);
    setPlaying(true);
  };

  // === 24.0s Manic TV Broadcast OP Timeline ===
  // Scene 1: 0.0s - 3.5s   Hijacked Broadcast Intro & Manic Title Slam
  // Scene 2: 3.5s - 8.5s   Frantic 1F-5F Tower Climb Flow (toward Lone Warrior)
  // Scene 3A: 8.5s - 11.8s "BREAKING NEWS" Dossier: 孤睾战士 + 1F-5F Villains
  // Scene 3B: 11.8s - 14.8s Manic Tactical Cards & AI Girl Skill Cards
  // Scene 4: 14.8s - 21.4s Minimalist Boss Clash: 程序员 VS 孤睾战士
  // Scene 5: 21.4s - 24.0s Broadcast Sign-off Slam + CRT Shutoff

  const s1Alpha = segmentAlpha(elapsedMs, 0, 3550, 80, 140);
  const s2Alpha = segmentAlpha(elapsedMs, 3450, 8550, 120, 140);
  const s3VillainAlpha = segmentAlpha(elapsedMs, 8450, 11850, 110, 140);
  const s3CardsAlpha = segmentAlpha(elapsedMs, 11750, 14850, 120, 140);
  const s4Alpha = segmentAlpha(elapsedMs, 14750, 21450, 120, 150);
  const s5Alpha = segmentAlpha(elapsedMs, 21350, PROMO_TOTAL_MS, 100, 220);

  // Scene-cut white/crimson glitch flash beats
  const cutBeatOffsets = [0, 3500, 8500, 11800, 14800, 21400];
  const cutFlash = cutBeatOffsets.reduce((acc, mark) => {
    const d = elapsedMs - mark;
    if (d >= 0 && d < 160) {
      return Math.max(acc, (1 - d / 160) * 0.55);
    }
    return acc;
  }, 0);

  // Periodic erratic broadcast jitter
  const glitchPulse = Math.sin(elapsedMs * 0.045) > 0.92;
  const glitchOffset = glitchPulse ? Math.sin(elapsedMs * 0.37) * 5 : 0;

  // Scene 1 kinetic headline cycling
  const s1HookWord =
    elapsedMs < 1150 ? '信号劫持!!' : elapsedMs < 2250 ? '全城AI暴乱中?!' : '今晚还能下班吗?!';

  // Scene 2 frantic climb progress (3.5s -> 8.5s)
  const climbProgress = clamp01((elapsedMs - 3650) / 4350);
  const activeStepFloat = climbProgress * (CLIMB_FLOW_NODES.length - 1);

  // Scene 4 Combat Choreography: 程序员 VS 孤睾战士 (14,800 .. 21,400 ms)
  const cLocal = elapsedMs - 14800;
  const strike1Active = cLocal >= 420 && cLocal < 1300; // Barrage on Doomer Follower
  const followerHurt = cLocal >= 680 && cLocal < 1450;
  const followerDown = cLocal >= 1450;

  const strike2Active = cLocal >= 2000 && cLocal < 3100; // Grok boost + Kernel Overclock on Lone Warrior
  const warriorHurt = cLocal >= 2350 && cLocal < 3300;

  const warriorCounterActive = cLocal >= 3750 && cLocal < 5100; // Lone Warrior Iron Curtain counter
  const playerHurt = cLocal >= 4150 && cLocal < 5150;

  const playerPose: 'idle' | 'attack' | 'hurt' =
    strike1Active || strike2Active ? 'attack' : playerHurt ? 'hurt' : 'idle';
  const warriorPose: 'idle' | 'attack' | 'hurt' | 'skill' =
    warriorCounterActive
      ? cLocal < 4300
        ? 'skill'
        : 'attack'
      : warriorHurt
        ? 'hurt'
        : 'idle';

  const followerHp = followerDown || followerHurt ? 0 : 21;
  const warriorHp = warriorHurt || cLocal >= 3300 ? 141 : 185;
  const playerHp = playerHurt || cLocal >= 5150 ? 62 : 68;
  const playerShield = cLocal < 4150 ? 12 : Math.max(0, 12 - Math.round(clamp01((cLocal - 4150) / 220) * 12));
  const energyLeft = cLocal < 420 ? 3 : cLocal < 2000 ? 2 : 0;

  const combatShakeX =
    followerHurt && cLocal < 920
      ? Math.sin(cLocal * 0.18) * 7
      : warriorHurt && cLocal < 2750
        ? Math.sin(cLocal * 0.21) * 10
        : playerHurt && cLocal < 4600
          ? Math.sin(cLocal * 0.19) * 8
          : 0;

  const timeSec = Math.floor(elapsedMs / 1000)
    .toString()
    .padStart(2, '0');
  const timeMs2 = Math.floor((elapsedMs % 1000) / 10)
    .toString()
    .padStart(2, '0');
  const tickerTranslate = -((elapsedMs * 0.18) % 900);
  const crtTurnOff = elapsedMs > 23650 ? clamp01((elapsedMs - 23650) / 350) : 0;
  const isEnded = elapsedMs >= PROMO_TOTAL_MS;

  return (
    <div
      data-promo-ready={ready ? '1' : '0'}
      data-promo-ended={isEnded ? '1' : '0'}
      className={
        embedded
          ? 'relative flex flex-col items-center justify-center'
          : 'flex min-h-screen w-screen flex-col items-center justify-center bg-[#04060A]'
      }
    >
      {/* 16:9 1280x720 Manic TV Broadcast Stage */}
      <div
        className="relative aspect-video w-full max-w-[1280px] overflow-hidden bg-[#06080F] shadow-2xl select-none"
        style={{
          transform:
            combatShakeX !== 0 || glitchOffset !== 0
              ? `translate3d(${combatShakeX + glitchOffset}px, ${glitchPulse ? -2 : 0}px, 0)`
              : undefined,
        }}
      >
        {/* CRT Scanlines */}
        <div
          className="pointer-events-none absolute inset-0 z-35 opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.45) 3px, rgba(0,0,0,0.45) 4px)',
          }}
        />

        {/* Broadcast Viewfinder Corners */}
        <div className="pointer-events-none absolute inset-6 z-40">
          <div className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-amber-400/75" />
          <div className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-amber-400/75" />
          <div className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-rose-500/75" />
          <div className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-rose-500/75" />
        </div>

        {/* Top Broadcast Bar */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-40 flex h-8 items-center justify-between border-b border-rose-500/40 bg-black/90 px-5 font-mono-num text-[11px]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded bg-rose-600 px-2 py-0.5 font-bold text-white">
              <span className="h-2 w-2 rounded-full bg-white" />
              LIVE // CH-404
            </span>
            <span className="font-bold tracking-wider text-amber-300">
              深夜异常观测特别节目 · 切勿换台
            </span>
          </div>
          <div className="flex items-center gap-3 text-slate-300">
            <span className="inline-flex items-center gap-1 text-rose-400">
              <Radio className="h-3.5 w-3.5" />
              SIGNAL UNSTABLE
            </span>
            <span className="text-amber-300">TC 00:00:{timeSec}:{timeMs2}</span>
          </div>
        </div>

        {/* Bottom Emergency Scrolling Ticker */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex h-7 items-center overflow-hidden border-t border-amber-500/45 bg-[#12090D]/95 font-mono-num text-[11px]">
          <span className="z-10 shrink-0 bg-amber-500 px-3 py-1 font-black text-slate-950">
            突发快讯
          </span>
          <div className="relative flex-1 overflow-hidden whitespace-nowrap">
            <div
              className="inline-block font-bold tracking-wider text-amber-200"
              style={{ transform: `translate3d(${tickerTranslate}px, 0, 0)` }}
            >
              ⚠ 警告：全城智能体疑遭暗网腕表劫持 · 威胁论狂热分子街头集结 · 嫌疑人“孤睾战士”正在信号塔活跃 · 请持卡清剿并随时检视敌人技能 · ⚠ 警告：全城智能体疑遭暗网腕表劫持 · 威胁论狂热分子街头集结 ·
            </div>
          </div>
        </div>

        {/* SCENE 1: HIJACKED BROADCAST OP INTRO (0.0s - 3.55s) */}
        {s1Alpha > 0 && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-between pt-14 pb-12" style={{ opacity: s1Alpha }}>
            <img
              src={CITY_BG}
              alt="城市夜幕"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
              style={{ transform: `scale(${1.12 - easeOutCubic(elapsedMs / 3500) * 0.1})` }}
            />
            <div className="absolute inset-0 bg-radial from-rose-600/20 via-[#070911]/75 to-black/95" />

            {/* Diagonal Hazard Tape */}
            <div
              className="absolute top-20 -inset-x-10 z-10 flex h-7 -rotate-2 items-center justify-center bg-amber-400 font-mono-num text-xs font-black tracking-[0.3em] text-slate-950 shadow-lg"
            >
              WARNING // EMERGENCY BROADCAST // 智械暴走中 // WARNING // EMERGENCY BROADCAST
            </div>

            {/* Manic Title Slam */}
            <div className="relative z-20 mt-12 flex flex-col items-center text-center">
              <div className="mb-2 inline-flex items-center gap-2 rounded border-2 border-rose-500 bg-rose-950/90 px-4 py-1 text-sm font-black tracking-widest text-rose-200 shadow-[0_0_20px_rgba(244,63,94,0.6)]">
                <AlertTriangle className="h-4 w-4 text-amber-300" />
                {s1HookWord}
              </div>

              {/* RGB Split Glitch Title */}
              <div className="relative mt-2">
                <div
                  className="pointer-events-none absolute inset-0 font-display text-8xl font-black tracking-wider text-rose-500/60"
                  style={{ transform: `translate(${glitchPulse ? 6 : 3}px, -2px)` }}
                >
                  AI 尖塔
                </div>
                <div
                  className="pointer-events-none absolute inset-0 font-display text-8xl font-black tracking-wider text-cyan-400/60"
                  style={{ transform: `translate(${glitchPulse ? -6 : -3}px, 2px)` }}
                >
                  AI 尖塔
                </div>
                <h1 className="relative font-display text-8xl font-black tracking-wider text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.95)]">
                  AI <span className="text-amber-400">尖塔</span>
                </h1>
              </div>

              <div className="mt-3 rounded-md border border-slate-600 bg-black/85 px-5 py-1.5 text-sm font-bold tracking-[0.22em] text-slate-100">
                《深夜异常清剿实录》· 爬塔 × 卡牌 × 算力狂想曲
              </div>
            </div>

            {/* Trio Protagonists Popping in at Bottom */}
            <div className="relative z-20 flex items-end justify-center gap-14">
              {[
                { cls: PLAYER_CLASSES['normal-user'], tag: '普通市民?', delay: 200 },
                { cls: PLAYER_CLASSES.programmer, tag: '加班程序员!', delay: 340 },
                { cls: PLAYER_CLASSES.developer, tag: '底层黑客?!', delay: 480 },
              ].map(({ cls, tag, delay }) => {
                const enter = easeOutCubic((elapsedMs - delay) / 360);
                return (
                  <div
                    key={cls.id}
                    className="flex flex-col items-center"
                    style={{
                      opacity: enter,
                      transform: `translateY(${(1 - enter) * 32}px) rotate(${delay === 340 ? 0 : delay < 340 ? -3 : 3}deg)`,
                    }}
                  >
                    <span className="mb-1 rounded border border-amber-400/70 bg-slate-950/90 px-2.5 py-0.5 text-[11px] font-black text-amber-300">
                      {tag}
                    </span>
                    <div className="h-44 w-36">
                      <SpriteImage
                        src={cls.sprites.idle}
                        alt={cls.name}
                        className="h-full w-full drop-shadow-[0_8px_20px_rgba(0,0,0,0.9)]"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SCENE 2: FRANTIC 1F-5F TOWER CLIMB FLOW (3.45s - 8.55s) */}
        {s2Alpha > 0 && (
          <div className="absolute inset-0 z-20 flex flex-col justify-between px-12 pt-14 pb-12" style={{ opacity: s2Alpha }}>
            <img src={CITY_BG} alt="城市战区" className="absolute inset-0 h-full w-full object-cover opacity-20" />

            <div className="relative z-10 flex items-center justify-between">
              <div>
                <div className="inline-block rounded bg-amber-400 px-2.5 py-0.5 font-mono-num text-xs font-black text-slate-950">
                  ACT 01 // 爬塔路线实况连线
                </div>
                <h2 className="mt-1.5 font-display text-3xl font-black text-white">
                  一路狂飙闯进第 5 层 —— 谁挡路就清掉谁！
                </h2>
              </div>

              <div className="flex items-center gap-2 font-mono-num text-xs">
                {[1, 2, 3, 4, 5].map((fl, i) => {
                  const reached = activeStepFloat >= i - 0.15;
                  const isCurr = Math.round(activeStepFloat) === i;
                  return (
                    <div
                      key={fl}
                      className={`rounded border px-3 py-1.5 font-black ${
                        isCurr
                          ? 'border-amber-400 bg-rose-600 text-white shadow-[0_0_16px_rgba(244,63,94,0.75)]'
                          : reached
                            ? 'border-emerald-500/70 bg-emerald-950/70 text-emerald-300'
                            : 'border-slate-700 bg-slate-900/90 text-slate-500'
                      }`}
                    >
                      {fl}F
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SpireMap Oscilloscope Track */}
            <div className="relative z-10 mx-auto my-auto h-[370px] w-full max-w-[1140px] rounded-2xl border-2 border-amber-500/40 bg-[#0A0E18]/95 p-7 shadow-2xl">
              <div className="relative h-full w-full">
                <svg viewBox="0 0 1000 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
                  {CLIMB_FLOW_NODES.slice(0, -1).map((from, idx) => {
                    const to = CLIMB_FLOW_NODES[idx + 1];
                    const x1 = ((from.step - 0.5) / 5) * 1000;
                    const y1 = from.laneY * 3;
                    const x2 = ((to.step - 0.5) / 5) * 1000;
                    const y2 = to.laneY * 3;
                    const edgeFill = clamp01(activeStepFloat - idx);
                    return (
                      <g key={from.step}>
                        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" strokeWidth="3" strokeDasharray="7 6" />
                        {edgeFill > 0 && (
                          <line
                            x1={x1}
                            y1={y1}
                            x2={x1 + (x2 - x1) * edgeFill}
                            y2={y1 + (y2 - y1) * edgeFill}
                            stroke="#F43F5E"
                            strokeWidth="5"
                          />
                        )}
                      </g>
                    );
                  })}
                  <line x1="100" y1="168" x2="300" y2="232" stroke="#1E293B" strokeWidth="2" strokeDasharray="5 5" />
                  <line x1="500" y1="216" x2="700" y2="235" stroke="#1E293B" strokeWidth="2" strokeDasharray="5 5" />
                </svg>

                {/* Muted alt branch nodes */}
                <div
                  className="absolute flex h-16 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/75 opacity-45"
                  style={{ left: `${((2 - 0.5) / 5) * 100}%`, top: '77%' }}
                >
                  <Swords className="h-4 w-4 text-slate-500" />
                  <span className="mt-1 text-[11px] text-slate-500">街头混战</span>
                </div>
                <div
                  className="absolute flex h-16 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-900/75 opacity-45"
                  style={{ left: `${((4 - 0.5) / 5) * 100}%`, top: '78%' }}
                >
                  <Flame className="h-4 w-4 text-slate-500" />
                  <span className="mt-1 text-[11px] text-slate-500">安全屋</span>
                </div>

                {CLIMB_FLOW_NODES.map((node, idx) => {
                  const Icon = node.Icon;
                  const xPct = ((node.step - 0.5) / 5) * 100;
                  const reached = activeStepFloat >= idx - 0.15;
                  const isCurrent = Math.abs(activeStepFloat - idx) < 0.52;
                  const popScale = isCurrent ? 1.14 : reached ? 1.0 : 0.94;
                  return (
                    <div
                      key={node.step}
                      className="absolute z-10 flex w-36 -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-xl border-2 px-3 py-2.5 text-center"
                      style={{
                        left: `${xPct}%`,
                        top: `${node.laneY}%`,
                        transform: `translate(-50%, -50%) scale(${popScale}) rotate(${isCurrent ? (idx % 2 === 0 ? -2 : 2) : 0}deg)`,
                        borderColor: isCurrent ? '#FBBF24' : reached ? node.borderColor : '#1E293B',
                        backgroundColor: reached ? node.bgColor : 'rgba(15, 23, 42, 0.85)',
                        boxShadow: isCurrent ? '0 0 28px rgba(244, 63, 94, 0.55)' : undefined,
                      }}
                    >
                      {isCurrent && (
                        <span className="absolute -top-3.5 rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 shadow">
                          {node.callout}
                        </span>
                      )}
                      <span className="font-mono-num text-[10px] font-bold text-slate-300">{node.floorLabel}</span>
                      <Icon className="mt-1 h-5 w-5" />
                      <div className="mt-1 text-xs font-black text-white">{node.title}</div>
                      <div className="text-[10px] text-slate-300">{node.sub}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between text-xs font-bold text-slate-200">
              <span className="rounded border border-slate-700 bg-slate-900/95 px-4 py-1.5">
                遭遇 · 奇遇 · 黑市 · 精英 · 首领 ── 每步都要命！
              </span>
              <span className="rounded border border-rose-500/60 bg-rose-950/80 px-4 py-1.5 text-rose-200">
                信号终点锁定：5F 劫持主谋「孤睾战士」
              </span>
            </div>
          </div>
        )}

        {/* SCENE 3A: BREAKING DOSSIER — 孤睾战士 + 1F-5F ENEMIES (8.45s - 11.85s) */}
        {s3VillainAlpha > 0 && (
          <div
            className="absolute inset-0 z-20 flex flex-col justify-between px-10 pt-12 pb-11"
            style={{ opacity: s3VillainAlpha }}
          >
            <img src={CITY_BG} alt="警戒背景" className="absolute inset-0 h-full w-full object-cover opacity-18" />
            <div className="absolute inset-0 bg-gradient-to-r from-rose-950/40 via-[#070A12]/80 to-black/90" />

            <div className="relative z-10 flex items-center justify-between">
              <div>
                <div className="inline-block rounded bg-rose-600 px-2.5 py-0.5 font-mono-num text-xs font-black text-white">
                  ACT 02 // 高危怪胎档案揭秘
                </div>
                <h2 className="mt-1 font-display text-3xl font-black text-white">
                  今晚的特别头号嘉宾：孤睾战士 &amp; 暴走群魔
                </h2>
              </div>
              <span className="rotate-2 rounded border-2 border-amber-400 bg-black/90 px-3 py-1 text-xs font-black text-amber-300">
                ★ 战斗中右键随时查技能！
              </span>
            </div>

            <div className="relative z-10 my-auto grid grid-cols-12 gap-5">
              {/* Spotlight Dossier: 孤睾战士 (5 cols) */}
              <div
                className="col-span-5 flex flex-col overflow-hidden rounded-2xl border-2 border-rose-500 bg-[#0D101B]/95 shadow-[0_0_34px_rgba(244,63,94,0.35)]"
                style={{
                  transform: `scale(${0.95 + easeOutCubic((elapsedMs - 8500) / 360) * 0.05}) rotate(-1deg)`,
                }}
              >
                <div className="relative flex h-64 items-center justify-center bg-black p-2">
                  <img
                    src={FEATURED_VILLAIN.portrait}
                    alt={FEATURED_VILLAIN.name}
                    className="h-full w-full object-contain"
                  />
                  <span className="absolute top-3 left-3 rounded bg-rose-600 px-2.5 py-0.5 text-xs font-black text-white">
                    5F 主谋首领
                  </span>
                  <span className="absolute top-3 right-3 -rotate-6 rounded border-2 border-amber-400 bg-black/85 px-2 py-0.5 text-[11px] font-black text-amber-300">
                    极度神经质!!
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between border-t border-rose-500/40 p-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display text-2xl font-black text-white">孤睾战士</h3>
                      <div className="flex gap-1.5 font-mono-num text-xs">
                        <span className="rounded bg-rose-950 border border-rose-500/50 px-2 py-0.5 text-rose-200">
                          HP {FEATURED_VILLAIN.maxHp}
                        </span>
                        <span className="rounded bg-amber-950 border border-amber-500/50 px-2 py-0.5 text-amber-200">
                          ATK {FEATURED_VILLAIN.baseDamage}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-300">
                      AI 威胁论宣扬者、代码剽窃犯、戴科技腕表劫持全城智能体的偏执狂！
                    </p>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] font-bold">
                    {FEATURED_VILLAIN.skills.map((sk) => (
                      <span
                        key={sk.id}
                        className="rounded border border-amber-500/40 bg-amber-950/40 px-2 py-0.5 text-amber-200"
                      >
                        {sk.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* 2x2 Grid of 1F-5F Enemies (7 cols) */}
              <div className="col-span-7 grid grid-cols-2 gap-3.5">
                {SUPPORTING_ENEMIES.map((enemy, idx) => {
                  const enter = easeOutCubic((elapsedMs - (8680 + idx * 180)) / 360);
                  const tierTag =
                    enemy.tier === 'normal' ? '普通' : enemy.tier === 'elite' ? '精英' : '首领';
                  const skLabel = enemy.skills[0]?.name ?? '常规冲撞';
                  return (
                    <div
                      key={enemy.id}
                      className="flex overflow-hidden rounded-xl border border-slate-700 bg-[#0D131F]/95 shadow-xl"
                      style={{
                        opacity: enter,
                        transform: `translateX(${(1 - enter) * 28}px)`,
                      }}
                    >
                      <div className="relative w-28 shrink-0 bg-black p-1.5">
                        <img
                          src={enemy.portrait}
                          alt={enemy.name}
                          className="h-full w-full object-contain"
                        />
                        <span
                          className="absolute top-2 left-2 rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: `${enemy.accent}DD` }}
                        >
                          {tierTag}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3">
                        <div>
                          <h4 className="font-display text-base font-bold text-white">{enemy.name}</h4>
                          <div className="mt-1.5 flex gap-1.5 font-mono-num text-[11px]">
                            <span className="rounded bg-rose-950/80 px-1.5 py-0.5 text-rose-200">
                              HP {enemy.maxHp}
                            </span>
                            <span className="rounded bg-amber-950/80 px-1.5 py-0.5 text-amber-200">
                              ATK {enemy.baseDamage}
                            </span>
                          </div>
                        </div>
                        <div className="rounded border border-slate-800 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-amber-300">
                          技能：{skLabel}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SCENE 3B: MANIC CARD & AI SKILL BARRAGE (11.75s - 14.85s) */}
        {s3CardsAlpha > 0 && (
          <div
            className="absolute inset-0 z-20 flex flex-col justify-between px-12 pt-12 pb-11"
            style={{ opacity: s3CardsAlpha }}
          >
            <img src={CITY_BG} alt="背景" className="absolute inset-0 h-full w-full object-cover opacity-18" />

            <div className="relative z-10 flex items-center justify-between">
              <div>
                <div className="inline-block rounded bg-sky-400 px-2.5 py-0.5 font-mono-num text-xs font-black text-slate-950">
                  ACT 03 // 牌组超载 &amp; AI 娘外挂
                </div>
                <h2 className="mt-1 font-display text-3xl font-black text-white">
                  左手打断对手 · 右手召唤 8 位 AI 娘一起掀桌子！
                </h2>
              </div>
              <span className="rounded border border-sky-400/60 bg-sky-950/70 px-3 py-1 text-xs font-bold text-sky-200">
                27 枚专属 Skill 任意混搭
              </span>
            </div>

            {/* Tactical Hand Cards */}
            <div className="relative z-10 grid grid-cols-4 gap-4">
              {PROMO_TACTICAL_CARDS.map((card, idx) => {
                const enter = easeOutCubic((elapsedMs - (11900 + idx * 120)) / 320);
                const isAtk = card.type === 'attack';
                const tilt = idx % 2 === 0 ? -1.5 : 1.5;
                return (
                  <div
                    key={card.id}
                    className={`flex flex-col justify-between rounded-xl border-2 p-4 shadow-xl ${
                      isAtk
                        ? 'border-rose-500/75 bg-gradient-to-b from-[#25111A] to-[#111521]'
                        : 'border-sky-500/75 bg-gradient-to-b from-[#0D1F33] to-[#111521]'
                    }`}
                    style={{
                      opacity: enter,
                      transform: `translateY(${(1 - enter) * 28}px) rotate(${tilt}deg)`,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-black ${
                          isAtk ? 'bg-rose-500/25 text-rose-200' : 'bg-sky-500/25 text-sky-200'
                        }`}
                      >
                        {isAtk ? '攻击指令' : '战术响应'}
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-amber-400 bg-amber-500/25 font-mono-num text-sm font-black text-amber-200">
                        {card.cost}
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-lg font-black text-white">{card.name}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{card.description}</p>
                  </div>
                );
              })}
            </div>

            {/* AI Girl Skill Cards */}
            <div className="relative z-10 grid grid-cols-4 gap-4">
              {PROMO_AI_SKILLS.map((sk, idx) => {
                const enter = easeOutCubic((elapsedMs - (12450 + idx * 130)) / 340);
                return (
                  <div
                    key={sk.id}
                    className="flex flex-col justify-between rounded-xl border-2 bg-[#0D1320]/95 p-4 shadow-xl"
                    style={{
                      opacity: enter,
                      transform: `translateY(${(1 - enter) * 26}px)`,
                      borderColor: `${sk.accent}AA`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span
                          className="rounded px-2 py-0.5 text-[10px] font-black"
                          style={{ backgroundColor: `${sk.accent}38`, color: '#FDE68A' }}
                        >
                          {sk.ownerName} · 外挂技
                        </span>
                        <h4 className="mt-1.5 text-base font-black text-white">{sk.name}</h4>
                      </div>
                      <div className="h-14 w-14 shrink-0 rounded-lg border border-slate-700 bg-slate-950 p-1">
                        <SpriteImage src={sk.chibi} alt={sk.ownerName} className="h-full w-full" />
                      </div>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">{sk.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SCENE 4: MINIMALIST BOSS SHOWDOWN — 程序员 VS 孤睾战士 (14.75s - 21.45s) */}
        {s4Alpha > 0 && (
          <div
            className="absolute inset-0 z-20 flex flex-col justify-between px-12 pt-12 pb-11"
            style={{ opacity: s4Alpha }}
          >
            <img src={CITY_BG} alt="夜战战场" className="absolute inset-0 h-full w-full object-cover opacity-50" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-transparent to-black/95" />

            {/* Minimalist Combat HUD */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="rounded bg-rose-600 px-3 py-1 text-xs font-black text-white shadow">
                  极简战斗实况 · 5F 信号塔决战
                </span>
                <span className="rounded border border-amber-400/50 bg-black/80 px-2.5 py-1 font-mono-num text-xs font-bold text-amber-300">
                  VS 孤睾战士
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-lg border-2 border-amber-400 bg-slate-950/90 px-4 py-1 font-mono-num text-sm font-black text-amber-300">
                <Zap className="h-4 w-4" />
                能量 {energyLeft} / 3
              </div>
            </div>

            {/* Minimalist Arena Duelists */}
            <div className="relative z-10 my-auto flex items-end justify-between px-8">
              {/* Left: 程序员 */}
              <div className="flex flex-col items-center">
                <div className="relative h-64 w-56">
                  <div
                    className="h-full w-full"
                    style={{
                      transform:
                        playerPose === 'attack'
                          ? 'translateX(44px) scale(1.06)'
                          : playerPose === 'hurt'
                            ? 'translateX(-18px) scale(0.96)'
                            : 'translateX(0)',
                    }}
                  >
                    <SpriteImage
                      src={PLAYER_CLASSES.programmer.sprites[playerPose]}
                      alt="程序员"
                      flipX={playerPose === 'attack'}
                      className="h-full w-full drop-shadow-[0_12px_26px_rgba(0,0,0,0.9)]"
                    />
                  </div>

                  {cLocal >= 1700 && cLocal < 2850 && (
                    <div className="absolute -top-6 -left-4 flex items-center gap-2 whitespace-nowrap rounded-xl border-2 border-amber-400 bg-slate-950/95 px-3 py-1 shadow-lg">
                      <SpriteImage src={AI_GIRLS.grok.chibi} alt="Grok" className="h-9 w-9" />
                      <span className="text-xs font-black text-amber-200">Grok 无限制破盾!!</span>
                    </div>
                  )}

                  {playerHurt && (
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border-2 border-sky-400 bg-sky-950/95 px-3 py-1 font-mono-num text-sm font-black text-sky-200 shadow-lg">
                      <Shield className="mr-1 inline h-4 w-4" />
                      护盾炸裂 -12 · HP -6!
                    </div>
                  )}
                </div>

                <div className="mt-2 w-60 rounded-xl border border-slate-700 bg-slate-950/95 px-4 py-2.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-white">程序员</span>
                    <span className="font-mono-num text-emerald-300">HP {playerHp}/68</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div className="h-full bg-emerald-400" style={{ width: `${(playerHp / 68) * 100}%` }} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono-num text-[11px] text-sky-300">
                    <span>护盾 {playerShield}</span>
                    <span>ATK 9</span>
                  </div>
                </div>
              </div>

              {/* Center VFX + Manic Subtitle Callouts */}
              <div className="relative flex h-48 w-64 items-center justify-center">
                {(strike1Active || strike2Active) && (
                  <div className="flex flex-col items-center gap-7">
                    <div className="h-2.5 w-52 -rotate-16 rounded-full bg-gradient-to-r from-amber-300 via-white to-sky-400 shadow-[0_0_26px_rgba(245,158,11,0.95)]" />
                    <span className="whitespace-nowrap rounded-lg border-2 border-amber-400 bg-black/90 px-3.5 py-1 font-mono-num text-sm font-black text-amber-300">
                      {strike2Active ? '内核超频 · 暴击破防!!' : '并发请求 · 街头清障!'}
                    </span>
                  </div>
                )}
                {warriorCounterActive && (
                  <div className="flex flex-col items-center gap-7">
                    <div className="h-2.5 w-52 rotate-16 rounded-full bg-gradient-to-r from-rose-500 via-amber-200 to-rose-600 shadow-[0_0_26px_rgba(244,63,94,0.95)]" />
                    <span className="whitespace-nowrap rounded-lg border-2 border-rose-500 bg-rose-950/95 px-3.5 py-1 font-mono-num text-xs font-black text-rose-200">
                      孤睾战士反扑 · 铁幕封锁!!
                    </span>
                  </div>
                )}
              </div>

              {/* Right: Doomer Follower + Lone Warrior Boss */}
              <div className="flex items-end gap-5">
                <div
                  className="flex flex-col items-center"
                  style={{
                    opacity: followerDown ? 0.16 : 1,
                    transform: followerHurt ? 'translateX(14px) scale(0.95)' : undefined,
                  }}
                >
                  <div className="relative h-44 w-36">
                    {followerHurt && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono-num text-xl font-black text-amber-300 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                        -21 闭嘴!
                      </div>
                    )}
                    <SpriteImage
                      src={ENEMIES['doomer-follower'].sprites.idle}
                      alt="威胁论追随者"
                      className="h-full w-full drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]"
                    />
                  </div>
                  <div className="mt-2 w-36 rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1.5 text-center">
                    <div className="text-[11px] font-bold text-white">威胁论追随者</div>
                    <div className="font-mono-num text-[11px] text-rose-300">HP {followerHp}/21</div>
                  </div>
                </div>

                {/* Star Boss: 孤睾战士 */}
                <div className="flex flex-col items-center">
                  <div className="relative h-72 w-60">
                    {warriorHurt && (
                      <div className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border-2 border-amber-400 bg-black/90 px-3 py-0.5 font-mono-num text-2xl font-black text-rose-300">
                        -44 破防!!
                      </div>
                    )}
                    {warriorCounterActive && (
                      <div className="absolute -top-7 right-0 whitespace-nowrap rounded-lg border border-rose-500 bg-black/90 px-3 py-1 text-xs font-black text-rose-200">
                        “我的代码才是绝对正确!!”
                      </div>
                    )}
                    <div
                      className="h-full w-full"
                      style={{
                        transform: warriorCounterActive
                          ? 'translateX(-30px) scale(1.06)'
                          : warriorHurt
                            ? 'translateX(18px) rotate(7deg) scale(0.95)'
                            : 'translateX(0)',
                      }}
                    >
                      <SpriteImage
                        src={
                          warriorPose === 'hurt'
                            ? FEATURED_VILLAIN.sprites.idle
                            : FEATURED_VILLAIN.sprites[warriorPose] ?? FEATURED_VILLAIN.sprites.idle
                        }
                        alt="孤睾战士"
                        flipX={warriorPose === 'skill' || warriorPose === 'attack'}
                        className={`h-full w-full ${
                          warriorHurt
                            ? 'brightness-125 drop-shadow-[0_0_24px_rgba(244,63,94,0.95)]'
                            : 'drop-shadow-[0_14px_30px_rgba(244,63,94,0.45)]'
                        }`}
                      />
                    </div>
                  </div>
                  <div className="mt-2 w-60 rounded-xl border-2 border-rose-500/75 bg-slate-950/95 px-4 py-2.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-amber-300">孤睾战士（5F 首领）</span>
                      <span className="font-mono-num text-rose-300">{warriorHp}/185</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div className="h-full bg-rose-500" style={{ width: `${(warriorHp / 185) * 100}%` }} />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-300">
                      <span className="text-rose-300 font-bold">意图：铁幕封锁 / 煽动</span>
                      <span>ATK 14</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Minimalist Bottom Hand */}
            <div className="relative z-10 flex items-center justify-center gap-3">
              {PROMO_TACTICAL_CARDS.slice(0, 3).map((c, idx) => {
                const isLaunched =
                  (idx === 2 && strike1Active) || (idx === 0 && strike2Active);
                const isUsed =
                  (idx === 2 && cLocal >= 1300) || (idx === 0 && cLocal >= 3100);
                return (
                  <div
                    key={c.id}
                    className={`flex w-44 items-center justify-between rounded-xl border px-3.5 py-2 ${
                      isLaunched
                        ? '-translate-y-4 scale-105 border-amber-400 bg-amber-950/90 shadow-[0_0_24px_rgba(245,158,11,0.6)]'
                        : isUsed
                          ? 'opacity-30 border-slate-800 bg-slate-950'
                          : 'border-slate-700 bg-slate-900/95'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-white">{c.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {c.type === 'attack' ? '攻击指令' : '战术卡'}
                      </div>
                    </div>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full border border-amber-400 bg-amber-500/20 font-mono-num text-xs font-bold text-amber-300">
                      {c.cost}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SCENE 5: MANIC BROADCAST SIGN-OFF (21.35s - 24.0s) */}
        {s5Alpha > 0 && (
          <div
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#06080F] text-center"
            style={{ opacity: s5Alpha }}
          >
            <img src={CITY_BG} alt="终幕背景" className="absolute inset-0 h-full w-full object-cover opacity-20" />
            <div className="relative z-10 flex flex-col items-center">
              <div className="mb-3 rounded border-2 border-rose-500 bg-rose-950/85 px-4 py-1 text-xs font-black tracking-[0.28em] text-rose-200">
                本节目由《AI 尖塔》特别赞助 · 切勿错过
              </div>
              <h2 className="font-display text-6xl font-black tracking-wide text-white">
                AI <span className="text-amber-400">尖塔</span> · PROTOCOL ASCENT
              </h2>
              <p className="mt-3 text-base font-bold tracking-wider text-amber-300">
                “孤睾战士”的腕表还在闪——你敢接通下一层信号吗？！
              </p>
              <div className="mt-6 flex items-center gap-3">
                {Object.values(AI_GIRLS).map((ai) => (
                  <div
                    key={ai.id}
                    className="h-13 w-13 rounded-xl border border-slate-700 bg-slate-900/95 p-1.5"
                  >
                    <SpriteImage src={ai.chibi} alt={ai.name} className="h-full w-full" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Scene-cut Glitch Strobe Overlay */}
        {cutFlash > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-45 bg-amber-300 mix-blend-screen"
            style={{ opacity: cutFlash }}
          />
        )}

        {/* CRT Power-off Collapse at 23.65s - 24.0s */}
        {crtTurnOff > 0 && (
          <div
            className="pointer-events-none absolute inset-0 z-50 bg-black"
            style={{
              opacity: Math.min(1, crtTurnOff * 1.15),
            }}
          >
            <div
              className="absolute inset-x-0 top-1/2 -translate-y-1/2 bg-white"
              style={{
                height: `${Math.max(1, (1 - crtTurnOff) * 10)}px`,
                opacity: 1 - crtTurnOff,
              }}
            />
          </div>
        )}
      </div>

      {!cleanMode && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
          <span className="font-mono-num text-amber-300">
            {(elapsedMs / 1000).toFixed(1)}s / {(PROMO_TOTAL_MS / 1000).toFixed(1)}s
          </span>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-white hover:border-amber-400 cursor-pointer"
          >
            {playing ? '暂停预览' : '继续播放'}
          </button>
          <button
            type="button"
            onClick={replay}
            className="rounded-lg border border-amber-500/50 bg-amber-950/60 px-3 py-1.5 font-medium text-amber-200 hover:bg-amber-900/70 cursor-pointer"
          >
            重新播放 (24s)
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              关闭预览
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default PromoTrailer;
