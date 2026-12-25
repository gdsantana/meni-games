import {
  BOARD_TIME, CHASE_TIME, CLIP_TOLERANCE, FAST_FALL_SPEED, FLY_HEIGHT, INPUT_BUFFER, INVULNERABLE_TIME, JUMP_HEIGHT, LANE_CHANGE_TIME,
  LANE_WIDTH, PLAYER, ROLL_TIME, STEP_UP, SUPER_JUMP_HEIGHT, VIEW_BEHIND, jumpPhysics, reactionTimeAt, speedAt,
} from './config';
import { createRandom } from './random';
import { addPickup, clearTrack, extendTrack, obstacleStart } from './track';
import type { Action, GameEvent, Lane, Obstacle, Pickup, PowerKind, RunOptions, RunState } from './types';

const MAX_STEP = 1 / 90;
const TIMED_POWERS = ['magnet', 'shoes', 'double', 'board'] as const;

export function createRun(options: RunOptions): RunState {
  const state: RunState = {
    options,
    random: createRandom(options.seed),
    time: 0,
    distance: 0,
    speed: speedAt(0),
    score: 0,
    player: { lane: 0, previousLane: 0, x: 0, y: 0, vy: 0, grounded: true, roll: 0, onRoof: false },
    obstacles: [],
    pickups: [],
    powers: { magnet: 0, shoes: 0, double: 0, wings: 0, board: 0 },
    flyUntil: 0,
    boards: options.boards,
    chase: 0,
    invulnerable: 0,
    buffer: null,
    stats: { distance: 0, coins: 0, jumps: 0, rolls: 0, powers: 0, roofs: 0 },
    events: [],
    over: false,
    hints: [],
    track: { end: 26, path: 0, nextPower: 110, sections: 0, nextId: 1, clear: [] },
  };
  extendTrack(state);
  return state;
}

export function isFlying(state: RunState): boolean {
  return state.distance < state.flyUntil;
}

function moveLane(state: RunState, direction: -1 | 1) {
  const { player } = state;
  const lane = player.lane + direction;
  if (lane < -1 || lane > 1) return;
  player.previousLane = player.lane;
  player.lane = lane as Lane;
  state.events.push({ type: 'lane', direction });
}

function jump(state: RunState) {
  const { player } = state;
  const boosted = state.powers.shoes > 0;
  player.vy = jumpPhysics(state.distance, boosted ? SUPER_JUMP_HEIGHT : JUMP_HEIGHT).velocity;
  player.grounded = false;
  player.roll = 0;
  state.stats.jumps++;
  state.events.push({ type: 'jump', super: boosted });
}

function roll(state: RunState) {
  const { player } = state;
  player.roll = ROLL_TIME;
  if (!player.grounded) player.vy = -FAST_FALL_SPEED;
  state.stats.rolls++;
  state.events.push({ type: 'roll' });
}

export function act(state: RunState, action: Action) {
  if (state.over) return;
  if (action === 'left') moveLane(state, -1);
  else if (action === 'right') moveLane(state, 1);
  else if (action === 'board') {
    if (state.boards <= 0 || state.powers.board > 0 || isFlying(state)) return;
    state.boards--;
    state.powers.board = BOARD_TIME;
    state.events.push({ type: 'boardStart' });
  } else if (!isFlying(state)) {
    if (action === 'down') roll(state);
    else if (state.player.grounded) jump(state);
    else state.buffer = { action, time: INPUT_BUFFER };
  }
}

function takePower(state: RunState, kind: PowerKind | 'board') {
  state.stats.powers++;
  state.events.push({ type: 'power', kind });
  if (kind === 'board') { state.boards++; return; }
  if (kind !== 'wings') { state.powers[kind] = state.options.durations[kind]; return; }

  const { player, distance } = state;
  state.flyUntil = distance + state.speed * state.options.durations.wings;
  player.roll = 0;
  player.grounded = false;
  state.buffer = null;
  // O pouso sempre acontece em pista livre.
  clearTrack(state, state.flyUntil - 3, state.flyUntil + speedAt(state.flyUntil) * (reactionTimeAt(state.flyUntil) + 0.6));
  let lane = player.lane as number;
  let toward = lane === 1 ? -1 : 1;
  for (let d = distance + state.speed * 0.7; d < state.flyUntil - 4;) {
    for (let i = 0; i < 7 && d < state.flyUntil - 4; i++, d += 2.2) addPickup(state, 'coin', lane, d, FLY_HEIGHT + 0.7);
    if (Math.abs(lane + toward) > 1) toward = -toward;
    lane += toward;
    d += state.speed * 0.25;
  }
}

function stumble(state: RunState, obstacle: Obstacle) {
  if (state.invulnerable > 0) return;
  if (state.powers.board > 0) { breakBoard(state); return; }
  if (state.chase > 0) { caught(state); return; }
  state.chase = CHASE_TIME;
  state.invulnerable = 0.35;
  state.events.push({ type: 'stumble', obstacle: obstacle.id });
}

function caught(state: RunState) {
  state.over = true;
  state.events.push({ type: 'caught' });
}

function breakBoard(state: RunState) {
  state.powers.board = 0;
  state.invulnerable = INVULNERABLE_TIME;
  clearTrack(state, state.distance - 15, state.distance + state.speed * INVULNERABLE_TIME);
  state.events.push({ type: 'boardBreak' });
}

function crash(state: RunState, obstacle: Obstacle) {
  if (state.invulnerable > 0) return;
  const light = obstacle.kind === 'cane' || obstacle.kind === 'chocolate' || obstacle.kind === 'hurdle';
  if (state.powers.board > 0) breakBoard(state);
  // Bater de frente em algo leve derruba o objeto e custa um tropeço; em algo pesado, encerra a corrida.
  else if (light) { obstacle.passed = true; stumble(state, obstacle); }
  else caught(state);
}

const isTrain = (o: Obstacle) => o.kind === 'train' || o.kind === 'ramp';

function surfaceHeight(o: Obstacle, start: number, distance: number): number {
  return o.kind === 'ramp' ? o.top * Math.min(1, Math.max(0, (distance - start) / o.length)) : o.top;
}

function overlapsLane(o: Obstacle, x: number): boolean {
  return Math.abs(x - o.lane * LANE_WIDTH) < o.width / 2 + PLAYER.halfWidth;
}

function overlapsLength(o: Obstacle, start: number, distance: number): boolean {
  return distance + PLAYER.halfDepth > start && distance - PLAYER.halfDepth < start + o.length;
}

function collide(state: RunState, previousDistance: number, previousX: number) {
  const { player, distance } = state;
  for (const o of state.obstacles) {
    if (o.passed || state.over) continue;
    const start = obstacleStart(o, distance);
    if (start > distance + 2 || !overlapsLength(o, start, distance) || !overlapsLane(o, player.x)) continue;
    const height = player.roll > 0 ? PLAYER.rollHeight : PLAYER.height;
    const top = surfaceHeight(o, start, distance);
    if (player.y >= top - 0.05 || player.y + height <= o.bottom) continue;
    const solid = isTrain(o);
    if (solid && player.y >= top - STEP_UP) continue;

    const wasBeside = overlapsLength(o, obstacleStart(o, previousDistance), previousDistance) && !overlapsLane(o, previousX);
    const wasInside = overlapsLength(o, obstacleStart(o, previousDistance), previousDistance) && overlapsLane(o, previousX);
    // Levantou cedo demais debaixo do chocolate: continua agachado em vez de punir.
    if (wasInside && o.bottom > PLAYER.rollHeight && player.y < 0.1 && player.roll <= 0) { player.roll = 0.05; continue; }

    const offset = Math.abs(player.x - o.lane * LANE_WIDTH);
    if (wasBeside || offset > 0.75) {
      if (player.lane === o.lane) {
        // Entrou na lateral: volta para a faixa de onde veio.
        player.lane = (o.lane + Math.sign(player.x - o.lane * LANE_WIDTH)) as Lane;
        player.previousLane = o.lane;
      } else o.passed = true;
      stumble(state, o);
    } else if (!solid && top - player.y < CLIP_TOLERANCE) {
      o.passed = true;
      stumble(state, o);
    } else crash(state, o);
  }
}

function groundHeight(state: RunState): number {
  const { player, distance } = state;
  let ground = 0;
  for (const o of state.obstacles) {
    if (o.kind === 'chocolate' || o.kind === 'hurdle' || o.kind === 'cane') continue;
    const start = obstacleStart(o, distance);
    if (!overlapsLength(o, start, distance) || !overlapsLane(o, player.x)) continue;
    const top = surfaceHeight(o, start, distance);
    // Trens perdoam uma chegada um pouco baixa; subir em bolos e copos exige o super pulo.
    const reach = isTrain(o) ? STEP_UP : 0.05;
    if (player.y >= top - reach) ground = Math.max(ground, top);
  }
  return ground;
}

function moveVertically(state: RunState, dt: number) {
  const { player } = state;
  if (isFlying(state)) {
    player.y += (FLY_HEIGHT - player.y) * Math.min(1, dt * 5);
    player.vy = 0;
    return;
  }
  const ground = groundHeight(state);
  const wasGrounded = player.grounded;
  if (player.grounded && player.y - ground < 0.3) player.y = ground;
  else {
    const { gravity } = jumpPhysics(state.distance, JUMP_HEIGHT);
    player.grounded = false;
    player.vy -= gravity * dt;
    player.y += player.vy * dt;
    if (player.vy <= 0 && player.y <= ground) {
      player.y = ground;
      player.vy = 0;
      player.grounded = true;
    }
  }
  if (player.grounded && !wasGrounded) {
    state.events.push({ type: 'land' });
    if (state.buffer) { state.buffer = null; jump(state); }
  }
  const onRoof = player.grounded && ground > 2;
  if (onRoof && !player.onRoof) state.stats.roofs++;
  if (player.grounded) player.onRoof = onRoof;
}

function collect(state: RunState, dt: number) {
  const { player, distance } = state;
  const magnet = state.powers.magnet > 0;
  const reach = PLAYER.height * (player.roll > 0 ? 0.6 : 1);
  const take = (item: Pickup) => {
    if (item.kind === 'coin') {
      state.stats.coins++;
      state.score += 5 * state.options.multiplier;
      state.events.push({ type: 'coin', x: item.x, y: item.y });
    } else takePower(state, item.kind);
  };
  const kept: Pickup[] = [];
  const taken: Pickup[] = [];
  for (const item of state.pickups) {
    const ahead = item.d - distance;
    if (item.kind === 'coin' && magnet && !item.pulled && ahead < 11 && ahead > -1 && Math.abs(item.y - player.y) < 5) item.pulled = true;
    if (item.pulled) {
      const pull = Math.min(1, dt * 14);
      item.x += (player.x - item.x) * pull;
      item.y += (player.y + 0.8 - item.y) * pull;
      item.d += (distance + 0.3 - item.d) * pull;
    }
    const touching = Math.abs(ahead) < 0.8 && Math.abs(item.x - player.x) < 0.95 && item.y > player.y - 0.5 && item.y < player.y + reach + 0.5;
    if (touching) taken.push(item);
    else if (ahead > -VIEW_BEHIND) kept.push(item);
  }
  state.pickups = kept;
  // Depois do laço: pegar as asas acrescenta moedas à lista.
  taken.forEach(take);
}

function step(state: RunState, dt: number) {
  const { player } = state;
  const previousDistance = state.distance;
  const previousX = player.x;
  const wasFlying = isFlying(state);

  state.time += dt;
  state.speed = speedAt(state.distance);
  state.distance += state.speed * dt;
  state.stats.distance = state.distance;
  state.score += state.speed * dt * state.options.multiplier * (state.powers.double > 0 ? 2 : 1);

  const lateral = (LANE_WIDTH / LANE_CHANGE_TIME) * dt;
  const target = player.lane * LANE_WIDTH;
  player.x += Math.max(-lateral, Math.min(lateral, target - player.x));

  player.roll = Math.max(0, player.roll - dt);
  state.invulnerable = Math.max(0, state.invulnerable - dt);
  if (state.buffer && (state.buffer.time -= dt) <= 0) state.buffer = null;
  if (state.chase > 0) {
    state.chase = Math.max(0, state.chase - dt);
    if (state.chase === 0) state.events.push({ type: 'escaped' });
  }
  for (const kind of TIMED_POWERS) {
    if (state.powers[kind] <= 0) continue;
    state.powers[kind] = Math.max(0, state.powers[kind] - dt);
    if (state.powers[kind] === 0) state.events.push({ type: 'powerEnd', kind });
  }
  state.powers.wings = Math.max(0, (state.flyUntil - state.distance) / state.speed);

  moveVertically(state, dt);
  if (wasFlying && !isFlying(state)) {
    state.events.push({ type: 'powerEnd', kind: 'wings' });
    state.invulnerable = Math.max(state.invulnerable, 0.8);
  }
  if (!isFlying(state)) collide(state, previousDistance, previousX);
  if (!state.over) collect(state, dt);
}

/** Entrega os eventos acumulados desde a última chamada, inclusive os gerados por `act`. */
export function drainEvents(state: RunState): GameEvent[] {
  const events = state.events;
  state.events = [];
  return events;
}

export function advance(state: RunState, dt: number) {
  if (state.over) return;
  const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
  for (let i = 0; i < steps && !state.over; i++) step(state, dt / steps);
  state.obstacles = state.obstacles.filter(o => obstacleStart(o, state.distance) + o.length > state.distance - VIEW_BEHIND);
  extendTrack(state);
}
