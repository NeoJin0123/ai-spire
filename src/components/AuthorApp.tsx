import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Award,
  BookOpen,
  Compass,
  Download,
  Film,
  FlaskConical,
  HeartPulse,
  Image as ImageIcon,
  Layers,
  Map as MapIcon,
  Play,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { ALL_ITEM_IDS, ITEMS } from '../data/cardsAndItems';
import { PLAYER_CLASSES } from '../data/characters';
import { ENEMIES } from '../data/enemies';
import { CG_CATALOG, ENDINGS, REST_SCENES, STORY_EVENTS } from '../data/events';
import { AI_SKILLS } from '../data/skills';
import {
  activateAiSkill,
  checkCombatVictory,
  clearCombatEntrance,
  endPlayerTurn,
  playCard,
  resetCombatTransientPoses,
  startCombat,
  useItemInCombat,
} from '../game/combatEngine';
import { updateFloor5BossInFloors } from '../game/mapGenerator';
import { pickStoryEventForNode } from '../game/eventSelector';
import { createRng, pickRandom } from '../game/rng';
import {
  CardDef,
  Difficulty,
  EndingRoute,
  EnemyId,
  ItemId,
  MapNode,
  PlayerClassId,
  RestSceneId,
  RunSaveState,
  ShopOffer,
  SkillDef,
} from '../types/game';
import { BgmTrackId, soundFx } from '../utils/audio';
import {
  AUTHOR_STAGE_PRESETS,
  AuthorBuildConfig,
  buildFullAuthorProgress,
  createAuthorRunBase,
  launchAuthorCombat,
  launchAuthorEvent,
  launchAuthorRest,
  launchAuthorShop,
} from '../utils/authorPresets';
import { CombatView } from './CombatView';
import { CompendiumModal } from './CompendiumModal';
import { EndingModal } from './EndingModal';
import { EndingRecollectionModal } from './EndingRecollectionModal';
import { EventView } from './EventView';
import { GalleryModal } from './GalleryModal';
import { PromoTrailer } from './PromoTrailer';
import { RestView } from './RestView';
import { ShopView } from './ShopView';
import { SkillCard } from './SkillCard';
import { SpireMap } from './SpireMap';

function grantSkillInSandbox(run: RunSaveState, skill: SkillDef): RunSaveState {
  if (run.skills.some((s) => s.id === skill.id)) return run;
  let next = { ...run, skills: [...run.skills, skill] };
  if (skill.id === 'qwen-wealthy') {
    next.gold += 45;
  }
  if (skill.id === 'claude-peak') {
    next.atk += 3;
    next.maxHp = Math.max(15, next.maxHp - 5);
    next.hp = Math.min(next.hp, next.maxHp);
  }
  return next;
}

const DEFAULT_CONFIG: AuthorBuildConfig = {
  playerClass: 'normal-user',
  difficulty: 'normal',
  hp: PLAYER_CLASSES['normal-user'].maxHp,
  maxHp: PLAYER_CLASSES['normal-user'].maxHp,
  atk: PLAYER_CLASSES['normal-user'].baseAtk,
  shield: PLAYER_CLASSES['normal-user'].baseShield,
  gold: 200,
  skillIds: ['ds-eat-rice', 'gemini-good-morning', 'claude-academic-breakthrough'],
  items: ['energy-pack', 'nano-gel', 'emp-grenade'],
};

export default function AuthorApp() {
  const fullProgress = useMemo(() => buildFullAuthorProgress(), []);
  const [config, setConfig] = useState<AuthorBuildConfig>(DEFAULT_CONFIG);
  const [run, setRun] = useState<RunSaveState | null>(null);
  const [endingPreview, setEndingPreview] = useState<{
    route: EndingRoute;
    newlyUnlockedClass: PlayerClassId | null;
  } | null>(null);
  const [previewUnlockClass, setPreviewUnlockClass] = useState<PlayerClassId | 'none'>('none');

  const [stageTab, setStageTab] = useState<'presets' | 'custom' | 'restshop' | 'map'>('presets');
  const [customFloor, setCustomFloor] = useState<number>(3);
  const [customEnemies, setCustomEnemies] = useState<EnemyId[]>(['terminator-claude']);
  const [showSkillPicker, setShowSkillPicker] = useState(false);

  const [showCompendium, setShowCompendium] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showRecollection, setShowRecollection] = useState(false);
  const [showPromo, setShowPromo] = useState(false);
  const [showDeckModal, setShowDeckModal] = useState(false);
  const [muted, setMuted] = useState(false);

  const resolveAuthorBgm = useCallback((): BgmTrackId => {
    if (!run) return 'title';
    if (run.screen === 'map') return 'map';
    if (run.screen === 'combat') {
      if (run.activeCombat?.isBoss) return 'combat-boss';
      if (run.activeCombat?.isElite) return 'combat-elite';
      return 'combat-normal';
    }
    if (run.screen === 'rest') {
      return run.activeRest?.sceneId === 'ernie-hospital' ? 'rest-ernie' : 'rest-normal';
    }
    if (run.screen === 'shop') return 'shop';
    if (run.screen === 'event') return 'event';
    if (run.screen === 'ending' && endingPreview) return endingPreview.route;
    return 'title';
  }, [run, endingPreview]);

  useEffect(() => {
    if (showRecollection) return;
    soundFx.setBgm(resolveAuthorBgm());
  }, [showRecollection, resolveAuthorBgm]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [run?.screen, run?.currentNodeId, run?.activeCombat?.floor, run?.activeCombat?.step]);

  const handleClassSwitch = (clsId: PlayerClassId) => {
    const def = PLAYER_CLASSES[clsId];
    setConfig((prev) => ({
      ...prev,
      playerClass: clsId,
      hp: def.maxHp,
      maxHp: def.maxHp,
      atk: def.baseAtk,
      shield: def.baseShield,
    }));
  };

  const applyGodLoadout = () => {
    setConfig((prev) => ({
      ...prev,
      hp: 150,
      maxHp: 150,
      atk: 30,
      shield: 30,
      gold: 999,
      skillIds: AI_SKILLS.map((s) => s.id),
      items: ['energy-pack', 'nano-gel', 'emp-grenade', 'armor-plate', 'overclock-cap'],
    }));
  };

  const resetDefaultLoadout = () => {
    setConfig(DEFAULT_CONFIG);
  };

  const toggleSkill = (skillId: string) => {
    setConfig((prev) => {
      const exists = prev.skillIds.includes(skillId);
      return {
        ...prev,
        skillIds: exists
          ? prev.skillIds.filter((id) => id !== skillId)
          : [...prev.skillIds, skillId],
      };
    });
  };

  const addItemToConfig = (itemId: ItemId) => {
    setConfig((prev) => ({
      ...prev,
      items: [...prev.items, itemId].slice(0, 6),
    }));
  };

  const removeItemAt = (index: number) => {
    setConfig((prev) => ({
      ...prev,
      items: prev.items.filter((_, idx) => idx !== index),
    }));
  };

  const addCustomEnemy = (id: EnemyId) => {
    setCustomEnemies((prev) => (prev.length >= 3 ? [...prev.slice(1), id] : [...prev, id]));
  };

  const removeCustomEnemyAt = (idx: number) => {
    setCustomEnemies((prev) => prev.filter((_, i) => i !== idx));
  };

  // Sandbox Launchers (no writes to player localStorage!)
  const openCombatPreset = (
    floor: number,
    enemyIds: EnemyId[],
    isBoss: boolean,
    isElite: boolean
  ) => {
    setEndingPreview(null);
    const next = launchAuthorCombat(config, { floor, enemyIds, isBoss, isElite });
    setRun(next);
    soundFx.playSkill();
  };

  const openRestPreview = (sceneId: RestSceneId) => {
    setEndingPreview(null);
    setRun(launchAuthorRest(config, sceneId));
    soundFx.playHeal();
  };

  const openShopPreview = () => {
    setEndingPreview(null);
    setRun(launchAuthorShop(config));
    soundFx.playCard();
  };

  const openFloorMapPreview = (floor: number, route: EndingRoute = 'ending1') => {
    setEndingPreview(null);
    const base = createAuthorRunBase(config, floor, route);
    base.floors = updateFloor5BossInFloors(base.floors, route);
    setRun(base);
  };

  const openEventPreview = (evId: string) => {
    const ev = STORY_EVENTS.find((e) => e.id === evId);
    if (!ev) return;
    setEndingPreview(null);
    setRun(launchAuthorEvent(config, ev));
    soundFx.playSkill();
  };

  const openEndingPreview = (route: EndingRoute) => {
    const dummyRun = createAuthorRunBase(config, route === 'ending3' ? 6 : 5, route);
    dummyRun.screen = 'ending';
    setRun(dummyRun);
    setEndingPreview({
      route,
      newlyUnlockedClass: previewUnlockClass === 'none' ? null : previewUnlockClass,
    });
    soundFx.playVictory();
  };

  const backToConsole = () => {
    setRun(null);
    setEndingPreview(null);
  };

  // Advance inside sandbox if author clicks map nodes or finishes encounters
  const advanceSandboxNode = (currRun: RunSaveState): RunSaveState => {
    const floorMap = currRun.floors.find((f) => f.floor === currRun.currentFloor);
    if (!floorMap) return currRun;
    const clearedNode = floorMap.nodes.find((n) => n.id === currRun.currentNodeId);
    const updatedFloors = currRun.floors.map((f) =>
      f.floor !== currRun.currentFloor
        ? f
        : {
            ...f,
            nodes: f.nodes.map((n) =>
              n.id === currRun.currentNodeId ? { ...n, cleared: true } : n
            ),
          }
    );

    const isLast = clearedNode && clearedNode.step >= floorMap.steps;
    if (isLast && currRun.currentFloor === 5) {
      if (currRun.endingRoute === 'ending3') {
        return {
          ...currRun,
          floors: updatedFloors,
          currentFloor: 6,
          currentStep: 1,
          currentNodeId: null,
          screen: 'map',
          activeCombat: null,
          activeRest: null,
          activeShop: null,
          activeEvent: null,
        };
      }
      setEndingPreview({
        route: currRun.endingRoute,
        newlyUnlockedClass: null,
      });
      return { ...currRun, floors: updatedFloors, screen: 'ending', activeCombat: null };
    }

    if (isLast && currRun.currentFloor === 6) {
      setEndingPreview({ route: 'ending3', newlyUnlockedClass: null });
      return { ...currRun, floors: updatedFloors, screen: 'ending', activeCombat: null };
    }

    if (isLast && currRun.currentFloor < 5) {
      return {
        ...currRun,
        floors: updatedFloors,
        currentFloor: currRun.currentFloor + 1,
        currentStep: 1,
        currentNodeId: null,
        screen: 'map',
        activeCombat: null,
        activeRest: null,
        activeShop: null,
        activeEvent: null,
      };
    }

    // If launched directly into combat/rest/shop/event without a map node selected, stay in map
    return {
      ...currRun,
      floors: updatedFloors,
      currentStep: clearedNode ? clearedNode.step + 1 : currRun.currentStep,
      screen: 'map',
      activeCombat: null,
      activeRest: null,
      activeShop: null,
      activeEvent: null,
    };
  };

  const handleSelectMapNode = (node: MapNode) => {
    if (!run) return;
    const rng = createRng(run.seed + node.floor * 100 + node.step * 17 + node.lane);
    const baseUpdated: RunSaveState = {
      ...run,
      currentNodeId: node.id,
      currentStep: node.step,
      visitedNodeIds: [...run.visitedNodeIds, node.id],
    };

    if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
      const started = startCombat(baseUpdated, {
        floor: node.floor,
        step: node.step,
        enemyIds: node.enemyIds ?? ['rogue-robot'],
        weight: node.encounterWeight ?? 2,
        isBoss: node.type === 'boss',
        isElite: node.type === 'elite',
        seed: Math.floor(rng() * 1000000),
      });
      setRun({ ...started.run, screen: 'combat', activeCombat: started.combat });
      return;
    }

    if (node.type === 'rest') {
      const sceneId: RestSceneId = rng() < 0.05 ? 'ernie-hospital' : rng() < 0.5 ? 'qwen-house' : 'grok-shelter';
      const scene = REST_SCENES[sceneId];
      const unowned = AI_SKILLS.filter((s) => !baseUpdated.skills.some((x) => x.id === s.id));
      setRun({
        ...baseUpdated,
        screen: 'rest',
        activeRest: {
          sceneId,
          cgId: scene.cgId,
          title: scene.title,
          narrative: scene.narrative,
          picksRemaining: scene.picks,
          pickedOptions: [],
          randomSkillOffer: pickRandom(unowned.length > 0 ? unowned : AI_SKILLS, rng),
          randomItemOffer: pickRandom(ALL_ITEM_IDS, rng),
        },
      });
      return;
    }

    if (node.type === 'shop') {
      const shopRun = launchAuthorShop({
        ...config,
        hp: baseUpdated.hp,
        maxHp: baseUpdated.maxHp,
        atk: baseUpdated.atk,
        shield: baseUpdated.shield,
        gold: baseUpdated.gold,
        skillIds: baseUpdated.skills.map((s) => s.id),
        items: baseUpdated.items,
      });
      setRun({ ...baseUpdated, screen: 'shop', activeShop: shopRun.activeShop });
      return;
    }

    const chosenEvent = pickStoryEventForNode(STORY_EVENTS, baseUpdated, node.floor, rng);
    setRun({
      ...baseUpdated,
      seenEvents: [...baseUpdated.seenEvents, chosenEvent.id],
      screen: 'event',
      activeEvent: {
        id: chosenEvent.id,
        title: chosenEvent.title,
        guestAi: chosenEvent.guestAi,
        guestAis: chosenEvent.guestAis,
        narrative: chosenEvent.narrative,
        choices: chosenEvent.choices.map((c) => ({
          id: c.id,
          label: c.label,
          hint: c.hint,
          specialRoute: c.specialRoute,
        })),
        resolvedText: null,
        grantedSkill: null,
        grantedItem: null,
      },
    });
  };

  // Combat Handlers
  const handlePlayCard = (cardUid: string, targetUid: string | null) => {
    if (!run || !run.activeCombat) return;
    const card = run.activeCombat.hand.find((c) => c.uid === cardUid);
    const res = playCard(run, run.activeCombat, cardUid, targetUid, Date.now() % 1000000);
    if (card?.type === 'attack') soundFx.playHit();
    else soundFx.playShield();
    if (res.combat.status === 'victory') soundFx.playVictory();
    setRun({ ...res.run, activeCombat: res.combat });
  };

  const handleActivateSkill = (skillId: string, targetUid: string | null) => {
    if (!run || !run.activeCombat) return;
    const res = activateAiSkill(run, run.activeCombat, skillId, targetUid, Date.now() % 1000000);
    soundFx.playSkill();
    if (res.combat.status === 'victory') soundFx.playVictory();
    setRun({ ...res.run, activeCombat: res.combat });
  };

  const handleUseItem = (itemIndex: number) => {
    if (!run || !run.activeCombat) return;
    const res = useItemInCombat(run, run.activeCombat, itemIndex, Date.now() % 1000000);
    soundFx.playHeal();
    if (res.combat.status === 'victory') soundFx.playVictory();
    setRun({ ...res.run, activeCombat: res.combat });
  };

  const handleEndTurn = () => {
    if (!run || !run.activeCombat) return;
    const res = endPlayerTurn(run, run.activeCombat, Date.now() % 1000000);
    if (res.combat.status === 'defeat') soundFx.playDefeat();
    else soundFx.playCard();
    setRun({ ...res.run, activeCombat: res.combat });
  };

  const handleFinishCombatEntrance = useCallback(() => {
    setRun((prev) => {
      if (!prev || !prev.activeCombat) return prev;
      const nextCombat = clearCombatEntrance(prev.activeCombat);
      if (nextCombat === prev.activeCombat) return prev;
      return { ...prev, activeCombat: nextCombat };
    });
  }, []);

  const handleClearCombatPoses = useCallback(() => {
    setRun((prev) => {
      if (!prev || !prev.activeCombat) return prev;
      const nextCombat = resetCombatTransientPoses(prev.activeCombat);
      if (nextCombat === prev.activeCombat) return prev;
      return { ...prev, activeCombat: nextCombat };
    });
  }, []);

  const handleClaimCombatReward = (chosenCard: CardDef | null) => {
    if (!run || !run.activeCombat?.reward) return;
    const rw = run.activeCombat.reward;
    let next: RunSaveState = {
      ...run,
      gold: run.gold + rw.gold,
      atk: run.atk + rw.atkGain,
      hp: Math.min(run.maxHp, run.hp + rw.hpHeal),
      shield: run.shield + rw.shieldGain,
      items: rw.item ? [...run.items, rw.item].slice(0, 6) : run.items,
      deck: chosenCard ? [...run.deck, chosenCard] : run.deck,
    };
    if (rw.skill) {
      next = grantSkillInSandbox(next, rw.skill);
    }
    if (run.currentNodeId) {
      setRun(advanceSandboxNode(next));
    } else {
      backToConsole();
    }
  };

  // Author Combat Debug Helpers
  const handleAuthorFullHealAndEnergy = () => {
    if (!run || !run.activeCombat) return;
    setRun({
      ...run,
      hp: run.maxHp,
      activeCombat: {
        ...run.activeCombat,
        energy: Math.max(run.activeCombat.maxEnergy, 6),
        playerShield: run.activeCombat.playerShield + 50,
        skillCooldowns: {},
        logs: [...run.activeCombat.logs, '[作者调试] 已恢复满生命、能量并附加 50 护盾，冷却已重置。'],
      },
    });
    soundFx.playHeal();
  };

  const handleAuthorInstantWin = () => {
    if (!run || !run.activeCombat) return;
    const wipedCombat = {
      ...run.activeCombat,
      enemies: run.activeCombat.enemies.map((e) => ({
        ...e,
        hp: 0,
        shield: 0,
        animState: 'defeated' as const,
      })),
      logs: [...run.activeCombat.logs, '[作者调试] 触发一键清场，正在生成战斗结算。'],
    };
    const res = checkCombatVictory(run, wipedCombat, Date.now() % 1000000);
    soundFx.playVictory();
    setRun({ ...res.run, activeCombat: res.combat });
  };

  // Rest / Shop / Event Handlers
  const handleRestPick = (option: 'heal' | 'item' | 'skill') => {
    if (!run || !run.activeRest || run.activeRest.picksRemaining <= 0) return;
    const rest = run.activeRest;
    let next = { ...run };
    if (option === 'heal') {
      const healAmount = Math.max(18, Math.round(next.maxHp * 0.35));
      next.hp = Math.min(next.maxHp, next.hp + healAmount);
      soundFx.playHeal();
    } else if (option === 'item') {
      next.items = [...next.items, rest.randomItemOffer].slice(0, 6);
      soundFx.playCard();
    } else {
      next = grantSkillInSandbox(next, rest.randomSkillOffer);
      soundFx.playSkill();
    }
    setRun({
      ...next,
      activeRest: {
        ...rest,
        picksRemaining: rest.picksRemaining - 1,
        pickedOptions: [...rest.pickedOptions, option],
      },
    });
  };

  const handleBuyOffer = (offerId: string) => {
    if (!run || !run.activeShop) return;
    const offer = run.activeShop.offers.find((o) => o.id === offerId);
    if (!offer || offer.sold || run.gold < offer.price) return;
    let next: RunSaveState = {
      ...run,
      gold: run.gold - offer.price,
      activeShop: {
        offers: run.activeShop.offers.map((o) => (o.id === offerId ? { ...o, sold: true } : o)),
      },
    };
    if (offer.kind === 'skill' && offer.skill) next = grantSkillInSandbox(next, offer.skill);
    else if (offer.kind === 'atk' && offer.value) next.atk += offer.value;
    else if (offer.kind === 'shield' && offer.value) next.shield += offer.value;
    else if (offer.kind === 'heal' && offer.value) next.hp = Math.min(next.maxHp, next.hp + offer.value);
    else if (offer.kind === 'item' && offer.itemId) next.items = [...next.items, offer.itemId].slice(0, 6);
    soundFx.playCard();
    setRun(next);
  };

  const handleSelectEventChoice = (choiceId: string) => {
    if (!run || !run.activeEvent) return;
    const evDef = STORY_EVENTS.find((e) => e.id === run.activeEvent!.id);
    const chDef = evDef?.choices.find((c) => c.id === choiceId);
    if (!evDef || !chDef) return;
    const rng = createRng(run.seed + 77);
    let next = { ...run };
    let grantedSkill: SkillDef | null = null;
    let grantedItem: ItemId | null = null;
    if (chDef.specialRoute) {
      next.endingRoute = chDef.specialRoute;
      next.floors = updateFloor5BossInFloors(next.floors, chDef.specialRoute);
      soundFx.playSkill();
    } else {
      if (chDef.goldDelta) next.gold = Math.max(0, next.gold + chDef.goldDelta);
      if (chDef.maxHpDelta) next.maxHp += chDef.maxHpDelta;
      if (chDef.hpDelta) next.hp = Math.min(next.maxHp, Math.max(1, next.hp + chDef.hpDelta));
      if (chDef.atkDelta) next.atk += chDef.atkDelta;
      if (chDef.shieldDelta) next.shield += chDef.shieldDelta;
      if (chDef.grantRandomItem) {
        grantedItem = pickRandom(ALL_ITEM_IDS, rng);
        next.items = [...next.items, grantedItem].slice(0, 6);
      }
      if (chDef.grantRandomSkill) {
        const unowned = AI_SKILLS.filter((s) => !next.skills.some((x) => x.id === s.id));
        const sk = pickRandom(unowned.length > 0 ? unowned : AI_SKILLS, rng);
        grantedSkill = sk;
        next = grantSkillInSandbox(next, sk);
      }
      soundFx.playCard();
    }
    setRun({
      ...next,
      activeEvent: {
        ...run.activeEvent,
        resolvedText: chDef.outcomeText,
        grantedSkill,
        grantedItem,
      },
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#080B11] text-slate-100">
        {/* Persistent Author Console Top Bar */}
      <header className="sticky top-0 z-50 border-b border-amber-500/30 bg-[#0B101B]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300">
              <FlaskConical className="h-3.5 w-3.5" />
              作者测试版本
            </span>
            <h1 className="font-display text-sm font-bold text-white sm:text-base">
              AI 尖塔 · 全内容调试与演出预览台
            </h1>
            <span className="hidden text-xs text-slate-400 md:inline">
              独立沙盒运行（不修改玩家本地存档）
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {run && (
              <button
                type="button"
                onClick={backToConsole}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                返回测试台
              </button>
            )}

            {run && (
              <button
                type="button"
                onClick={() => setShowDeckModal(true)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-200 hover:border-amber-400/60 cursor-pointer"
              >
                <Layers className="h-3.5 w-3.5 text-amber-400" />
                牌组({run.deck.length}) · Skill({run.skills.length}) · 道具({run.items.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCompendium(true)}
              className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/40 px-3 py-1.5 font-medium text-sky-200 hover:border-sky-400 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5 text-sky-400" />
              全图鉴 ({fullProgress.seenCharacters.length + fullProgress.seenSkills.length + fullProgress.seenItems.length}/59)
            </button>

            <button
              type="button"
              onClick={() => setShowGallery(true)}
              className="flex items-center gap-1.5 rounded-lg border border-purple-500/40 bg-purple-950/40 px-3 py-1.5 font-medium text-purple-200 hover:border-purple-400 cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5 text-purple-400" />
              全 CG ({fullProgress.seenCgs.length}/{fullProgress.seenCgs.length})
            </button>

            <button
              type="button"
              onClick={() => setShowRecollection(true)}
              className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/40 px-3 py-1.5 font-medium text-amber-200 hover:border-amber-400 cursor-pointer"
            >
              <Film className="h-3.5 w-3.5 text-amber-400" />
              结局回想测试 ({fullProgress.completedEndings.length}/3)
            </button>

            <button
              type="button"
              onClick={() => {
                soundFx.muted = !soundFx.muted;
                setMuted(soundFx.muted);
              }}
              aria-label={muted ? '取消静音' : '静音'}
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Combat Author Debug Bar */}
        {run && run.screen === 'combat' && run.activeCombat?.status === 'active' && (
          <div className="border-t border-slate-800 bg-slate-950/90 px-4 py-2 lg:px-8">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-4 font-mono-num text-slate-300">
                <span className="text-amber-300 font-semibold">实时状态</span>
                <span>HP {run.hp}/{run.maxHp}</span>
                <span>攻击 {run.atk}</span>
                <span>初始盾 {run.shield}</span>
                <span>金币 {run.gold}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleAuthorFullHealAndEnergy}
                  className="flex items-center gap-1 rounded-md border border-emerald-500/50 bg-emerald-950/60 px-2.5 py-1 text-emerald-200 hover:bg-emerald-900/70 cursor-pointer"
                >
                  <HeartPulse className="h-3.5 w-3.5" />
                  满血回能 +50盾
                </button>
                <button
                  type="button"
                  onClick={handleAuthorInstantWin}
                  className="flex items-center gap-1 rounded-md border border-rose-500/50 bg-rose-950/60 px-2.5 py-1 text-rose-200 hover:bg-rose-900/70 cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" />
                  一击清场（测结算）
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      {!run ? (
        <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 lg:px-8">
          {/* Quick Full Collection Hero Banner */}
          <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-[#111827] to-[#0B1019] p-5 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-7">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <ShieldCheck className="h-4 w-4" />
                <span>全图鉴全收集已激活</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                全角色、全敌人、全 CG 与全分支即时预览
              </h2>
              <p className="text-sm leading-relaxed text-slate-300">
                本测试版本默认解锁全部 3 位主角、8 位 AI 娘、文心一言、15 种普通/精英/首领敌人及全部 7 张剧情 CG。可在下方配置出战属性与 Skill，随时跳转任意关卡战斗、奇遇事件或结局演出；玩家正式版完全独立，不包含任何作者入口。
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-start gap-3 lg:col-span-5 lg:justify-end">
              <button
                type="button"
                onClick={() => setShowCompendium(true)}
                className="flex items-center gap-2 rounded-xl border border-sky-500/50 bg-sky-950/50 px-5 py-3 text-sm font-bold text-sky-100 hover:bg-sky-900/60 cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-sky-400" />
                打开全角色/技能/道具图鉴 (59/59)
              </button>
              <button
                type="button"
                onClick={() => setShowGallery(true)}
                className="flex items-center gap-2 rounded-xl border border-purple-500/50 bg-purple-950/50 px-5 py-3 text-sm font-bold text-purple-100 hover:bg-purple-900/60 cursor-pointer"
              >
                <ImageIcon className="h-4 w-4 text-purple-400" />
                打开全 CG 图鉴 (7/7)
              </button>
              {typeof window !== 'undefined' && window.location.protocol !== 'file:' && (
                <div className="flex w-full flex-wrap justify-start gap-2 pt-1 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowPromo(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-950/50 px-3 py-2 text-xs font-semibold text-sky-200 hover:bg-sky-900/60 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 text-sky-400" />
                    预览 24s 极简宣传片
                  </button>
                  <a
                    href="/__author_dl/promo.mp4?download=1"
                    download="AI尖塔-宣传片.mp4"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/50 bg-rose-950/50 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-900/60"
                  >
                    <Download className="h-3.5 w-3.5 text-rose-400" />
                    下载宣传片 (.mp4)
                  </a>
                  <a
                    href="/__author_dl/player.html?download=1"
                    download="AI尖塔-玩家正式版.html"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/50 bg-emerald-950/50 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/60"
                  >
                    <Download className="h-3.5 w-3.5 text-emerald-400" />
                    下载离线单文件：玩家正式版.html
                  </a>
                  <a
                    href="/__author_dl/author.html?download=1"
                    download="AI尖塔-作者测试版.html"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-950/50 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-400" />
                    下载离线单文件：作者测试版.html
                  </a>
                </div>
              )}
            </div>
          </section>

          {/* Loadout Configurator */}
          <section className="rounded-2xl border border-slate-800 bg-[#0F1522] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-amber-400" />
                <h2 className="font-display text-lg font-bold text-white">出战测试角色配置</h2>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <button
                  type="button"
                  onClick={applyGodLoadout}
                  className="rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-1.5 font-semibold text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  神装预设（ATK 30 · 全27技能 · 全道具）
                </button>
                <button
                  type="button"
                  onClick={resetDefaultLoadout}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  恢复默认配置
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Class & Difficulty & Base Numbers */}
              <div className="space-y-4 lg:col-span-6">
                <div>
                  <div className="mb-2 text-xs font-semibold text-slate-400">出战角色（全部解锁）</div>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(PLAYER_CLASSES) as PlayerClassId[]).map((clsId) => {
                      const cls = PLAYER_CLASSES[clsId];
                      const active = config.playerClass === clsId;
                      return (
                        <button
                          key={clsId}
                          type="button"
                          onClick={() => handleClassSwitch(clsId)}
                          className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                          }`}
                        >
                          <div className="font-bold">{cls.name}</div>
                          <div className="text-[11px] text-slate-400">{cls.title}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">难度</label>
                    <select
                      value={config.difficulty}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, difficulty: e.target.value as Difficulty }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="normal">标准模式</option>
                      <option value="hard">困难模式</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">当前生命</label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={config.hp}
                      onChange={(e) =>
                        setConfig((p) => ({
                          ...p,
                          hp: Math.max(1, Number(e.target.value) || 1),
                          maxHp: Math.max(p.maxHp, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">生命上限</label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={config.maxHp}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, maxHp: Math.max(1, Number(e.target.value) || 1) }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">基础攻击</label>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={config.atk}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, atk: Math.max(1, Number(e.target.value) || 1) }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-mono-num text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-400">初始护盾</label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={config.shield}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, shield: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-mono-num text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Skills & Items Selector */}
              <div className="space-y-3 lg:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-400">
                    携带 AI 娘 Skill：已选 {config.skillIds.length} / {AI_SKILLS.length}
                  </span>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, skillIds: AI_SKILLS.map((s) => s.id) }))}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-amber-300 hover:border-amber-400 cursor-pointer"
                    >
                      全选 27 个
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfig((p) => ({ ...p, skillIds: [] }))}
                      className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-slate-300 hover:text-white cursor-pointer"
                    >
                      清空技能
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSkillPicker((v) => !v)}
                      className="rounded border border-sky-500/40 bg-sky-950/40 px-2.5 py-1 font-semibold text-sky-200 hover:border-sky-400 cursor-pointer"
                    >
                      {showSkillPicker ? '收起技能列表' : '自选技能列表'}
                    </button>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-semibold text-slate-400">
                    携带战术道具（点击添加，最多 6 个）：
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALL_ITEM_IDS.map((itemId) => (
                      <button
                        key={itemId}
                        type="button"
                        onClick={() => addItemToConfig(itemId)}
                        className="rounded-lg border border-emerald-700/50 bg-emerald-950/30 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-900/50 cursor-pointer"
                      >
                        + {ITEMS[itemId].name}
                      </button>
                    ))}
                  </div>
                  {config.items.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {config.items.map((id, i) => (
                        <button
                          key={`${id}-${i}`}
                          type="button"
                          onClick={() => removeItemAt(i)}
                          title="点击移除该道具"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-200 hover:border-rose-400 cursor-pointer"
                        >
                          {ITEMS[id].name}
                          <X className="h-3 w-3 text-slate-400" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {showSkillPicker && (
              <div className="mt-4 grid max-h-60 grid-cols-2 gap-2 overflow-y-auto border-t border-slate-800 pt-4 sm:grid-cols-3 lg:grid-cols-5">
                {AI_SKILLS.map((sk) => {
                  const selected = config.skillIds.includes(sk.id);
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => toggleSkill(sk.id)}
                      className={`rounded-lg border p-2 text-left text-[11px] transition-colors cursor-pointer ${
                        selected
                          ? 'border-amber-400 bg-amber-500/15 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className="truncate">{sk.name}</span>
                        <span className="shrink-0 text-[10px] text-amber-300">
                          {sk.kind === 'active' ? '主动' : '被动'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[10px] text-slate-400">{sk.ownerName}</div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 1. Stage / Level Preview */}
          <section className="rounded-2xl border border-slate-800 bg-[#0F1522] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Swords className="h-4 w-4 text-rose-400" />
                <h2 className="font-display text-lg font-bold text-white">特定关卡与场景即时预览</h2>
              </div>
              <div className="flex flex-wrap rounded-lg border border-slate-700 bg-slate-900 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setStageTab('presets')}
                  className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
                    stageTab === 'presets' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  关卡与首领预设 ({AUTHOR_STAGE_PRESETS.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStageTab('custom')}
                  className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
                    stageTab === 'custom' ? 'bg-rose-500 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  自定义敌方阵容
                </button>
                <button
                  type="button"
                  onClick={() => setStageTab('restshop')}
                  className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
                    stageTab === 'restshop' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  休整安全屋与商店
                </button>
                <button
                  type="button"
                  onClick={() => setStageTab('map')}
                  className={`rounded-md px-3 py-1 font-medium cursor-pointer ${
                    stageTab === 'map' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  跳层爬塔地图
                </button>
              </div>
            </div>

            {stageTab === 'presets' && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {AUTHOR_STAGE_PRESETS.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-800 bg-slate-900/90 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-amber-400">第 {preset.floor} 层</span>
                        <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                          {preset.isBoss ? '首领战' : preset.isElite ? '精英战' : '普通遭遇'}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-white">{preset.label}</h3>
                      <p className="mt-1 text-xs text-slate-400">{preset.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openCombatPreset(preset.floor, preset.enemyIds, preset.isBoss, preset.isElite)
                      }
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      进入关卡战斗
                    </button>
                  </div>
                ))}
              </div>
            )}

            {stageTab === 'custom' && (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs text-slate-300">
                      目标层数：
                      <select
                        value={customFloor}
                        onChange={(e) => setCustomFloor(Number(e.target.value))}
                        className="ml-2 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white"
                      >
                        {[1, 2, 3, 4, 5, 6].map((f) => (
                          <option key={f} value={f}>
                            第 {f} 层
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-slate-400">已选阵容 ({customEnemies.length}/3)：</span>
                      {customEnemies.map((eid, idx) => (
                        <button
                          key={`${eid}-${idx}`}
                          type="button"
                          onClick={() => removeCustomEnemyAt(idx)}
                          className="inline-flex items-center gap-1 rounded bg-rose-950/70 border border-rose-500/40 px-2 py-0.5 text-xs text-rose-200 cursor-pointer"
                        >
                          {ENEMIES[eid].name}
                          <X className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={customEnemies.length === 0}
                    onClick={() =>
                      openCombatPreset(
                        customFloor,
                        customEnemies,
                        customEnemies.some((id) => ENEMIES[id].tier.startsWith('boss')),
                        customEnemies.some((id) => ENEMIES[id].tier === 'elite')
                      )
                    }
                    className="flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40 cursor-pointer"
                  >
                    <Swords className="h-4 w-4" />
                    启动自定义战斗
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                  {(Object.keys(ENEMIES) as EnemyId[]).map((eid) => {
                    const e = ENEMIES[eid];
                    return (
                      <button
                        key={eid}
                        type="button"
                        onClick={() => addCustomEnemy(eid)}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900 p-2.5 text-left text-xs hover:border-rose-400 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-bold text-white">{e.name}</div>
                          <div className="text-[10px] text-slate-400">
                            HP {e.maxHp} · ATK {e.baseDamage}
                          </div>
                        </div>
                        <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-amber-300">
                          +添加
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {stageTab === 'restshop' && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {(Object.keys(REST_SCENES) as RestSceneId[]).map((sceneId) => {
                  const sc = REST_SCENES[sceneId];
                  return (
                    <button
                      key={sceneId}
                      type="button"
                      onClick={() => openRestPreview(sceneId)}
                      className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-left hover:border-emerald-400 cursor-pointer"
                    >
                      <img
                        src={CG_CATALOG[sc.cgId].path}
                        alt={sc.title}
                        className="h-32 w-full object-cover"
                      />
                      <div className="p-3.5">
                        <div className="text-xs text-emerald-400">休息节点预览</div>
                        <div className="mt-0.5 font-bold text-white">{sc.title}</div>
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={openShopPreview}
                  className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 text-left hover:border-amber-400 cursor-pointer"
                >
                  <img
                    src={CG_CATALOG['cg-glm-shop'].path}
                    alt="GLM的商店"
                    className="h-32 w-full object-cover"
                  />
                  <div className="p-3.5">
                    <div className="flex items-center gap-1 text-xs text-amber-400">
                      <ShoppingBag className="h-3.5 w-3.5" />
                      交易节点预览
                    </div>
                    <div className="mt-0.5 font-bold text-white">GLM 的黑市算力商店</div>
                  </div>
                </button>
              </div>
            )}

            {stageTab === 'map' && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[1, 2, 3, 4].map((floor) => (
                  <button
                    key={floor}
                    type="button"
                    onClick={() => openFloorMapPreview(floor, 'ending1')}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-4 hover:border-sky-400 cursor-pointer"
                  >
                    <MapIcon className="h-5 w-5 text-sky-400" />
                    <span className="text-sm font-bold text-white">第 {floor} 层地图</span>
                    <span className="text-[11px] text-slate-400">直接跳层推图</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => openFloorMapPreview(5, 'ending1')}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 p-4 hover:border-sky-400 cursor-pointer"
                >
                  <MapIcon className="h-5 w-5 text-amber-400" />
                  <span className="text-sm font-bold text-white">第 5 层地图</span>
                  <span className="text-[11px] text-slate-400">梁武锋线默认</span>
                </button>
                <button
                  type="button"
                  onClick={() => openFloorMapPreview(6, 'ending3')}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 hover:border-amber-400 cursor-pointer"
                >
                  <Skull className="h-5 w-5 text-rose-400" />
                  <span className="text-sm font-bold text-white">第 6 层隐藏关</span>
                  <span className="text-[11px] text-amber-300">直通原型机 Claude</span>
                </button>
              </div>
            )}
          </section>

          {/* 2. Story Events Preview */}
          <section className="rounded-2xl border border-slate-800 bg-[#0F1522] p-5">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-4">
              <Compass className="h-4 w-4 text-sky-400" />
              <h2 className="font-display text-lg font-bold text-white">
                特定奇遇即时预览 ({STORY_EVENTS.length})
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STORY_EVENTS.map((ev) => (
                <div
                  key={ev.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${
                    ev.specialBranch
                      ? 'border-amber-500/45 bg-amber-950/20'
                      : 'border-slate-800 bg-slate-900/90'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-semibold text-sky-400">
                        登场：{ev.guestAis.map((id) => id.toUpperCase()).join(' + ')}
                      </span>
                      {ev.specialBranch && (
                        <span className="shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          特殊分支
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-white">{ev.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-400">{ev.narrative}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openEventPreview(ev.id)}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-sky-500/50 bg-sky-950/50 px-3 py-2 text-xs font-bold text-sky-100 hover:bg-sky-900/60 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                    预览此奇遇
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Endings Preview */}
          <section className="rounded-2xl border border-slate-800 bg-[#0F1522] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-400" />
                <h2 className="font-display text-lg font-bold text-white">结局演出即时预览 (3)</h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <span>测试“新角色解锁横幅”：</span>
                  <select
                    value={previewUnlockClass}
                    onChange={(e) => setPreviewUnlockClass(e.target.value as PlayerClassId | 'none')}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-white"
                  >
                    <option value="none">不显示解锁横幅</option>
                    <option value="programmer">显示解锁【程序员】</option>
                    <option value="developer">显示解锁【开发者】</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => setShowRecollection(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/50 bg-amber-950/40 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:border-amber-400 cursor-pointer"
                >
                  <Film className="h-3.5 w-3.5 text-amber-400" />
                  测试“结局回想”功能 (3/3 已解锁)
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              {(['ending1', 'ending2', 'ending3'] as EndingRoute[]).map((route) => {
                const ed = ENDINGS[route];
                const cg = CG_CATALOG[ed.cgId];
                return (
                  <div
                    key={route}
                    className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
                  >
                    <div className="aspect-video w-full overflow-hidden bg-black">
                      <img src={cg.path} alt={ed.title} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="text-xs font-semibold text-amber-400">{ed.subtitle}</div>
                        <h3 className="mt-1 text-base font-bold text-white">{ed.title}</h3>
                        <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">
                          {ed.paragraphs[0]}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEndingPreview(route)}
                        className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        播放结局演出
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </main>
      ) : (
        <div className="pb-8">
          <AnimatePresence mode="wait">
            {run.screen === 'map' && (
              <motion.div
                key={`author-map-${run.currentFloor}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <SpireMap run={run} onSelectNode={handleSelectMapNode} />
              </motion.div>
            )}

            {run.screen === 'combat' && run.activeCombat && (
              <motion.div
                key={`author-combat-${run.currentFloor}-${run.currentStep}-${run.activeCombat.enemies[0]?.defId ?? 'x'}`}
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <CombatView
                  run={run}
                  combat={run.activeCombat}
                  onPlayCard={handlePlayCard}
                  onActivateSkill={handleActivateSkill}
                  onUseItem={handleUseItem}
                  onEndTurn={handleEndTurn}
                  onClaimReward={handleClaimCombatReward}
                  onDefeatReturn={backToConsole}
                  onFinishEntrance={handleFinishCombatEntrance}
                  onClearTransientPoses={handleClearCombatPoses}
                />
              </motion.div>
            )}

            {run.screen === 'rest' && run.activeRest && (
              <motion.div
                key={`author-rest-${run.activeRest.sceneId}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <RestView
                  run={run}
                  rest={run.activeRest}
                  onPickOption={handleRestPick}
                  onLeave={() => (run.currentNodeId ? setRun(advanceSandboxNode(run)) : backToConsole())}
                />
              </motion.div>
            )}

            {run.screen === 'shop' && run.activeShop && (
              <motion.div
                key="author-shop"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <ShopView
                  run={run}
                  shop={run.activeShop}
                  onBuyOffer={handleBuyOffer}
                  onLeave={() => (run.currentNodeId ? setRun(advanceSandboxNode(run)) : backToConsole())}
                />
              </motion.div>
            )}

            {run.screen === 'event' && run.activeEvent && (
              <motion.div
                key={`author-event-${run.activeEvent.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <EventView
                  event={run.activeEvent}
                  onSelectChoice={handleSelectEventChoice}
                  onLeave={() => (run.currentNodeId ? setRun(advanceSandboxNode(run)) : backToConsole())}
                />
              </motion.div>
            )}

            {run.screen === 'ending' && endingPreview && (
              <motion.div
                key={`author-ending-${endingPreview.route}`}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.28 }}
              >
                <EndingModal
                  run={run}
                  route={endingPreview.route}
                  newlyUnlockedClass={endingPreview.newlyUnlockedClass}
                  onReturnToTitle={backToConsole}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Deck, AI Girl Skills & Held Items Modal */}
      <AnimatePresence>
        {showDeckModal && run && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setShowDeckModal(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#101520] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
                <h2 className="font-display text-lg font-bold text-white">
                  牌组 ({run.deck.length}) · Skill ({run.skills.length}) · 道具 ({run.items.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDeckModal(false)}
                  aria-label="关闭牌组与道具查看"
                  className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-6 overflow-y-auto p-6">
                <div>
                  <h3 className="mb-3 text-sm font-semibold text-emerald-300">
                    手中持有道具 ({run.items.length} / 6)
                  </h3>
                  {run.items.length === 0 ? (
                    <p className="text-xs text-slate-400">当前未持有道具。</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {run.items.map((itemId, idx) => {
                        const item = ITEMS[itemId];
                        return (
                          <div
                            key={`${itemId}-${idx}`}
                            className="rounded-xl border border-emerald-700/50 bg-slate-900/90 p-3 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2 font-bold text-white">
                              <span>{item.name}</span>
                              <span className="text-[10px] font-medium text-emerald-300">战斗可用</span>
                            </div>
                            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
                              {item.description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-semibold text-amber-300">
                    已获得 AI 娘 Skill 卡片 ({run.skills.length})
                  </h3>
                  {run.skills.length === 0 ? (
                    <p className="text-xs text-slate-400">暂无 Skill。</p>
                  ) : (
                    <div className="flex flex-wrap gap-3">
                      {run.skills.map((sk) => (
                        <SkillCard key={sk.id} skill={sk} />
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="mb-3 text-sm font-semibold text-sky-300">当前作战卡组</h3>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {run.deck.map((c, i) => (
                      <div
                        key={`${c.id}-${i}`}
                        className="rounded-xl border border-slate-700 bg-slate-900 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-white">
                          <span>{c.name}</span>
                          <span className="font-mono-num text-amber-300">{c.cost}费</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-300">{c.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCompendium && (
          <CompendiumModal progress={fullProgress} onClose={() => setShowCompendium(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGallery && (
          <GalleryModal progress={fullProgress} onClose={() => setShowGallery(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRecollection && (
          <EndingRecollectionModal
            progress={fullProgress}
            onClose={() => {
              setShowRecollection(false);
              soundFx.setBgm(resolveAuthorBgm());
            }}
            onReplayEnd={() => soundFx.setBgm(resolveAuthorBgm())}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPromo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/92 p-4"
            onClick={() => setShowPromo(false)}
          >
            <div
              className="w-full max-w-6xl rounded-2xl border border-slate-700 bg-[#070A10] p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <PromoTrailer embedded={true} onClose={() => setShowPromo(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
