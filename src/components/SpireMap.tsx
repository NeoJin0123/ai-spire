import React from 'react';
import { motion } from 'motion/react';
import { Crown, Flame, HelpCircle, ShoppingBag, Skull, Swords } from 'lucide-react';
import { ENEMIES } from '../data/enemies';
import { FloorMap, MapNode, NodeType, RunSaveState } from '../types/game';

interface SpireMapProps {
  run: RunSaveState;
  onSelectNode: (node: MapNode) => void;
}

const NODE_META: Record<
  NodeType,
  { label: string; colorClass: string; Icon: React.FC<{ className?: string }> }
> = {
  combat: {
    label: '遭遇战',
    colorClass: 'border-slate-500 bg-slate-800 text-slate-100 hover:border-amber-400',
    Icon: Swords,
  },
  elite: {
    label: '精英战',
    colorClass: 'border-rose-500/80 bg-rose-950/85 text-rose-100 hover:border-rose-300',
    Icon: Skull,
  },
  rest: {
    label: '休息区',
    colorClass: 'border-emerald-500/80 bg-emerald-950/85 text-emerald-100 hover:border-emerald-300',
    Icon: Flame,
  },
  shop: {
    label: 'GLM商店',
    colorClass: 'border-amber-500/80 bg-amber-950/85 text-amber-100 hover:border-amber-300',
    Icon: ShoppingBag,
  },
  event: {
    label: '奇遇',
    colorClass: 'border-sky-500/80 bg-sky-950/85 text-sky-100 hover:border-sky-300',
    Icon: HelpCircle,
  },
  boss: {
    label: '首领战',
    colorClass: 'border-amber-400 bg-amber-900/85 text-amber-100 hover:border-white',
    Icon: Crown,
  },
};

const LANE_Y_PERCENT = [18, 50, 82];

export const SpireMap: React.FC<SpireMapProps> = ({ run, onSelectNode }) => {
  const floorMap: FloorMap =
    run.floors.find((f) => f.floor === run.currentFloor) ?? run.floors[0];

  const currentNode = run.currentNodeId
    ? floorMap.nodes.find((n) => n.id === run.currentNodeId)
    : null;

  const availableNodeIds = new Set<string>();
  if (!currentNode || currentNode.floor !== run.currentFloor) {
    floorMap.nodes.filter((n) => n.step === 1).forEach((n) => availableNodeIds.add(n.id));
  } else {
    currentNode.nextIds.forEach((id) => availableNodeIds.add(id));
  }

  const stepsArray = Array.from({ length: floorMap.steps }, (_, i) => i + 1);
  const nodeById = new Map(floorMap.nodes.map((n) => [n.id, n]));

  const getNodeCoords = (n: MapNode) => {
    const x = ((n.step - 0.5) / floorMap.steps) * 100;
    const y = LANE_Y_PERCENT[n.lane] ?? 50;
    return { x, y };
  };

  return (
    <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-5 px-4 py-6 lg:px-8">
      {/* Floor Progress Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/90 px-5 py-4">
        <div>
          <div className="text-xs text-slate-400">爬塔推进图</div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            第 {floorMap.floor} 层
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num">
          {[1, 2, 3, 4, 5, ...(run.endingRoute === 'ending3' ? [6] : [])].map((fl) => {
            const isCurr = fl === run.currentFloor;
            const isPast = fl < run.currentFloor;
            return (
              <div
                key={fl}
                className={`rounded-md border px-2.5 py-1.5 ${
                  isCurr
                    ? 'border-amber-400 bg-amber-500/20 font-bold text-amber-200'
                    : isPast
                      ? 'border-emerald-700/60 bg-emerald-950/40 text-emerald-300'
                      : 'border-slate-800 bg-slate-950/60 text-slate-500'
                }`}
              >
                {fl}层
              </div>
            );
          })}
        </div>
      </div>

      {/* Horizontal / Left-to-Right Spire Graph with SVG Paths */}
      <div className="relative overflow-x-auto rounded-2xl border border-slate-800 bg-[#0F141E] p-6">
        <div
          className="relative"
          style={{
            minWidth: `${floorMap.steps * 124}px`,
            height: '330px',
          }}
        >
          {/* Step Column Headers */}
          <div
            className="grid h-6"
            style={{ gridTemplateColumns: `repeat(${floorMap.steps}, minmax(0, 1fr))` }}
          >
            {stepsArray.map((s) => (
              <div key={s} className="text-center text-[11px] font-mono-num text-slate-500">
                第 {s} 步
              </div>
            ))}
          </div>

          {/* Graph Canvas Area */}
          <div className="relative h-[296px] w-full">
            <svg
              viewBox="0 0 1000 300"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              {floorMap.nodes.map((from) =>
                from.nextIds.map((toId) => {
                  const to = nodeById.get(toId);
                  if (!to) return null;
                  const p1 = getNodeCoords(from);
                  const p2 = getNodeCoords(to);
                  const isActiveEdge =
                    currentNode?.id === from.id && availableNodeIds.has(to.id);
                  const isTraversed =
                    from.cleared && run.visitedNodeIds.includes(to.id);
                  return (
                    <line
                      key={`${from.id}->${to.id}`}
                      x1={p1.x * 10}
                      y1={p1.y * 3}
                      x2={p2.x * 10}
                      y2={p2.y * 3}
                      stroke={
                        isActiveEdge
                          ? '#F59E0B'
                          : isTraversed
                            ? '#10B981'
                            : '#334155'
                      }
                      strokeWidth={isActiveEdge ? 3.5 : 2}
                      strokeDasharray={isActiveEdge || isTraversed ? undefined : '6 6'}
                    />
                  );
                })
              )}
            </svg>

            {floorMap.nodes.map((node, idx) => {
              const { x, y } = getNodeCoords(node);
              const meta = NODE_META[node.type];
              const Icon = meta.Icon;
              const isAvailable = availableNodeIds.has(node.id);
              const isCleared = node.cleared;
              const bossName = node.bossId ? ENEMIES[node.bossId].name : null;

              return (
                <motion.button
                  key={node.id}
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => onSelectNode(node)}
                  aria-label={`第${node.step}步 ${bossName ?? meta.label}`}
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    duration: 0.25,
                    delay: Math.min(idx * 0.025, 0.3),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  whileHover={isAvailable ? { scale: 1.07 } : undefined}
                  whileTap={isAvailable ? { scale: 0.96 } : undefined}
                  style={{
                    left: `${x}%`,
                    top: `${y}%`,
                    x: '-50%',
                    y: '-50%',
                  }}
                  className={`absolute z-10 flex h-20 w-24 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center transition-colors ${
                    isCleared
                      ? 'border-emerald-600 bg-emerald-950/90 text-emerald-300'
                      : isAvailable
                        ? `${meta.colorClass} ring-2 ring-amber-400/80 shadow-lg shadow-amber-500/15 cursor-pointer`
                        : 'border-slate-800 bg-slate-900/90 text-slate-500 opacity-65 cursor-not-allowed'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs font-bold leading-tight">
                    {bossName ?? meta.label}
                  </span>
                  {isCleared && (
                    <span className="text-[10px] text-emerald-400">已完成</span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      {floorMap.floor === 3 && (
        <div className="flex justify-end text-xs">
          <span className="font-mono-num text-amber-300">
            本层关底首领：{ENEMIES[run.floor3BossId].name}
          </span>
        </div>
      )}
    </div>
  );
};
