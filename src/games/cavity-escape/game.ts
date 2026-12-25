import { createQualityMonitor } from '@/platform/runtime/adaptive-quality';
import { createFrameLoop } from '@/platform/runtime/frame-loop';
import { GameAudio } from './audio/game-audio';
import { BOARD_TIME, difficultyAt } from './engine/config';
import { createProgress, runOptions, type CharacterId, type Progress } from './engine/progress';
import { act, advance, createRun, drainEvents } from './engine/simulation';
import type { Action, GameEvent, HintKind, PowerKind, RunState, RunStats } from './engine/types';
import { defaultModelSource, type ModelSource } from './render/models';
import { RESCUE_AT, Stage } from './render/stage';

export type Hud = {
  score: number;
  coins: number;
  distance: number;
  boards: number;
  chased: boolean;
  /** Fração restante de cada poder ativo. */
  powers: { kind: PowerKind | 'board'; ratio: number }[];
  hint: HintKind | null;
  /** Poder que a Dra. Estrela acabou de entregar. */
  gift: PowerKind | 'board' | null;
  /** O monstro alcançou: os controles somem durante a cena do resgate. */
  over: boolean;
};
export type RunSummary = { score: number; boards: number; stats: RunStats };
export type GameCallbacks = {
  onHud: (hud: Hud) => void;
  onOver: (summary: RunSummary) => void;
  onContextLost: () => void;
};

const HUD_INTERVAL = 0.08;
const CAUGHT_SCENE = 3.8;
const HINT_RANGE = 17;
const GIFT_MESSAGE = 1.8;

/** Une simulação, palco e som. Não conhece React: a interface conversa por métodos e callbacks. */
export class CavityEscapeGame {
  readonly audio = new GameAudio();
  private stage: Stage;
  private run: RunState = createRun(runOptions(createProgress(), 1));
  private mode: 'menu' | 'running' | 'caught' | 'over' = 'menu';
  private caughtTime = 0;
  private hudTime = 0;
  private rescued = false;
  private gift: { kind: PowerKind | 'board'; until: number } | null = null;
  private disposed = false;
  private monitor = createQualityMonitor(() => this.stage.degrade());
  private loop = createFrameLoop(dt => this.frame(dt));
  private observer: ResizeObserver;

  constructor(private canvas: HTMLCanvasElement, private callbacks: GameCallbacks, source: ModelSource = defaultModelSource) {
    this.stage = new Stage(canvas, source);
    this.observer = new ResizeObserver(() => this.stage.resize());
    this.observer.observe(canvas);
    canvas.addEventListener('webglcontextlost', this.contextLost);
  }

  private contextLost = (event: Event) => {
    event.preventDefault();
    this.loop.stop();
    if (!this.disposed) this.callbacks.onContextLost();
  };

  async load(character: CharacterId, onProgress: (ratio: number) => void) {
    await this.stage.models.loadEssential(character, ratio => { if (!this.disposed) onProgress(ratio); });
    if (this.disposed) return;
    this.stage.build(character);
    this.menu();
    this.loop.start();
    this.stage.models.loadRest();
  }

  async setCharacter(character: CharacterId) {
    await this.stage.models.load(`kid-${character}`);
    if (!this.disposed) this.stage.setCharacter(character);
  }

  menu() {
    this.run = createRun(runOptions(createProgress(), 1));
    this.run.obstacles = [];
    this.run.pickups = [];
    this.mode = 'menu';
    this.stage.setMode('menu');
    this.audio.setMusic(false);
    this.loop.start();
  }

  start(progress: Progress, seed = Math.floor(Math.random() * 2 ** 31)) {
    this.run = createRun(runOptions(progress, seed));
    this.mode = 'running';
    this.stage.setMode('run');
    this.audio.setMusic(true);
    this.hudTime = HUD_INTERVAL;
    this.gift = null;
    this.loop.start();
  }

  act(action: Action) { if (this.mode === 'running') act(this.run, action); }

  pause() { this.loop.stop(); this.audio.suspend(); }
  resume() { this.audio.unlock(); this.loop.start(); }

  private frame(dt: number) {
    const { run } = this;
    if (this.mode === 'running') {
      this.monitor.sample(dt);
      advance(run, dt);
      const events = drainEvents(run);
      for (const event of events) this.handle(event);
      this.hudTime += dt;
      if (this.hudTime >= HUD_INTERVAL || events.some(e => e.type === 'power' || e.type === 'stumble')) { this.hudTime = 0; this.callbacks.onHud(this.hud()); }
    } else if (this.mode === 'caught') {
      this.caughtTime += dt;
      if (!this.rescued && this.caughtTime >= RESCUE_AT) {
        this.rescued = true;
        this.stage.rescue();
        this.audio.rescue();
      }
      if (this.caughtTime >= CAUGHT_SCENE) {
        this.mode = 'over';
        this.callbacks.onOver(this.summary());
      }
    }
    this.audio.update(difficultyAt(run.distance), run.chase > 0);
    this.stage.update(run, dt);
  }

  private handle(event: GameEvent) {
    this.audio.play(event);
    this.stage.handle(event, this.run);
    if (event.type === 'power') this.gift = { kind: event.kind, until: this.run.time + GIFT_MESSAGE };
    if (event.type === 'stumble' || event.type === 'boardBreak') navigator.vibrate?.(60);
    if (event.type === 'caught') {
      navigator.vibrate?.([90, 50, 140]);
      this.mode = 'caught';
      this.caughtTime = 0;
      this.rescued = false;
      this.audio.setMusic(false);
      this.stage.setMode('caught');
      this.callbacks.onHud(this.hud());
    }
  }

  private hud(): Hud {
    const { run } = this;
    const { durations } = run.options;
    const powers = (Object.keys(run.powers) as (PowerKind | 'board')[])
      .filter(kind => run.powers[kind] > 0)
      .map(kind => ({ kind, ratio: Math.min(1, run.powers[kind] / (kind === 'board' ? BOARD_TIME : durations[kind])) }));
    const hint = run.hints.find(h => h.d - run.distance > -0.5 && h.d - run.distance < HINT_RANGE);
    return { score: Math.floor(run.score), coins: run.stats.coins, distance: Math.floor(run.distance), boards: run.boards, chased: run.chase > 0 && !run.over, powers: run.over ? [] : powers, hint: run.over ? null : hint?.kind ?? null, gift: !run.over && this.gift && this.gift.until > run.time ? this.gift.kind : null, over: run.over };
  }

  summary(): RunSummary { return { score: this.run.score, boards: this.run.boards, stats: { ...this.run.stats } }; }

  /** Acesso para testes automatizados em desenvolvimento. */
  inspect() { return { run: this.run, mode: this.mode, drawCalls: this.stage.drawCalls, triangles: this.stage.triangles }; }

  dispose() {
    this.disposed = true;
    this.loop.stop();
    this.observer.disconnect();
    this.canvas.removeEventListener('webglcontextlost', this.contextLost);
    this.audio.dispose();
    this.stage.dispose();
  }
}
