import { StoryEventDef } from '../data/events';
import { RunSaveState } from '../types/game';
import { pickRandom } from './rng';

/**
 * Picks an eligible story event for the current node:
 * - Ending-changing events (`specialBranch`) NEVER repeat once seen in `run.seenEvents`
 *   and NEVER appear once `run.endingRoute !== 'ending1'`.
 * - Fallback pool strictly excludes all `specialBranch` events so an ending event
 *   can never resurface even if all regular events have been seen.
 */
export function pickStoryEventForNode(
  events: StoryEventDef[],
  run: Pick<RunSaveState, 'seenEvents' | 'endingRoute'>,
  floor: number,
  rng: () => number
): StoryEventDef {
  const eligible = events.filter((ev) => {
    if (run.seenEvents.includes(ev.id)) return false;
    if (floor < ev.minFloor || floor > ev.maxFloor) return false;
    if (ev.specialBranch && run.endingRoute !== 'ending1') return false;
    return true;
  });

  if (eligible.length > 0) {
    return pickRandom(eligible, rng);
  }

  const unseenRegular = events.filter(
    (ev) => !ev.specialBranch && !run.seenEvents.includes(ev.id)
  );
  if (unseenRegular.length > 0) {
    return pickRandom(unseenRegular, rng);
  }

  const regularPool = events.filter((ev) => !ev.specialBranch);
  return pickRandom(regularPool, rng);
}
