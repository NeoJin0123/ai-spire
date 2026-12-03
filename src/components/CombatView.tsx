import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronRight,
  Heart,
  Package,
  RotateCcw,
  Shield,
  Sparkles,
  Sword,
  Zap,
} from 'lucide-react';
import { ITEMS } from '../data/cardsAndItems';
import { PLAYER_CLASSES } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import {
  getCardCost,
  getEffectivePlayerAtk,
  hasCombatEntrance,
  hasTransientCombatPoses,
} from '../game/combatEngine';
import { BOSS_OPENING_LINES } from '../game/enemyInspector';
import { CardDef, CombatState, RunSaveState } from '../types/game';
import { EnemyDetailModal } from './EnemyDetailModal';
import { SkillCard } from './SkillCard';
import { SpriteImage, preloadCutoutSprites } from './SpriteImage';

interface CombatViewProps {
  run: RunSaveState;
  combat: CombatState;
  onPlayCard: (cardUid: string, targetEnemyUid: string | null) => void;
  onActivateSkill: (skillId: string, targetEnemyUid: string | null) => void;
  onUseItem: (itemIndex: number) => void;
  onEndTurn: () => void;
  onClaimReward: (chosenCard: CardDef | null) => void;
  onDefeatReturn: () => void;
  onFinishEntrance?: () => void;
  onClearTransientPoses?: () => void;
}

const ENTRANCE_HOLD_MS = 1000;
const PLAYER_POSE_HOLD_MS = 600;
const ENEMY_TURN_POSE_HOLD_MS = 760;
const OUTCOME_MODAL_DELAY_MS = 1050;

export const CombatView: React.FC<CombatViewProps> = ({
  run,
  combat,
  onPlayCard,
  onActivateSkill,
  onUseItem,
  onEndTurn,
  onClaimReward,
  onDefeatReturn,
  onFinishEntrance,
  onClearTransientPoses,
}) => {
  const aliveEnemies = combat.enemies.filter((e) => e.hp > 0);
  const [selectedEnemyUid, setSelectedEnemyUid] = useState<string | null>(
    aliveEnemies[0]?.uid ?? null
  );
  const [pickedCardId, setPickedCardId] = useState<string | null>(null);
  const [enemyTurnAnimating, setEnemyTurnAnimating] = useState(false);
  const [showOutcomeModal, setShowOutcomeModal] = useState(false);
  const [inspectedEnemyUid, setInspectedEnemyUid] = useState<string | null>(null);

  const prevTurnRef = useRef(combat.turn);
  const entranceActive = hasCombatEntrance(combat);

  const primaryBoss = useMemo(
    () => combat.enemies.find((e) => e.tier.startsWith('boss')) ?? null,
    [combat.enemies]
  );
  const bossOpeningLine = primaryBoss ? BOSS_OPENING_LINES[primaryBoss.defId] : undefined;
  const shouldStartBossDialogue = Boolean(
    (combat.isBoss || primaryBoss) &&
      bossOpeningLine &&
      combat.turn === 1 &&
      combat.cardsPlayedThisTurn === 0 &&
      combat.status === 'active'
  );
  const combatInstanceKey = `${combat.floor}-${combat.step}-${combat.enemies[0]?.uid ?? 'none'}`;
  const lastInstanceKeyRef = useRef(combatInstanceKey);

  const [bossPhase, setBossPhase] = useState<'dialogue' | 'entrance' | 'done'>(() =>
    shouldStartBossDialogue ? 'dialogue' : entranceActive ? 'entrance' : 'done'
  );

  useEffect(() => {
    if (lastInstanceKeyRef.current !== combatInstanceKey) {
      lastInstanceKeyRef.current = combatInstanceKey;
      setBossPhase(
        shouldStartBossDialogue ? 'dialogue' : entranceActive ? 'entrance' : 'done'
      );
      setInspectedEnemyUid(null);
    }
  }, [combatInstanceKey, shouldStartBossDialogue, entranceActive]);

  const advanceBossDialogue = useCallback(() => {
    setBossPhase((prev) => {
      if (prev !== 'dialogue') return prev;
      return entranceActive ? 'entrance' : 'done';
    });
  }, [entranceActive]);

  useEffect(() => {
    if (bossPhase !== 'dialogue' || inspectedEnemyUid) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        advanceBossDialogue();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bossPhase, inspectedEnemyUid, advanceBossDialogue]);

  const effectiveTargetUid =
    aliveEnemies.find((e) => e.uid === selectedEnemyUid)?.uid ??
    aliveEnemies[0]?.uid ??
    null;

  const inspectedEnemy =
    combat.enemies.find((e) => e.uid === inspectedEnemyUid) ?? null;

  const classDef = PLAYER_CLASSES[run.playerClass];
  const effectiveAtk = getEffectivePlayerAtk(run, combat);

  // Preload & pre-cutout all sprites for current combatants so pose swaps are instant
  const spriteRosterKey = useMemo(
    () =>
      `${run.playerClass}:${combat.enemies.map((e) => e.defId).join(',')}`,
    [run.playerClass, combat.enemies]
  );

  useEffect(() => {
    const primaryUrls: string[] = [classDef.sprites.idle];
    const secondaryUrls: string[] = [
      classDef.sprites.attack,
      classDef.sprites.hurt,
      classDef.sprites.defeated,
    ];
    for (const enemy of combat.enemies) {
      const s = ENEMIES[enemy.defId].sprites;
      primaryUrls.push(s.idle);
      if (s.entrance) primaryUrls.push(s.entrance);
      if (s.attack) secondaryUrls.push(s.attack);
      if (s.skill) secondaryUrls.push(s.skill);
      if (s.hurt) secondaryUrls.push(s.hurt);
      if (s.defeated) secondaryUrls.push(s.defeated);
    }
    void preloadCutoutSprites([...primaryUrls, ...secondaryUrls]);
  }, [spriteRosterKey, classDef, combat.enemies]);

  // 1. Entrance pose hold timer (runs only AFTER boss pre-battle declaration finishes)
  useEffect(() => {
    if (bossPhase === 'dialogue') return;
    if (!entranceActive) {
      if (bossPhase === 'entrance') {
        setBossPhase('done');
      }
      return;
    }
    const timer = window.setTimeout(() => {
      onFinishEntrance?.();
      setBossPhase('done');
    }, ENTRANCE_HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [bossPhase, entranceActive, onFinishEntrance]);

  // 2. Attack / Skill / Hurt pose hold timer -> automatically restore to idle
  useEffect(() => {
    const turnAdvanced = combat.turn > prevTurnRef.current;
    prevTurnRef.current = combat.turn;

    if (combat.status !== 'active') {
      setEnemyTurnAnimating(false);
    }

    if (bossPhase === 'dialogue' || entranceActive || !hasTransientCombatPoses(combat)) {
      return;
    }

    if (turnAdvanced && combat.status === 'active') {
      setEnemyTurnAnimating(true);
    }

    const holdMs = turnAdvanced ? ENEMY_TURN_POSE_HOLD_MS : PLAYER_POSE_HOLD_MS;
    const timer = window.setTimeout(() => {
      setEnemyTurnAnimating(false);
      onClearTransientPoses?.();
    }, holdMs);

    return () => window.clearTimeout(timer);
  }, [
    combat.animSeq,
    combat.turn,
    combat.status,
    bossPhase,
    entranceActive,
    onClearTransientPoses,
  ]);

  // 3. Defeat / Victory pose showcase delay before showing Victory/Defeat modal
  useEffect(() => {
    if (combat.status === 'active') {
      setShowOutcomeModal(false);
      setPickedCardId(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowOutcomeModal(true);
    }, OUTCOME_MODAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [combat.status]);

  const controlsLocked =
    combat.status !== 'active' ||
    bossPhase !== 'done' ||
    entranceActive ||
    enemyTurnAnimating;

  const bgPath =
    combat.floor === 6
      ? combat.isBoss
        ? '/assets/game/assets/backgrounds/background-floor-6-boss.webp'
        : '/assets/game/assets/backgrounds/background-floor-6-standard.webp'
      : '/assets/game/assets/backgrounds/background-floor-1-5.webp';

  const playerSprite =
    combat.playerAnimState === 'defeated'
      ? classDef.sprites.defeated
      : combat.playerAnimState === 'hurt'
        ? classDef.sprites.hurt
        : combat.playerAnimState === 'attack'
          ? classDef.sprites.attack
          : classDef.sprites.idle;

  const activeSkills = run.skills.filter((s) => s.kind === 'active');
  const passiveSkills = run.skills.filter((s) => s.kind === 'passive');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="relative flex min-h-[calc(100vh-64px)] w-full flex-col justify-between overflow-hidden bg-[#0B0E14]"
    >
      {/* Battle Backdrop */}
      <img
        src={bgPath}
        alt="战斗场景背景"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B0E14]/65 via-transparent to-[#0B0E14]/95" />

      {/* Top Info Strip */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-3 px-4 pt-3 lg:px-8">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-700/70 bg-slate-950/85 px-3.5 py-2 text-xs backdrop-blur-sm">
          <span className="font-bold text-amber-300">
            第 {combat.floor} 层 · 第 {combat.step} 步
          </span>
          <span className="font-mono-num text-slate-300">第 {combat.turn} 回合</span>
          <span className="hidden text-[11px] text-slate-400 sm:inline">
            左键锁定目标 · 右键敌人查看立绘与技能
          </span>
        </div>

        {/* Passive AI Skills Compact Strip */}
        {passiveSkills.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-700/70 bg-slate-950/85 px-3 py-1.5 text-xs backdrop-blur-sm">
            <span className="font-semibold text-emerald-400">被动 Skill：</span>
            {passiveSkills.map((sk) => (
              <span
                key={sk.id}
                title={sk.description}
                className="flex items-center gap-1 rounded bg-slate-800/90 px-2 py-0.5 text-slate-200"
              >
                <SpriteImage src={sk.chibi} alt={sk.ownerName} className="h-4 w-4" />
                {sk.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Transient Phase / Entrance / Outcome Banner (non-blocking over characters) */}
      <AnimatePresence>
        {((bossPhase !== 'dialogue' && entranceActive) ||
          enemyTurnAnimating ||
          (combat.status !== 'active' && !showOutcomeModal)) && (
          <motion.div
            key={
              bossPhase !== 'dialogue' && entranceActive
                ? 'banner-entrance'
                : combat.status === 'victory'
                  ? 'banner-victory'
                  : combat.status === 'defeat'
                    ? 'banner-defeat'
                    : 'banner-enemy-turn'
            }
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-none absolute top-14 left-1/2 z-20 -translate-x-1/2"
          >
            <div
              className={`rounded-full border px-5 py-1.5 text-xs font-bold tracking-wide shadow-lg backdrop-blur-md ${
                bossPhase !== 'dialogue' && entranceActive
                  ? 'border-amber-400/70 bg-amber-950/90 text-amber-200'
                  : combat.status === 'victory'
                    ? 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200'
                    : combat.status === 'defeat'
                      ? 'border-rose-500/70 bg-rose-950/90 text-rose-200'
                      : 'border-rose-400/60 bg-slate-950/90 text-rose-200'
              }`}
            >
              {bossPhase !== 'dialogue' && entranceActive
                ? '强敌登场 · 战斗开始！'
                : combat.status === 'victory'
                  ? '敌方防线瓦解 · 战斗胜利！'
                  : combat.status === 'defeat'
                    ? '生命值归零 · 行动受挫…'
                    : '敌方行动中…'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Arena: Player Left vs Enemies Right */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1360px] flex-1 grid-cols-1 items-center gap-6 px-4 py-4 md:grid-cols-12 lg:px-8">
        {/* Left: Player Unit */}
        <motion.div
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center justify-center md:col-span-5"
        >
          <div className="relative flex flex-col items-center">
            <div
              data-player-pose={combat.playerAnimState}
              className={`h-48 w-48 transition-filter duration-200 sm:h-56 sm:w-56 ${
                combat.playerAnimState === 'defeated'
                  ? 'animate-defeat-slump'
                  : combat.playerAnimState === 'attack'
                    ? 'animate-lunge-right'
                    : combat.playerAnimState === 'hurt'
                      ? 'animate-hit-shake brightness-110'
                      : 'animate-float-idle'
              }`}
            >
              <SpriteImage
                src={playerSprite}
                alt={classDef.name}
                className="h-full w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.7)]"
              />
            </div>

            {/* Player Vital Box */}
            <div className="mt-2 w-64 rounded-xl border border-slate-700/80 bg-slate-950/90 p-3 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs font-bold text-white">
                <span>{classDef.name}</span>
                <span className="font-mono-num text-amber-300">攻击 {effectiveAtk}</span>
              </div>
              <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-rose-500 transition-all duration-300 ease-out"
                  style={{ width: `${Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100))}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs font-mono-num">
                <span className="flex items-center gap-1 text-rose-300">
                  <Heart className="h-3.5 w-3.5" /> {run.hp} / {run.maxHp}
                </span>
                <span className="flex items-center gap-1 text-sky-300">
                  <Shield className="h-3.5 w-3.5" /> 护盾 {combat.playerShield}
                </span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right: Enemy Units (clean stage silhouettes, no distracting outer box) */}
        <div className="flex flex-wrap items-end justify-center gap-6 md:col-span-7">
          {combat.enemies.map((enemy, idx) => {
            const def = ENEMIES[enemy.defId];
            const isDead = enemy.hp <= 0;
            const isSelected = enemy.uid === effectiveTargetUid && !isDead;
            const effectivePose =
              bossPhase === 'dialogue' && enemy.animState === 'entrance'
                ? 'idle'
                : enemy.animState;

            const spriteSrc =
              effectivePose === 'defeated' && def.sprites.defeated
                ? def.sprites.defeated
                : effectivePose === 'entrance' && def.sprites.entrance
                  ? def.sprites.entrance
                  : effectivePose === 'hurt' && def.sprites.hurt
                    ? def.sprites.hurt
                    : effectivePose === 'skill' && def.sprites.skill
                      ? def.sprites.skill
                      : effectivePose === 'attack' && def.sprites.attack
                        ? def.sprites.attack
                        : def.sprites.idle;

            const animClass =
              effectivePose === 'defeated' || isDead
                ? 'animate-defeat-slump'
                : effectivePose === 'entrance'
                  ? 'animate-entrance-drop'
                  : effectivePose === 'attack' || effectivePose === 'skill'
                    ? 'animate-lunge-left'
                    : effectivePose === 'hurt'
                      ? 'animate-hit-shake brightness-110'
                      : 'animate-float-idle';

            const deadFadeClass =
              isDead && combat.status === 'victory' && !showOutcomeModal
                ? 'opacity-90'
                : isDead
                  ? 'opacity-45'
                  : '';

            return (
              <motion.div
                key={enemy.uid}
                data-enemy-unit={enemy.defId}
                data-enemy-pose={effectivePose}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setInspectedEnemyUid(enemy.uid);
                }}
                initial={{ opacity: 0, x: 24, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                transition={{
                  duration: 0.34,
                  delay: idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`relative flex flex-col items-center transition-opacity duration-200 ${deadFadeClass}`}
              >
                {/* Intent Badge */}
                {!isDead && (
                  <div
                    className={`mb-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold font-mono-num backdrop-blur-xs transition-colors ${
                      enemy.intent.kind === 'attack'
                        ? 'border-rose-500/60 bg-rose-950/90 text-rose-200'
                        : enemy.intent.kind === 'skill'
                          ? 'border-amber-500/60 bg-amber-950/90 text-amber-200'
                          : 'border-sky-500/60 bg-sky-950/90 text-sky-200'
                    }`}
                  >
                    意图：{enemy.intent.label}
                  </div>
                )}

                <motion.button
                  type="button"
                  disabled={isDead}
                  onClick={() => setSelectedEnemyUid(enemy.uid)}
                  aria-label={`选择目标 ${enemy.name}（右键查看详情）`}
                  whileHover={!isDead ? { y: -4 } : undefined}
                  whileTap={!isDead ? { scale: 0.98 } : undefined}
                  className={`relative flex flex-col items-center bg-transparent p-1 focus:outline-none ${
                    isDead ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <div
                    className={`${
                      def.tier.startsWith('boss') ? 'h-48 w-48 sm:h-52 sm:w-52' : 'h-36 w-36 sm:h-40 sm:w-40'
                    } ${animClass}`}
                  >
                    <SpriteImage
                      src={spriteSrc}
                      alt={enemy.name}
                      flipX={true}
                      className={`h-full w-full transition-all duration-200 ${
                        isSelected
                          ? 'drop-shadow-[0_12px_22px_rgba(245,158,11,0.32)]'
                          : 'drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)]'
                      }`}
                    />
                  </div>
                  {/* Subtle ground contact shadow / target aura at feet */}
                  <div
                    className={`-mt-2 h-3 rounded-full transition-all duration-200 ${
                      def.tier.startsWith('boss') ? 'w-36' : 'w-24'
                    } ${
                      isSelected
                        ? 'bg-amber-400/35 blur-[5px]'
                        : 'bg-black/45 blur-[4px]'
                    }`}
                  />
                </motion.button>

                {/* Enemy Stats Bar */}
                <button
                  type="button"
                  disabled={isDead}
                  onClick={() => setSelectedEnemyUid(enemy.uid)}
                  className={`mt-2 w-44 rounded-lg border p-2 text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-amber-400/85 bg-slate-950/95 shadow-[0_0_16px_rgba(245,158,11,0.2)] cursor-pointer'
                      : 'border-slate-800 bg-slate-950/90 hover:border-slate-600'
                  } ${isDead ? 'cursor-default' : 'cursor-pointer'}`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-bold text-white">
                    <span className="truncate">{enemy.name}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {isSelected && (
                        <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-bold text-amber-300">
                          目标
                        </span>
                      )}
                      {enemy.shield > 0 && (
                        <span className="font-mono-num text-sky-300">盾 {enemy.shield}</span>
                      )}
                    </div>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-amber-500 transition-all duration-300 ease-out"
                      style={{
                        width: `${Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] font-mono-num text-slate-300">
                    <span>
                      HP {enemy.hp}/{enemy.maxHp}
                    </span>
                    <span className="text-amber-300">
                      {enemy.weak > 0 ? `虚弱${enemy.weak} ` : ''}
                      {enemy.vulnerable > 0 ? `易伤${enemy.vulnerable}` : ''}
                    </span>
                  </div>
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Bottom Dock: Log, Energy, Cards, AI Girl Skills, Items */}
      <div className="relative z-10 border-t border-slate-800 bg-[#0D1119]/95 px-4 py-3 backdrop-blur-md lg:px-8">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-3">
          {/* Controls & Energy & Items Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-amber-500/60 bg-amber-950/70 px-3.5 py-1.5 font-mono-num">
                <Zap className="h-4 w-4 text-amber-400" />
                <span className="text-sm font-bold text-amber-200">
                  能量 {combat.energy} / {combat.maxEnergy}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono-num text-slate-400">
                <span>牌库 {combat.drawPile.length}</span>
                <span>弃牌 {combat.discardPile.length}</span>
              </div>

              {/* Items Bar */}
              {run.items.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 border-l border-slate-800 pl-3">
                  <Package className="h-3.5 w-3.5 text-sky-400" />
                  {run.items.map((itemId, idx) => {
                    const item = ITEMS[itemId];
                    return (
                      <motion.button
                        key={`${itemId}-${idx}`}
                        type="button"
                        disabled={controlsLocked}
                        whileHover={!controlsLocked ? { y: -2 } : undefined}
                        whileTap={!controlsLocked ? { scale: 0.96 } : undefined}
                        onClick={() => onUseItem(idx)}
                        title={item.description}
                        className="rounded border border-sky-700/70 bg-sky-950/60 px-2.5 py-1 text-xs font-medium text-sky-200 transition-colors hover:bg-sky-900 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {item.name}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden max-w-md truncate text-xs text-slate-400 lg:block">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`${combat.logs.length}-${combat.logs[combat.logs.length - 1] ?? ''}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="inline-block"
                  >
                    {combat.logs[combat.logs.length - 1]}
                  </motion.span>
                </AnimatePresence>
              </div>
              <motion.button
                type="button"
                onClick={onEndTurn}
                disabled={controlsLocked}
                whileHover={!controlsLocked ? { scale: 1.03 } : undefined}
                whileTap={!controlsLocked ? { scale: 0.97 } : undefined}
                className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-bold text-white shadow transition-colors hover:bg-rose-500 disabled:opacity-50 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                结束回合
              </motion.button>
            </div>
          </div>

          {/* Cards + Active AI Skill Cards */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            {/* Hand of Combat Cards */}
            <div className="flex flex-wrap items-center gap-2.5">
              <AnimatePresence initial={false}>
                {combat.hand.map((card) => {
                  const cost = getCardCost(card, combat);
                  const playable = !controlsLocked && combat.energy >= cost;
                  const estDamage =
                    card.type === 'attack'
                      ? Math.round((card.atkScale ?? 0) * effectiveAtk + (card.flatDamage ?? 0))
                      : 0;

                  return (
                    <motion.button
                      key={card.uid}
                      layout
                      type="button"
                      disabled={!playable}
                      initial={{ opacity: 0, y: 14, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -12, scale: 0.92 }}
                      transition={{ duration: 0.18 }}
                      whileHover={playable ? { y: -6, scale: 1.03 } : undefined}
                      whileTap={playable ? { scale: 0.97 } : undefined}
                      onClick={() => onPlayCard(card.uid, effectiveTargetUid)}
                      className={`flex w-36 flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                        playable
                          ? card.type === 'attack'
                            ? 'border-rose-400/70 bg-slate-900 text-slate-100 hover:border-amber-300 cursor-pointer'
                            : 'border-sky-400/70 bg-slate-900 text-slate-100 hover:border-sky-300 cursor-pointer'
                          : 'border-slate-800 bg-slate-950/80 text-slate-500 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-xs font-bold text-white">{card.name}</span>
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[11px] font-bold font-mono-num text-slate-950">
                          {cost}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {card.type === 'attack' ? '攻击卡牌' : '防御/技能卡牌'}
                        {card.type === 'attack' &&
                          ` · 预计 ${estDamage}${card.hits ? `×${card.hits}` : ''}`}
                      </div>
                      <p className="mt-2 text-[11px] leading-snug text-slate-300">
                        {card.description}
                      </p>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>

            {/* Active AI Girl Skill Cards */}
            {activeSkills.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-2 lg:border-t-0 lg:border-l lg:pl-4 lg:pt-0">
                {activeSkills.map((sk) => {
                  const cd = combat.skillCooldowns[sk.id] ?? 0;
                  const canUse = !controlsLocked && cd === 0 && combat.energy >= sk.cost;
                  return (
                    <SkillCard
                      key={sk.id}
                      skill={sk}
                      compact
                      cooldownRemaining={cd}
                      canActivate={canUse}
                      onActivate={() => onActivateSkill(sk.id, effectiveTargetUid)}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Victory Reward Modal (appears smoothly after defeated sprite showcase) */}
      <AnimatePresence>
        {combat.status === 'victory' && combat.reward && showOutcomeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-amber-500/40 bg-[#111622] p-6 text-slate-100 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="font-display text-2xl font-bold text-amber-300">
                    战斗胜利 · 战利品结算
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    第 {combat.floor} 层 · 第 {combat.step} 步
                    {combat.reward.noDamageTaken
                      ? ' · 无伤通关！Skill 概率提升且基础奖励提升至 110%'
                      : ''}
                  </p>
                </div>
                <Sparkles className="h-6 w-6 text-amber-400" />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-sm font-mono-num sm:grid-cols-3">
                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                  <div className="text-xs text-slate-400">获得金币</div>
                  <div className="mt-1 font-bold text-amber-300">+{combat.reward.gold}</div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                  <div className="text-xs text-slate-400">生命回复</div>
                  <div className="mt-1 font-bold text-rose-300">+{combat.reward.hpHeal}</div>
                </div>
                {combat.reward.atkGain > 0 && (
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                    <div className="text-xs text-slate-400">攻击力加成</div>
                    <div className="mt-1 flex items-center gap-1 font-bold text-amber-400">
                      <Sword className="h-3.5 w-3.5" /> +{combat.reward.atkGain}
                    </div>
                  </div>
                )}
                {combat.reward.shieldGain > 0 && (
                  <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
                    <div className="text-xs text-slate-400">初始护盾加成</div>
                    <div className="mt-1 font-bold text-sky-300">+{combat.reward.shieldGain}</div>
                  </div>
                )}
                {combat.reward.item && (
                  <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900 p-3 sm:col-span-1">
                    <div className="text-xs text-slate-400">获得道具</div>
                    <div className="mt-1 font-bold text-sky-200">
                      {ITEMS[combat.reward.item].name}
                    </div>
                  </div>
                )}
              </div>

              {combat.reward.skill && (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-slate-900/70 p-4">
                  <div className="mb-2 text-xs font-semibold text-amber-300">
                    解锁新的 AI 娘 Skill 卡片！
                  </div>
                  <SkillCard skill={combat.reward.skill} />
                </div>
              )}

              <div className="mt-4">
                <div className="mb-2 text-xs font-medium text-slate-300">
                  可选：额外将 1 张战术卡牌加入牌库（也可跳过）
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {combat.reward.cardChoices.map((card) => {
                    const chosen = pickedCardId === card.id;
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setPickedCardId(chosen ? null : card.id)}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          chosen
                            ? 'border-amber-400 bg-amber-950/50 scale-[1.02]'
                            : 'border-slate-700 bg-slate-900 hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs font-bold text-white">
                          <span>{card.name}</span>
                          <span className="font-mono-num text-amber-300">{card.cost}费</span>
                        </div>
                        <p className="mt-1.5 text-[11px] text-slate-300">{card.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const chosen =
                      combat.reward?.cardChoices.find((c) => c.id === pickedCardId) ?? null;
                    onClaimReward(chosen);
                  }}
                  className="rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 cursor-pointer"
                >
                  收下奖励并继续爬塔
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Defeat Overlay (appears smoothly after player defeated sprite showcase) */}
      <AnimatePresence>
        {combat.status === 'defeat' && showOutcomeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#120F16] p-6 text-center shadow-2xl"
            >
              <h3 className="font-display text-2xl font-bold text-rose-400">行动失败</h3>
              <p className="mt-3 text-sm text-slate-300">
                你在第 {combat.floor} 层 · 第 {combat.step} 步耗尽了全部生命值。图鉴与已解锁角色进度已自动保存。
              </p>
              <button
                type="button"
                onClick={onDefeatReturn}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-rose-500 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                返回主界面
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Boss Pre-Battle Declaration Bubble (bottom-center, locks controls before entrance animation) */}
      <AnimatePresence>
        {bossPhase === 'dialogue' &&
          primaryBoss &&
          bossOpeningLine &&
          combat.status === 'active' && (
            <motion.div
              key={`boss-opening-${primaryBoss.uid}`}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={advanceBossDialogue}
              role="dialog"
              aria-label="首领战前宣言"
              className="fixed bottom-6 left-1/2 z-40 w-[min(92vw,720px)] -translate-x-1/2 cursor-pointer"
            >
              <div className="flex items-center gap-4 rounded-2xl border border-amber-400/60 bg-[#0C111C]/95 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.85)] backdrop-blur-md sm:p-5">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-amber-500/40 bg-slate-950 sm:h-20 sm:w-20">
                  <img
                    src={ENEMIES[primaryBoss.defId].portrait}
                    alt={primaryBoss.name}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-slate-950">
                        首领战前宣言
                      </span>
                      <span className="font-display text-sm font-bold text-amber-200 sm:text-base">
                        {primaryBoss.name}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                      点击继续战斗
                      <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-100 sm:text-base">
                    {bossOpeningLine}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
      </AnimatePresence>

      {/* Combat Right-Click Enemy Detail Modal */}
      <EnemyDetailModal
        enemy={inspectedEnemy}
        difficulty={run.difficulty}
        floor={combat.floor}
        onClose={() => setInspectedEnemyUid(null)}
      />
    </motion.div>
  );
};
