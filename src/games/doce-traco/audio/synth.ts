import type { Theme } from "../levels";

/** Tudo é sintetizado aqui: não há arquivos de áudio. Serve também a um OfflineAudioContext, para testes. */
type Out = AudioNode;

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function note(ctx: BaseAudioContext, out: Out, type: OscillatorType, midi: number, at: number, dur: number, vol: number, slideTo?: number) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz(midi), at);
  if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(hz(slideTo), at + dur);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function hiss(ctx: BaseAudioContext, out: Out, freq: number, at: number, dur: number, vol: number) {
  let buffer = noises.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noises.set(ctx, buffer);
  }
  const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
  src.buffer = buffer;
  band.type = "bandpass";
  band.frequency.value = freq;
  gain.gain.setValueAtTime(vol, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(band).connect(gain).connect(out);
  src.start(at, Math.random() * 0.2, dur + 0.02);
}

export const effects = {
  /** Açúcar caindo na caneca; sobe de tom conforme ela enche (`full` de 0 a 1). */
  grain(ctx: BaseAudioContext, out: Out, at: number, full: number) {
    note(ctx, out, "sine", 76 + Math.round(full * 12), at, 0.07, 0.09);
    hiss(ctx, out, 6000, at, 0.04, 0.08);
  },
  cup(ctx: BaseAudioContext, out: Out, at: number) {
    [72, 76, 79].forEach((m, i) => note(ctx, out, "triangle", m, at + i * 0.07, 0.35, 0.22));
  },
  /** Uma nota a mais por estrela. */
  win(ctx: BaseAudioContext, out: Out, at: number, stars: number) {
    [67, 72, 76, 79, 84].slice(0, 2 + stars).forEach((m, i) => {
      note(ctx, out, "triangle", m, at + i * 0.13, 0.6, 0.24);
      note(ctx, out, "sine", m + 12, at + i * 0.13, 0.4, 0.08);
    });
  },
  lose(ctx: BaseAudioContext, out: Out, at: number) {
    [64, 60, 55].forEach((m, i) => note(ctx, out, "triangle", m, at + i * 0.16, 0.3, 0.24, m - 1));
  },
  flip(ctx: BaseAudioContext, out: Out, at: number, up: boolean) {
    note(ctx, out, "sine", up ? 55 : 74, at, 0.25, 0.22, up ? 74 : 55);
  },
  undo(ctx: BaseAudioContext, out: Out, at: number) { note(ctx, out, "sine", 69, at, 0.12, 0.16, 60); },
};

interface Song { bpm: number; swing: number; bells: boolean; chords: number[][]; tune: (number | null)[] }

/** Composições próprias. `chords`: baixo + notas, um por compasso; `tune`: colcheias. */
const SONGS: Record<Theme, Song> = {
  cozinha: {
    bpm: 92, swing: 0.17, bells: false,
    chords: [[36, 64, 67, 71], [45, 61, 64, 67], [38, 60, 65, 69], [43, 59, 65, 69], [40, 62, 67, 71], [45, 61, 64, 67], [38, 60, 65, 69], [43, 59, 62, 65]],
    tune: [
      79, null, 76, null, null, 74, 76, null, null, null, 73, null, 76, null, null, null,
      77, null, 74, null, null, 72, 74, null, 71, null, null, null, null, null, null, null,
      79, null, null, 83, null, 81, 79, null, 76, null, 73, null, null, null, null, null,
      74, null, 77, null, 81, null, 79, 77, 74, null, null, null, null, null, null, null,
    ],
  },
  natal: {
    bpm: 108, swing: 0.1, bells: true,
    chords: [[41, 60, 65, 69], [38, 60, 65, 69], [43, 58, 62, 67], [36, 58, 64, 67], [41, 60, 65, 69], [46, 58, 62, 65], [43, 58, 62, 67], [36, 58, 64, 67]],
    tune: [
      81, null, 77, 79, 81, null, null, null, 77, null, 74, null, 77, null, null, null,
      79, null, 74, 77, 79, null, null, null, 76, null, null, 72, 76, null, null, null,
      81, null, 77, 79, 81, null, 84, null, 82, null, 77, null, 74, null, null, null,
      74, null, 79, null, 82, null, 81, 79, 77, null, 76, null, 79, null, null, null,
    ],
  },
};

export const barSeconds = (theme: Theme) => (60 / SONGS[theme].bpm) * 4;

/** Agenda o compasso `bar` da música, começando em `at`. */
export function playBar(ctx: BaseAudioContext, out: Out, theme: Theme, bar: number, at: number) {
  const { bpm, swing, bells, chords, tune } = SONGS[theme];
  const beat = 60 / bpm;
  const k = bar % chords.length;
  const [bass, ...chord] = chords[k];
  const eighth = (i: number) => at + (i / 2) * beat + (i % 2 ? swing * beat : 0);
  note(ctx, out, "triangle", bass, at, beat * 1.4, 0.34);
  note(ctx, out, "triangle", bass + 7, at + 2 * beat, beat * 1.2, 0.26);
  for (const i of [2, 6]) for (const m of chord) note(ctx, out, "sine", m, eighth(i), beat * 0.5, 0.07);
  // Metade das vezes sem melodia, para não cansar.
  if (Math.floor(bar / chords.length) % 2 === 0) {
    tune.slice(k * 8, k * 8 + 8).forEach((m, i) => { if (m !== null) note(ctx, out, "triangle", m, eighth(i), beat * 0.8, 0.1); });
  }
  for (let i = 0; i < 8; i++) hiss(ctx, out, bells ? 9000 : 7000, eighth(i), bells ? 0.09 : 0.03, i % 2 ? 0.03 : bells ? 0.06 : 0.045);
}
