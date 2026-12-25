import { createVersionedStorage } from "@/platform/storage/versioned-storage";

export type Channel = "music" | "effects";
interface Saved { stars: Record<string, number>; sound: Record<Channel, boolean> }

function parse(data: unknown): Saved | null {
  if (!data || typeof data !== "object") return null;
  const { stars, sound } = data as Partial<Saved>;
  return {
    stars: Object.fromEntries(Object.entries(stars ?? {}).filter(([, n]) => n === 1 || n === 2 || n === 3)),
    sound: { music: sound?.music !== false, effects: sound?.effects !== false },
  };
}

export const savedGame = createVersionedStorage("doce-traco", 1, parse);

/** Melhor resultado de cada fase e preferências de som. Sem armazenamento, o jogo funciona e só não lembra. */
export class GameStorage {
  private readonly saved: Saved = savedGame.load() ?? { stars: {}, sound: { music: true, effects: true } };

  get sound(): Readonly<Record<Channel, boolean>> { return this.saved.sound; }

  /** 0 se a fase ainda não foi vencida. */
  stars(id: number) { return this.saved.stars[id] ?? 0; }

  complete(id: number, stars: number) {
    this.saved.stars[id] = Math.max(stars, this.stars(id));
    savedGame.save(this.saved);
  }

  toggleSound(channel: Channel) {
    this.saved.sound[channel] = !this.saved.sound[channel];
    savedGame.save(this.saved);
  }
}
