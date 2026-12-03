import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { X } from 'lucide-react';
import { ALL_ITEM_IDS, createStarterDeck, ITEMS } from './data/cardsAndItems';
import { PLAYER_CLASSES } from './data/characters';
import { ENEMIES } from './data/enemies';
import { REST_SCENES, STORY_EVENTS } from './data/events';
import { AI_SKILLS } from './data/skills';
import {
  activateAiSkill,
  clearCombatEntrance,
  endPlayerTurn,
  playCard,
  resetCombatTransientPoses,
  startCombat,
  useItemInCombat,
} from './game/combatEngine';
import { generateAllFloors, updateFloor5BossInFloors } from './game/mapGenerator';
import { pickStoryEventForNode } from './game/eventSelector';
import { createRng, pickRandom, shuffleArray } from './game/rng';
import {
  CardDef,
  CompendiumEntryId,
  Difficulty,
  EndingRoute,
  GlobalProgressSave,
  ItemId,
  MapNode,
  PlayerClassId,
  RestSceneId,
  RunSaveState,
  ShopOffer,
  SkillDef,
} from './types/game';
import { soundFx, BgmTrackId } from './utils/audio';
import {
  clearActiveRun,
  loadActiveRun,
  loadGlobalProgress,
  markCgSeen,
  markCharactersSeen,
  markItemsSeen,
  markSkillsSeen,
  recordRunVictory,
  saveActiveRun,
} from './utils/storage';
import { CombatView } from './components/CombatView';
import { CompendiumModal } from './components/CompendiumModal';
import { EndingModal } from './components/EndingModal';
import { EndingRecollectionModal } from './components/EndingRecollectionModal';
import { EventView } from './components/EventView';
import { GalleryModal } from './components/GalleryModal';
import { RestView } from './components/RestView';
import { RunHudBar } from './components/RunHudBar';
import { ShopView } from './components/ShopView';
import { SkillCard } from './components/SkillCard';
import { SpireMap } from './components/SpireMap';
import { TitleScreen } from './components/TitleScreen';

function grantSkillToRun(run: RunSaveState, skill: SkillDef): RunSaveState {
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

function createNewRun(playerClass: PlayerClassId, difficulty: Difficulty): RunSaveState {
  const seed = Math.floor(Date.now() % 100000000) + Math.floor(Math.random() * 9999);
  const cls = PLAYER_CLASSES[playerClass];
  const { floors, floor3BossId } = generateAllFloors(seed);
  return {
    runId: `run-${Date.now()}`,
    seed,
    difficulty,
    playerClass,
    hp: cls.maxHp,
    maxHp: cls.maxHp,
    atk: cls.baseAtk,
    shield: cls.baseShield,
    gold: 60,
    deck: createStarterDeck(playerClass),
    skills: [],
    items: ['nano-gel'],
    currentFloor: 1,
    currentStep: 1,
    currentNodeId: null,
    visitedNodeIds: [],
    floors,
    floor3BossId,
    endingRoute: 'ending1',
    ernieWardUsed: false,
    seenEvents: [],
    screen: 'map',
    activeCombat: null,
    activeRest: null,
    activeShop: null,
    activeEvent: null,
    savedAt: Date.now(),
  };
}

export default function App() {
  const [progress, setProgress] = useState<GlobalProgressSave>(() => loadGlobalProgress());
  const [savedRunSnapshot, setSavedRunSnapshot] = useState<RunSaveState | null>(() => loadActiveRun());
  const [selectedClass, setSelectedClass] = useState<PlayerClassId>('normal-user');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [run, setRun] = useState<RunSaveState | null>(null);
  const [showCompendium, setShowCompendium] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showRecollection, setShowRecollection] = useState(false);
  const [showDeckModal, setShowDeckModal] = useState(false);
  const [muted, setMuted] = useState(false);
  const [saveFlash, setSaveFlash] = useState(false);
  const [endingResult, setEndingResult] = useState<{
    route: EndingRoute;
    newlyUnlockedClass: PlayerClassId | null;
  } | null>(null);

  const persistRun = useCallback((nextRun: RunSaveState | null) => {
    setRun(nextRun);
    if (nextRun && nextRun.screen !== 'ending') {
      saveActiveRun(nextRun);
      setSavedRunSnapshot(nextRun);
    }
  }, []);

  const handleStartNew = useCallback(
    (clsOverride?: PlayerClassId, diffOverride?: Difficulty) => {
      const cls = clsOverride ?? selectedClass;
      const diff = diffOverride ?? difficulty;
      const fresh = createNewRun(cls, diff);
      setEndingResult(null);
      setProgress((prev) => markCharactersSeen(prev, [cls]));
      persistRun(fresh);
      soundFx.playSkill();
    },
    [selectedClass, difficulty, persistRun]
  );

  // Support ?autostart=1 for automated test verification
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !run) {
      handleStartNew('normal-user', 'normal');
    }
  }, [handleStartNew, run]);

  // Sync document.body.dataset.state and reset scroll on screen changes
  useEffect(() => {
    if (!run) {
      document.body.dataset.state = 'title';
    } else if (run.screen === 'ending' || run.activeCombat?.status === 'defeat') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [run]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [run?.screen, run?.currentNodeId, run?.activeCombat?.floor, run?.activeCombat?.step]);

  // Sync scene-specific offline BGM track
  const resolveSceneBgm = useCallback((): BgmTrackId => {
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
    if (run.screen === 'ending' && endingResult) return endingResult.route;
    return 'title';
  }, [run, endingResult]);

  useEffect(() => {
    if (showRecollection) return;
    soundFx.setBgm(resolveSceneBgm());
  }, [showRecollection, resolveSceneBgm]);

  // Keyboard [M] mute shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'm') {
        soundFx.muted = !soundFx.muted;
        setMuted(soundFx.muted);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleContinueRun = () => {
    if (!savedRunSnapshot) return;
    setEndingResult(null);
    setRun(savedRunSnapshot);
  };

  const advanceAfterNodeCleared = (currRun: RunSaveState): RunSaveState => {
    const floorMap = currRun.floors.find((f) => f.floor === currRun.currentFloor)!;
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

    const isLastStepInFloor = clearedNode && clearedNode.step >= floorMap.steps;

    // Check ending transitions on Floor 5 Boss or Floor 6 Boss
    if (isLastStepInFloor && currRun.currentFloor === 5) {
      if (currRun.endingRoute === 'ending3') {
        // Proceed into Floor 6!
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
      // Trigger Ending 1 or Ending 2
      const route = currRun.endingRoute;
      const cgId = route === 'ending2' ? 'cg-ending-02' : 'cg-ending-01';
      setProgress((prev) => {
        let p = markCgSeen(prev, cgId);
        const rec = recordRunVictory(p, route, currRun.difficulty === 'hard');
        setEndingResult({ route, newlyUnlockedClass: rec.newlyUnlockedClass });
        return rec.progress;
      });
      clearActiveRun();
      setSavedRunSnapshot(null);
      soundFx.playVictory();
      return {
        ...currRun,
        floors: updatedFloors,
        screen: 'ending',
        activeCombat: null,
      };
    }

    if (isLastStepInFloor && currRun.currentFloor === 6) {
      // Trigger Ending 3
      setProgress((prev) => {
        let p = markCgSeen(prev, 'cg-ending-03');
        const rec = recordRunVictory(p, 'ending3', currRun.difficulty === 'hard');
        setEndingResult({ route: 'ending3', newlyUnlockedClass: rec.newlyUnlockedClass });
        return rec.progress;
      });
      clearActiveRun();
      setSavedRunSnapshot(null);
      soundFx.playVictory();
      return {
        ...currRun,
        floors: updatedFloors,
        screen: 'ending',
        activeCombat: null,
      };
    }

    if (isLastStepInFloor && currRun.currentFloor < 5) {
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

    return {
      ...currRun,
      floors: updatedFloors,
      currentStep: (clearedNode?.step ?? currRun.currentStep) + 1,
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
      const enemyIds = node.enemyIds ?? ['rogue-robot'];
      setProgress((prev) =>
        markCharactersSeen(prev, enemyIds as CompendiumEntryId[])
      );
      const started = startCombat(baseUpdated, {
        floor: node.floor,
        step: node.step,
        enemyIds,
        weight: node.encounterWeight ?? 2,
        isBoss: node.type === 'boss',
        isElite: node.type === 'elite',
        seed: Math.floor(rng() * 1000000),
      });
      persistRun({
        ...started.run,
        screen: 'combat',
        activeCombat: started.combat,
      });
      return;
    }

    if (node.type === 'rest') {
      // 49% Qwen, 2% Ernie (max once per run), 49% Grok
      const roll = rng();
      let sceneId: RestSceneId = 'qwen-house';
      let usedErnie = baseUpdated.ernieWardUsed;
      if (!usedErnie && roll < 0.02) {
        sceneId = 'ernie-hospital';
        usedErnie = true;
      } else if (roll < 0.5) {
        sceneId = 'qwen-house';
      } else {
        sceneId = 'grok-shelter';
      }

      const scene = REST_SCENES[sceneId];
      const unowned = AI_SKILLS.filter((s) => !baseUpdated.skills.some((x) => x.id === s.id));
      const skillOffer = pickRandom(unowned.length > 0 ? unowned : AI_SKILLS, rng);
      const itemOffer = pickRandom(ALL_ITEM_IDS, rng);

      setProgress((prev) => {
        let nextP = markCgSeen(prev, scene.cgId);
        if (sceneId === 'ernie-hospital') {
          nextP = markCharactersSeen(nextP, ['ernie']);
        } else if (sceneId === 'qwen-house') {
          nextP = markCharactersSeen(nextP, ['qwen']);
        } else {
          nextP = markCharactersSeen(nextP, ['grok']);
        }
        return nextP;
      });

      persistRun({
        ...baseUpdated,
        ernieWardUsed: usedErnie,
        screen: 'rest',
        activeRest: {
          sceneId,
          cgId: scene.cgId,
          title: scene.title,
          narrative: scene.narrative,
          picksRemaining: scene.picks,
          pickedOptions: [],
          randomSkillOffer: skillOffer,
          randomItemOffer: itemOffer,
        },
      });
      return;
    }

    if (node.type === 'shop') {
      const hasDiscount = baseUpdated.skills.some((s) => s.id === 'ds-affordable');
      const discount = hasDiscount ? 0.8 : 1.0;
      const unowned = shuffleArray(
        AI_SKILLS.filter((s) => !baseUpdated.skills.some((x) => x.id === s.id)),
        rng
      );
      const skill1 = unowned[0] ?? pickRandom(AI_SKILLS, rng);
      const skill2 = unowned[1] ?? pickRandom(AI_SKILLS, rng);
      const item1 = pickRandom(ALL_ITEM_IDS, rng);

      const offers: ShopOffer[] = [
        {
          id: 'shop-skill-1',
          kind: 'skill',
          label: `AI 娘 Skill：${skill1.name}`,
          description: skill1.description,
          price: Math.round((45 + skill1.weight * 12) * discount),
          sold: false,
          skill: skill1,
        },
        {
          id: 'shop-skill-2',
          kind: 'skill',
          label: `AI 娘 Skill：${skill2.name}`,
          description: skill2.description,
          price: Math.round((45 + skill2.weight * 12) * discount),
          sold: false,
          skill: skill2,
        },
        {
          id: 'shop-atk',
          kind: 'atk',
          label: '算力超频套件（攻击 +2）',
          description: '永久提升基础攻击力 2 点。',
          price: Math.round(52 * discount),
          sold: false,
          value: 2,
        },
        {
          id: 'shop-shield',
          kind: 'shield',
          label: '冗余护盾模块（初始盾 +4）',
          description: '永久提升每场战斗的初始护盾值 4 点。',
          price: Math.round(44 * discount),
          sold: false,
          value: 4,
        },
        {
          id: 'shop-heal',
          kind: 'heal',
          label: '应急生命整备（生命 +22）',
          description: '立刻回复 22 点生命值。',
          price: Math.round(32 * discount),
          sold: false,
          value: 22,
        },
        {
          id: 'shop-item',
          kind: 'item',
          label: `战术道具：${ITEMS[item1].name}`,
          description: ITEMS[item1].description,
          price: Math.round(ITEMS[item1].price * discount),
          sold: false,
          itemId: item1,
        },
      ];

      setProgress((prev) => {
        let p = markCgSeen(prev, 'cg-glm-shop');
        p = markCharactersSeen(p, ['glm']);
        return p;
      });

      persistRun({
        ...baseUpdated,
        screen: 'shop',
        activeShop: { offers },
      });
      return;
    }

    // Event (奇遇)
    const chosenEvent = pickStoryEventForNode(STORY_EVENTS, baseUpdated, node.floor, rng);

    setProgress((prev) =>
      markCharactersSeen(prev, chosenEvent.guestAis as CompendiumEntryId[])
    );

    persistRun({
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
    const res = playCard(
      run,
      run.activeCombat,
      cardUid,
      targetUid,
      Date.now() % 1000000
    );
    if (card?.type === 'attack') {
      soundFx.playHit();
    } else {
      soundFx.playShield();
    }
    if (res.combat.status === 'victory') soundFx.playVictory();
    persistRun({ ...res.run, activeCombat: res.combat });
  };

  const handleActivateSkill = (skillId: string, targetUid: string | null) => {
    if (!run || !run.activeCombat) return;
    const res = activateAiSkill(
      run,
      run.activeCombat,
      skillId,
      targetUid,
      Date.now() % 1000000
    );
    soundFx.playSkill();
    if (res.combat.status === 'victory') soundFx.playVictory();
    persistRun({ ...res.run, activeCombat: res.combat });
  };

  const handleUseItem = (itemIndex: number) => {
    if (!run || !run.activeCombat) return;
    const res = useItemInCombat(run, run.activeCombat, itemIndex, Date.now() % 1000000);
    soundFx.playHeal();
    if (res.combat.status === 'victory') soundFx.playVictory();
    persistRun({ ...res.run, activeCombat: res.combat });
  };

  const handleEndTurn = () => {
    if (!run || !run.activeCombat) return;
    const res = endPlayerTurn(run, run.activeCombat, Date.now() % 1000000);
    if (res.combat.status === 'defeat') {
      soundFx.playDefeat();
      clearActiveRun();
      setSavedRunSnapshot(null);
      setRun({ ...res.run, activeCombat: res.combat });
      return;
    }
    soundFx.playCard();
    persistRun({ ...res.run, activeCombat: res.combat });
  };

  const handleFinishCombatEntrance = useCallback(() => {
    setRun((prev) => {
      if (!prev || !prev.activeCombat) return prev;
      const nextCombat = clearCombatEntrance(prev.activeCombat);
      if (nextCombat === prev.activeCombat) return prev;
      const nextRun = { ...prev, activeCombat: nextCombat };
      saveActiveRun(nextRun);
      return nextRun;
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
      next = grantSkillToRun(next, rw.skill);
      setProgress((prev) => {
        let p = markCharactersSeen(prev, [rw.skill!.owner]);
        p = markSkillsSeen(p, [rw.skill!.id]);
        return p;
      });
    }
    if (rw.item) {
      setProgress((prev) => markItemsSeen(prev, [rw.item!]));
    }
    const advanced = advanceAfterNodeCleared(next);
    persistRun(advanced);
  };

  // Rest Handlers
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
      setProgress((prev) => markItemsSeen(prev, [rest.randomItemOffer]));
      soundFx.playCard();
    } else if (option === 'skill') {
      next = grantSkillToRun(next, rest.randomSkillOffer);
      setProgress((prev) => {
        let p = markCharactersSeen(prev, [rest.randomSkillOffer.owner]);
        p = markSkillsSeen(p, [rest.randomSkillOffer.id]);
        return p;
      });
      soundFx.playSkill();
    }

    persistRun({
      ...next,
      activeRest: {
        ...rest,
        picksRemaining: rest.picksRemaining - 1,
        pickedOptions: [...rest.pickedOptions, option],
      },
    });
  };

  const handleRestLeave = () => {
    if (!run) return;
    persistRun(advanceAfterNodeCleared(run));
  };

  // Shop Handlers
  const handleBuyOffer = (offerId: string) => {
    if (!run || !run.activeShop) return;
    const offer = run.activeShop.offers.find((o) => o.id === offerId);
    if (!offer || offer.sold || run.gold < offer.price) return;

    let next: RunSaveState = {
      ...run,
      gold: run.gold - offer.price,
      activeShop: {
        offers: run.activeShop.offers.map((o) =>
          o.id === offerId ? { ...o, sold: true } : o
        ),
      },
    };

    if (offer.kind === 'skill' && offer.skill) {
      next = grantSkillToRun(next, offer.skill);
      setProgress((prev) => {
        let p = markCharactersSeen(prev, [offer.skill!.owner]);
        p = markSkillsSeen(p, [offer.skill!.id]);
        return p;
      });
    } else if (offer.kind === 'atk' && offer.value) {
      next.atk += offer.value;
    } else if (offer.kind === 'shield' && offer.value) {
      next.shield += offer.value;
    } else if (offer.kind === 'heal' && offer.value) {
      next.hp = Math.min(next.maxHp, next.hp + offer.value);
    } else if (offer.kind === 'item' && offer.itemId) {
      next.items = [...next.items, offer.itemId].slice(0, 6);
      setProgress((prev) => markItemsSeen(prev, [offer.itemId!]));
    }

    soundFx.playCard();
    persistRun(next);
  };

  const handleShopLeave = () => {
    if (!run) return;
    persistRun(advanceAfterNodeCleared(run));
  };

  // Event Handlers
  const handleSelectEventChoice = (choiceId: string) => {
    if (!run || !run.activeEvent) return;
    const evDef = STORY_EVENTS.find((e) => e.id === run.activeEvent!.id);
    const chDef = evDef?.choices.find((c) => c.id === choiceId);
    if (!evDef || !chDef) return;

    const rng = createRng(run.seed + run.currentStep * 53);
    let next = { ...run };
    let grantedSkill: SkillDef | null = null;
    let grantedItem: ItemId | null = null;

    if (chDef.specialRoute) {
      // Mutually exclusive ending branch — NO immediate reward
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
        const pickedItem = pickRandom(ALL_ITEM_IDS, rng);
        grantedItem = pickedItem;
        next.items = [...next.items, pickedItem].slice(0, 6);
        setProgress((prev) => markItemsSeen(prev, [pickedItem]));
      }
      if (chDef.grantRandomSkill) {
        const unowned = AI_SKILLS.filter((s) => !next.skills.some((x) => x.id === s.id));
        const sk = pickRandom(unowned.length > 0 ? unowned : AI_SKILLS, rng);
        grantedSkill = sk;
        next = grantSkillToRun(next, sk);
        setProgress((prev) => {
          let p = markCharactersSeen(prev, [sk.owner]);
          p = markSkillsSeen(p, [sk.id]);
          return p;
        });
      }
      soundFx.playCard();
    }

    persistRun({
      ...next,
      activeEvent: {
        ...run.activeEvent,
        resolvedText: chDef.outcomeText,
        grantedSkill,
        grantedItem,
      },
    });
  };

  const handleEventLeave = () => {
    if (!run) return;
    persistRun(advanceAfterNodeCleared(run));
  };

  const handleManualSave = () => {
    if (!run) return;
    saveActiveRun(run);
    setSavedRunSnapshot(run);
    setSaveFlash(true);
    setTimeout(() => setSaveFlash(false), 1500);
  };

  const handleReturnToTitle = () => {
    if (run && run.screen !== 'ending' && run.activeCombat?.status !== 'defeat') {
      saveActiveRun(run);
      setSavedRunSnapshot(run);
    }
    setRun(null);
    setEndingResult(null);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#0B0E14] text-slate-100">
        <AnimatePresence mode="wait">
          {!run ? (
            <motion.div
              key="screen-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
            >
              <TitleScreen
                selectedClass={selectedClass}
                onSelectClass={setSelectedClass}
                difficulty={difficulty}
                onSelectDifficulty={setDifficulty}
                savedRun={savedRunSnapshot}
                progress={progress}
                muted={muted}
                onToggleMute={() => {
                  soundFx.muted = !soundFx.muted;
                  setMuted(soundFx.muted);
                }}
                onStartNew={() => handleStartNew()}
                onContinueRun={handleContinueRun}
                onOpenCompendium={() => setShowCompendium(true)}
                onOpenGallery={() => setShowGallery(true)}
                onOpenRecollection={() => setShowRecollection(true)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="screen-run"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {run.screen !== 'ending' && (
                <RunHudBar
                  run={run}
                  progress={progress}
                  muted={muted}
                  saveFlash={saveFlash}
                  onToggleMute={() => {
                    soundFx.muted = !soundFx.muted;
                    setMuted(soundFx.muted);
                  }}
                  onManualSave={handleManualSave}
                  onOpenDeckAndSkills={() => setShowDeckModal(true)}
                  onOpenCompendium={() => setShowCompendium(true)}
                  onOpenGallery={() => setShowGallery(true)}
                  onReturnToTitle={handleReturnToTitle}
                />
              )}

              <AnimatePresence mode="wait">
                {run.screen === 'map' && (
                  <motion.div
                    key={`map-${run.currentFloor}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <SpireMap run={run} onSelectNode={handleSelectMapNode} />
                  </motion.div>
                )}

                {run.screen === 'combat' && run.activeCombat && (
                  <motion.div
                    key={`combat-${run.currentNodeId ?? run.currentStep}`}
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
                      onDefeatReturn={handleReturnToTitle}
                      onFinishEntrance={handleFinishCombatEntrance}
                      onClearTransientPoses={handleClearCombatPoses}
                    />
                  </motion.div>
                )}

                {run.screen === 'rest' && run.activeRest && (
                  <motion.div
                    key="rest"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <RestView
                      run={run}
                      rest={run.activeRest}
                      onPickOption={handleRestPick}
                      onLeave={handleRestLeave}
                    />
                  </motion.div>
                )}

                {run.screen === 'shop' && run.activeShop && (
                  <motion.div
                    key="shop"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <ShopView
                      run={run}
                      shop={run.activeShop}
                      onBuyOffer={handleBuyOffer}
                      onLeave={handleShopLeave}
                    />
                  </motion.div>
                )}

                {run.screen === 'event' && run.activeEvent && (
                  <motion.div
                    key={`event-${run.activeEvent.id}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <EventView
                      event={run.activeEvent}
                      onSelectChoice={handleSelectEventChoice}
                      onLeave={handleEventLeave}
                    />
                  </motion.div>
                )}

                {run.screen === 'ending' && endingResult && (
                  <motion.div
                    key={`ending-${endingResult.route}`}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <EndingModal
                      run={run}
                      route={endingResult.route}
                      newlyUnlockedClass={endingResult.newlyUnlockedClass}
                      onReturnToTitle={handleReturnToTitle}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>

      {/* Deck, AI Girl Skills & Held Items Drawer Modal */}
      <AnimatePresence>
        {showDeckModal && run && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
            onClick={() => setShowDeckModal(false)}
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
                    <p className="text-xs text-slate-400">当前未持有道具，可通过战斗结算、休息区、商店或奇遇获取。</p>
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
                    已获得 AI 娘 Skill 卡片
                  </h3>
                  {run.skills.length === 0 ? (
                    <p className="text-xs text-slate-400">尚未获得 Skill，可通过战斗奖励、休息、商店或奇遇收集。</p>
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
          <CompendiumModal progress={progress} onClose={() => setShowCompendium(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGallery && (
          <GalleryModal progress={progress} onClose={() => setShowGallery(false)} />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showRecollection && (
          <EndingRecollectionModal
            progress={progress}
            onClose={() => {
              setShowRecollection(false);
              soundFx.setBgm(resolveSceneBgm());
            }}
            onReplayEnd={() => soundFx.setBgm(resolveSceneBgm())}
          />
        )}
      </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
