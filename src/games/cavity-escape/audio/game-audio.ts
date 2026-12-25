import { Synth } from '@/platform/runtime/synth';
import type { GameEvent } from '../engine/types';

const note = (semitones: number) => 220 * 2 ** (semitones / 12);
/** Progressão C – Am – F – G, em semitons a partir de A3. */
const CHORDS = [[3, 7, 10], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]];
const MELODY = [0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 0, 2, 1, 2, 1];
const LOOKAHEAD = 0.25;

/** Efeitos e música da corrida, tudo sintetizado na hora. */
export class GameAudio {
  private synth = new Synth();
  private nextStep = 0;
  private step = 0;
  private playing = false;
  private streak = 0;
  private lastCoin = 0;

  unlock() { this.synth.unlock(); }
  setMuted(muted: boolean) { this.synth.setMuted(muted); }
  setMusic(playing: boolean) { this.playing = playing; if (playing) { this.nextStep = 0; this.step = 0; } }
  suspend() { this.synth.suspend(); }
  dispose() { this.synth.dispose(); }

  /** Agenda as próximas notas; a música acelera com a corrida e fica tensa na perseguição. */
  update(intensity: number, chased: boolean) {
    const now = this.synth.time;
    if (now === null || !this.playing) return;
    if (this.nextStep < now) this.nextStep = now + 0.05;
    const length = 60 / (128 + 34 * intensity) / 4;
    while (this.nextStep < now + LOOKAHEAD) {
      const at = this.nextStep, i = this.step % 16, chord = CHORDS[Math.floor(this.step / 16) % 4];
      if (i % 4 === 0) this.synth.tone({ from: 130, to: 45, duration: 0.13, volume: 0.22 }, at);
      if (i % 8 === 4) this.synth.noise({ duration: 0.1, volume: 0.07, from: 1900 }, at);
      if (i % 4 === 2) this.synth.noise({ duration: 0.035, volume: 0.035, filter: 'highpass', from: 7000 }, at);
      if (i % 4 !== 1) this.synth.tone({ from: note(chord[0] - 24), duration: length * 1.4, type: 'triangle', volume: 0.13 }, at);
      if (i % 2 === 0 || this.step % 64 > 47) this.synth.tone({ from: note(chord[MELODY[(i + (this.step >> 6)) % 16]] + 12), duration: 0.14, type: 'square', volume: 0.018 }, at);
      if (chased && i % 2 === 0) this.synth.tone({ from: note(i % 4 ? 25 : 24), duration: 0.07, type: 'sawtooth', volume: 0.022 }, at);
      this.step++;
      this.nextStep += length;
    }
  }

  tap() { this.synth.tone({ from: 520, to: 780, duration: 0.08, type: 'triangle', volume: 0.14 }); }
  buy() { [0, 4, 7, 12].forEach((n, i) => this.synth.tone({ from: note(n + 12), duration: 0.16, type: 'triangle', volume: 0.12, delay: i * 0.06 })); }
  denied() { this.synth.tone({ from: 200, to: 140, duration: 0.16, type: 'square', volume: 0.06 }); }

  play(event: GameEvent) {
    const s = this.synth;
    switch (event.type) {
      case 'coin': {
        const now = s.time ?? 0;
        this.streak = now - this.lastCoin < 0.6 ? Math.min(14, this.streak + 1) : 0;
        this.lastCoin = now;
        const base = 988 * 2 ** (this.streak / 24);
        s.tone({ from: base, duration: 0.07, type: 'triangle', volume: 0.1 });
        s.tone({ from: base * 1.335, duration: 0.14, type: 'triangle', volume: 0.1, delay: 0.05 });
        break;
      }
      case 'lane': s.noise({ duration: 0.11, volume: 0.09, from: 900, to: 2200 }); break;
      case 'jump': s.tone({ from: event.super ? 260 : 300, to: event.super ? 980 : 640, duration: event.super ? 0.32 : 0.18, type: 'triangle', volume: 0.15 }); break;
      case 'land': s.tone({ from: 140, to: 70, duration: 0.07, volume: 0.16 }); break;
      case 'roll': s.noise({ duration: 0.28, volume: 0.13, from: 1600, to: 350 }); break;
      case 'power': [0, 4, 7, 12, 16].forEach((n, i) => s.tone({ from: note(n + 15), duration: 0.16, type: 'triangle', volume: 0.12, delay: i * 0.05 })); break;
      case 'powerEnd': s.tone({ from: 620, to: 310, duration: 0.22, type: 'triangle', volume: 0.09 }); break;
      case 'boardStart': s.tone({ from: 180, to: 720, duration: 0.3, type: 'sawtooth', volume: 0.06 }); break;
      case 'boardBreak': s.noise({ duration: 0.4, volume: 0.25, filter: 'lowpass', from: 2600, to: 300 }); s.tone({ from: 420, to: 90, duration: 0.35, type: 'square', volume: 0.08 }); break;
      case 'stumble': s.tone({ from: 230, to: 85, duration: 0.2, type: 'square', volume: 0.1 }); s.noise({ duration: 0.14, volume: 0.2, filter: 'lowpass', from: 900 }); this.growl(0.45, 0.2); break;
      case 'escaped': s.tone({ from: 440, to: 660, duration: 0.16, type: 'triangle', volume: 0.08 }); break;
      case 'caught':
        s.noise({ duration: 0.3, volume: 0.3, filter: 'lowpass', from: 1400, to: 200 });
        this.growl(0.8, 0.25);
        break;
    }
  }

  /** Varinha da Dra. Estrela: arpejo brilhante e um acorde de vitória. */
  rescue() {
    [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => this.synth.tone({ from: note(n + 15), duration: 0.3, type: 'triangle', volume: 0.1, delay: i * 0.06 }));
    [3, 7, 10, 15].forEach(n => this.synth.tone({ from: note(n), duration: 1.1, type: 'triangle', volume: 0.07, delay: 0.6, attack: 0.03 }));
    this.synth.tone({ from: 420, to: 130, duration: 0.7, type: 'sawtooth', volume: 0.03, delay: 0.15 });
  }

  /** Barriga do monstro roncando de fome de açúcar. */
  private growl(duration: number, delay: number) {
    this.synth.tone({ from: 95, to: 58, duration, type: 'sawtooth', volume: 0.12, delay, attack: 0.06 });
    this.synth.tone({ from: 101, to: 55, duration, type: 'square', volume: 0.05, delay, attack: 0.06 });
    this.synth.noise({ duration, volume: 0.07, filter: 'lowpass', from: 420, to: 160, delay });
  }
}
