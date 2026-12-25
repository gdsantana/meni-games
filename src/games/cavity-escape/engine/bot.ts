import { act, advance } from './simulation';
import type { Action, RunState } from './types';

/**
 * Robô que procura, à frente, uma sequência de gestos sem nenhum tropeço.
 * Serve aos testes (provar que a pista é vencível) e às capturas de tela.
 */

const TICK = 0.1;
const HORIZON = 17;
const ACTIONS: readonly (Action | null)[] = [null, 'left', 'right', 'up', 'down'];

function clone(state: RunState): RunState {
  return {
    ...state,
    random: { ...state.random },
    player: { ...state.player },
    obstacles: state.obstacles.map(o => ({ ...o })),
    pickups: [],
    powers: { ...state.powers },
    buffer: state.buffer && { ...state.buffer },
    stats: { ...state.stats },
    events: [],
    hints: [],
    track: { ...state.track, clear: [...state.track.clear] },
  };
}

const failed = (state: RunState) => state.over || state.events.some(e => e.type === 'stumble' || e.type === 'boardBreak');

export function planAction(state: RunState): Action | null | undefined {
  const dead = new Set<string>();
  const search = (current: RunState, depth: number): boolean => {
    if (depth === HORIZON) return true;
    const { player } = current;
    const key = `${depth}|${player.lane}|${player.x.toFixed(1)}|${player.y.toFixed(1)}|${player.vy.toFixed(0)}|${player.roll.toFixed(1)}`;
    if (dead.has(key)) return false;
    for (const action of ACTIONS) {
      const following = attempt(current, action);
      if (following && search(following, depth + 1)) return true;
    }
    dead.add(key);
    return false;
  };
  const attempt = (current: RunState, action: Action | null) => {
    if ((action === 'left' && current.player.lane === -1) || (action === 'right' && current.player.lane === 1)) return null;
    const following = clone(current);
    if (action) act(following, action);
    advance(following, TICK);
    return failed(following) ? null : following;
  };
  for (const action of ACTIONS) {
    const following = attempt(state, action);
    if (following && search(following, 1)) return action;
  }
  return undefined;
}

export const BOT_TICK = TICK;
