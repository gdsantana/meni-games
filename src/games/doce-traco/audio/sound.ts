import type { Theme } from "../levels";
import type { Channel } from "../storage/game-storage";
import { barSeconds, effects, playBar } from "./synth";

/** Som do jogo. Só começa depois do primeiro toque, como os navegadores exigem. */
export class Sound {
  private ctx: AudioContext | null = null;
  private readonly out: Partial<Record<Channel, GainNode>> = {};
  private theme: Theme = "cozinha";
  private bar = 0;
  private nextBar = 0;
  private lastGrain = 0;

  /** `on`: canais ligados; chame `applyVolume` ao mudar. `signal` encerra tudo ao sair do jogo. */
  constructor(private readonly on: Readonly<Record<Channel, boolean>>, signal: AbortSignal) {
    for (const type of ["pointerup", "click", "keydown"]) addEventListener(type, () => this.unlock(), { signal });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) void this.ctx?.suspend().catch(() => {});
      else void this.ctx?.resume().catch(() => {});
    }, { signal });
    // Agenda a música um pouco à frente.
    const timer = setInterval(() => this.schedule(), 200);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      void this.ctx?.close().catch(() => {});
    });
  }

  setTheme(theme: Theme) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.bar = 0;
  }

  /** Limita a frequência: são dezenas de grãos por segundo. */
  grain(full: number) {
    const now = this.ctx?.currentTime ?? 0;
    if (now - this.lastGrain < 0.05) return;
    this.lastGrain = now;
    this.play((c, o) => effects.grain(c, o, now, full));
  }
  cup() { this.play((c, o) => effects.cup(c, o, c.currentTime)); }
  win(stars: number) { this.play((c, o) => effects.win(c, o, c.currentTime, stars)); }
  lose() { this.play((c, o) => effects.lose(c, o, c.currentTime)); }
  flip(up: boolean) { this.play((c, o) => effects.flip(c, o, c.currentTime, up)); }
  undo() { this.play((c, o) => effects.undo(c, o, c.currentTime)); }

  private play(fn: (ctx: AudioContext, out: GainNode) => void) {
    if (this.ctx?.state === "running" && this.on.effects) fn(this.ctx, this.out.effects!);
  }

  private unlock() {
    if (!this.ctx) {
      if (typeof AudioContext === "undefined") return;
      this.ctx = new AudioContext();
      for (const c of ["music", "effects"] as const) {
        this.out[c] = this.ctx.createGain();
        this.out[c].connect(this.ctx.destination);
      }
      this.applyVolume();
    }
    if (this.ctx.state !== "running" && !document.hidden) void this.ctx.resume().catch(() => {});
  }

  applyVolume() {
    if (this.out.music) this.out.music.gain.value = this.on.music ? 0.7 : 0;
    if (this.out.effects) this.out.effects.gain.value = this.on.effects ? 1.4 : 0;
  }

  private schedule() {
    const { ctx } = this;
    if (ctx?.state !== "running" || !this.on.music) return;
    if (this.nextBar < ctx.currentTime) this.nextBar = ctx.currentTime + 0.1;
    if (this.nextBar - ctx.currentTime > 0.5) return;
    playBar(ctx, this.out.music!, this.theme, this.bar++, this.nextBar);
    this.nextBar += barSeconds(this.theme);
  }
}
