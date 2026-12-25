import { grainOf } from "../levels/colors";
import type { Level, Point, Rect } from "../levels/types";
import {
  ACCEL, BAND_H, CELL, COLS, CUP_WALL, ERASE_RADIUS, LINE_CELLS, MAX_GRAINS, MAX_GRAINS_WRAP, MAX_SPEED,
  MIN_STROKE, ROLL_REACH, ROWS, SAUCER_H, SAUCER_OUT, STEPS_PER_SECOND, WORLD_H, WORLD_W,
} from "./constants";

export interface Stroke {
  /** Trechos contínuos, com um ponto por unidade: a linha se parte onde não se desenha ou foi apagada. */
  runs: Point[][];
  /** Células que este traço tornou sólidas, sem repetição. */
  cells: Set<number>;
}

export interface CupState {
  cell: Rect;
  flip: boolean;
  strict: boolean;
  remaining: number;
  target: number;
  /** Valor do grão que conta. */
  accepts: number;
  /** Passo em que caiu o último grão da cor errada; -1 se nunca. */
  wrongAt: number;
}

const toCells = (r: Rect): Rect => ({
  x: Math.round(r.x / CELL), y: Math.round(r.y / CELL),
  w: Math.round(r.w / CELL), h: Math.round(r.h / CELL),
});

const inside = (r: Rect, x: number, y: number) =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/** Pontos de `a` (exclusive) a `b`, a no máximo uma unidade um do outro. */
function* between(a: Point, b: Point): Generator<Point> {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
  for (let i = 1; i <= n; i++) yield { x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n };
}

const distToSegment = (p: Point, a: Point, b: Point) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
};

/**
 * Simulação do açúcar. Não conhece DOM nem canvas e é determinística:
 * mesma semente e mesmos comandos nos mesmos passos dão o mesmo resultado.
 */
export class World {
  /** 0 = vazio; senão, a cor do grão (ver `grainOf`). */
  readonly grains = new Uint8Array(COLS * ROWS);
  /** Quantos sólidos cobrem a célula. É contagem porque linhas se cruzam e podem ser desfeitas. */
  readonly solid = new Uint16Array(COLS * ROWS);
  /** Linhas do jogador. */
  readonly strokes: Stroke[] = [];
  /** Linhas que vieram com a fase. */
  readonly fixed: Stroke[];
  readonly cups: CupState[];
  grainCount = 0;
  /** Linhas feitas (ou apagadas) nesta tentativa, inclusive as desfeitas. Toques acidentais não contam. */
  drawn = 0;
  tick = 0;
  /** 1 = para baixo; -1 = para cima. */
  gravity: 1 | -1 = 1;
  /** Caiu açúcar errado numa caneca exclusiva. */
  lost = false;
  /** Zonas onde não se desenha, em unidades. */
  readonly noDraw: Rect[];

  /** Cor que o filtro dá ao grão que entra na célula; 0 = sem filtro. */
  private readonly tint = new Uint8Array(COLS * ROWS);
  /** Célula de saída do portal, para as células de entrada; 0 = não é portal. */
  private readonly warp = new Uint32Array(COLS * ROWS);
  private readonly speed = new Float32Array(COLS * ROWS);
  private readonly dir = new Int8Array(COLS * ROWS);
  /** Último passo em que o grão da célula foi processado. */
  private readonly stamp = new Uint32Array(COLS * ROWS);
  /** Grãos por linha da grade, para pular linhas vazias. */
  private readonly rowCount = new Uint16Array(ROWS);
  private readonly pending: number[];
  private seed: number;

  /** Traço em andamento. */
  private current: { stroke: Stroke; length: number; broken: boolean } | null = null;
  /** Posição do dedo, enquanto toca a tela. */
  cursor: Point | null = null;
  /** No modo de apagar: como as linhas da fase estavam antes de cada apagada. */
  private readonly history: Point[][][][] = [];
  private beforeErase: Point[][][] | null = null;

  constructor(readonly level: Level, seed = 1) {
    this.seed = seed >>> 0;
    this.pending = level.emitters.map(() => 0);
    this.cups = level.cups.map((c) => ({
      cell: toCells(c), flip: !!c.flip, strict: !!c.strict,
      remaining: c.target, target: c.target, accepts: grainOf(c.color), wrongAt: -1,
    }));
    this.noDraw = [
      ...level.cups.map(({ x, y, w, h, flip }) => ({
        x: x - SAUCER_OUT, y: y - 4 - (flip ? SAUCER_H : 0), w: w + 2 * SAUCER_OUT, h: h + SAUCER_H + 8,
      })),
      // Com gravidade, o açucareiro vira e ocupa os dois lados do bico.
      ...level.emitters.map(({ x, y }) => ({ x: x - 24, y: y - 60, w: 48, h: level.gravity ? 120 : 66 })),
    ];
    for (const r of level.solids) this.fill(toCells(r));
    for (const f of level.filters ?? []) {
      const r = toCells(f);
      for (let y = r.y; y < r.y + r.h; y++) this.tint.fill(grainOf(f.color), y * COLS + r.x, y * COLS + r.x + r.w);
    }
    for (const p of level.portals ?? []) {
      const a = toCells({ ...p.from, w: p.w, h: BAND_H }), b = toCells({ ...p.to, w: p.w, h: BAND_H });
      const exit = (b.y + (b.h >> 1)) * COLS + b.x;
      for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) this.warp[(a.y + y) * COLS + a.x + x] = exit + x;
    }
    for (const { x, y, w, h, flip } of level.cups) {
      this.fill(toCells({ x: x - SAUCER_OUT, y: flip ? y - SAUCER_H : y + h, w: w + 2 * SAUCER_OUT, h: SAUCER_H }));
    }
    for (const { cell: c, flip } of this.cups) {
      this.fill({ x: c.x, y: c.y, w: CUP_WALL, h: c.h });
      this.fill({ x: c.x + c.w - CUP_WALL, y: c.y, w: CUP_WALL, h: c.h });
      this.fill({ x: c.x, y: flip ? c.y : c.y + c.h - CUP_WALL, w: c.w, h: CUP_WALL });
    }
    this.fixed = (level.lines ?? []).map((path) => {
      const pts = path.map(([x, y]) => ({ x, y }));
      const run = [pts[0]];
      for (let i = 1; i < pts.length; i++) run.push(...between(pts[i - 1], pts[i]));
      return this.solidify([run]);
    });
  }

  get won() { return this.cups.length > 0 && !this.lost && this.cups.every((c) => c.remaining === 0); }
  get canUndo() { return (this.level.erase ? this.history : this.strokes).length > 0; }

  // ---- Comandos ------------------------------------------------------------

  beginStroke(x: number, y: number) {
    this.endStroke();
    this.cursor = { x, y };
    if (this.level.erase) {
      this.beforeErase = this.fixed.map((s) => s.runs);
      this.eraseAlong(this.cursor, this.cursor);
      return;
    }
    const stroke: Stroke = { runs: [], cells: new Set() };
    this.strokes.push(stroke);
    this.current = { stroke, length: 0, broken: true };
    this.drawPoint(this.cursor);
  }

  /** Liga o último ponto a este sem deixar buracos, por mais rápido que o dedo vá. */
  extendStroke(x: number, y: number) {
    if (!this.cursor) return;
    const from = this.cursor, to = { x, y };
    this.cursor = to;
    if (this.beforeErase) this.eraseAlong(from, to);
    else if (this.current) {
      for (const p of between(from, to)) this.drawPoint(p);
      this.current.length += Math.hypot(to.x - from.x, to.y - from.y);
    }
  }

  endStroke() {
    this.cursor = null;
    if (this.beforeErase) {
      const before = this.beforeErase;
      this.beforeErase = null;
      if (this.fixed.some((s, i) => s.runs !== before[i])) {
        this.history.push(before);
        this.drawn++;
      }
    }
    if (this.current) {
      const { stroke, length } = this.current;
      this.current = null;
      if (length < MIN_STROKE || stroke.cells.size === 0) {
        this.strokes.splice(this.strokes.indexOf(stroke), 1);
        this.soften(stroke);
      } else this.drawn++;
    }
  }

  undo() {
    this.endStroke();
    if (this.level.erase) {
      this.history.pop()?.forEach((runs, i) => { if (this.fixed[i].runs !== runs) this.replaceRuns(i, runs); });
      return;
    }
    const s = this.strokes.pop();
    if (s) this.soften(s);
  }

  flip() {
    if (!this.level.gravity) return;
    this.gravity = this.gravity === 1 ? -1 : 1;
    this.speed.fill(1);
  }

  // ---- Linhas --------------------------------------------------------------

  private drawPoint(p: Point) {
    const cur = this.current!;
    if (p.x < 0 || p.y < 0 || p.x >= WORLD_W || p.y >= WORLD_H || this.noDraw.some((r) => inside(r, p.x, p.y))) {
      cur.broken = true;
      return;
    }
    if (cur.broken) { cur.stroke.runs.push([]); cur.broken = false; }
    cur.stroke.runs[cur.stroke.runs.length - 1].push(p);
    this.cover(cur.stroke, p);
  }

  private eraseAlong(a: Point, b: Point) {
    this.fixed.forEach((s, i) => {
      const runs: Point[][] = [];
      let cut = false;
      for (const run of s.runs) {
        let part: Point[] = [];
        for (const p of run) {
          if (distToSegment(p, a, b) > ERASE_RADIUS) part.push(p);
          else {
            cut = true;
            if (part.length) runs.push(part);
            part = [];
          }
        }
        if (part.length) runs.push(part);
      }
      if (cut) this.replaceRuns(i, runs);
    });
  }

  private replaceRuns(i: number, runs: Point[][]) {
    this.soften(this.fixed[i]);
    this.fixed[i] = this.solidify(runs);
  }

  private solidify(runs: Point[][]): Stroke {
    const s: Stroke = { runs, cells: new Set() };
    for (const run of runs) for (const p of run) this.cover(s, p);
    return s;
  }

  private soften(s: Stroke) { for (const c of s.cells) this.solid[c]--; }

  /** Torna sólido o quadrado de LINE_CELLS em volta do ponto. */
  private cover(s: Stroke, { x, y }: Point) {
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), r = (LINE_CELLS - 1) / 2;
    for (let j = Math.max(0, cy - r); j <= Math.min(ROWS - 1, cy + r); j++) {
      for (let i = Math.max(0, cx - r); i <= Math.min(COLS - 1, cx + r); i++) {
        const c = j * COLS + i;
        if (s.cells.has(c)) continue;
        s.cells.add(c);
        this.solid[c]++;
        if (this.grains[c]) this.pushAside(c);
      }
    }
  }

  /** Linha sobre um grão: ele vai para a célula livre mais próxima, contra a gravidade, ou some. */
  private pushAside(from: number) {
    for (let k = 1; k <= 12; k++) {
      const c = from - k * COLS * this.gravity;
      if (c < 0 || c >= COLS * ROWS) break;
      if (this.free(c)) { this.move(from, c); return; }
    }
    this.remove(from);
  }

  private fill(r: Rect) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) this.solid[y * COLS + x]++;
  }

  // ---- Física --------------------------------------------------------------

  step() {
    this.tick++;
    // Começa por onde o açúcar chega, para que uma coluna caia junta. O sentido
    // horizontal alterna para não puxar o açúcar sempre para o mesmo lado.
    const ltr = this.tick % 2 === 0;
    for (let k = 0; k < ROWS; k++) {
      const y = this.gravity === 1 ? ROWS - 1 - k : k;
      if (this.rowCount[y] === 0) continue;
      const row = y * COLS;
      for (let i = 0; i < COLS; i++) {
        const c = row + (ltr ? i : COLS - 1 - i);
        if (this.grains[c] && this.stamp[c] !== this.tick) this.stepGrain(c);
      }
    }
    if (!this.won && !this.lost) this.emit();
  }

  private stepGrain(start: number) {
    const fall = COLS * this.gravity;
    const lastRow = this.gravity === 1 ? ROWS - 1 : 0;
    let c = start;
    let moved = false;
    const n = Math.floor(this.speed[c]);
    this.stamp[c] = this.tick;
    for (let k = 0; k < n; k++) {
      const x = c % COLS;
      if (x === 0 || x === COLS - 1) { this.remove(c); return; }
      let next = -1;
      if ((c - x) / COLS === lastRow) {
        if (!this.level.wrap) { this.remove(c); return; }
        const across = (ROWS - 1 - lastRow) * COLS + x;
        if (this.free(across)) next = across;
      } else {
        const d = this.dir[c];
        const below = c + fall;
        if (this.free(below)) next = below;
        // A diagonal exige o lado livre também, senão o grão vazaria por linhas finas.
        else if (this.free(below + d) && this.free(c + d)) next = below + d;
        else if (this.free(below - d) && this.free(c - d)) { next = below - d; this.dir[c] = -d; }
        else if (this.solid[below]) {
          const roll = this.findDrop(c, d, fall) || this.findDrop(c, -d, fall);
          if (roll) {
            this.dir[c] = roll;
            this.speed[c] = Math.max(1, this.speed[c] * 0.9);
            this.move(c, c + roll);
            moved = true;
          }
        }
      }
      const exit = next < 0 ? 0 : this.warp[next];
      if (exit) next = this.free(exit) ? exit : -1;
      if (next < 0) break;
      this.move(c, next);
      c = next;
      moved = true;
      if (this.catchInCup(c)) return;
    }
    if (!moved) this.speed[c] = 1;
    else if (this.grains[c]) this.speed[c] = Math.min(MAX_SPEED, this.speed[c] + ACCEL);
  }

  /** Há um degrau a até ROLL_REACH células neste lado? Devolve o lado, ou 0. */
  private findDrop(c: number, d: number, fall: number): number {
    const x = c % COLS;
    for (let i = 1; i <= ROLL_REACH; i++) {
      const nx = x + d * i;
      if (nx < 0 || nx >= COLS || !this.free(c + d * i)) return 0;
      if (this.free(c + d * i + fall)) return d;
    }
    return 0;
  }

  private catchInCup(c: number): boolean {
    const x = c % COLS, y = (c - x) / COLS;
    for (const cup of this.cups) {
      const r = cup.cell;
      if (x < r.x + CUP_WALL || x >= r.x + r.w - CUP_WALL) continue;
      // Passada a boca, já conta.
      if (cup.flip ? y < r.y || y >= r.y + r.h - CUP_WALL : y < r.y + CUP_WALL || y >= r.y + r.h) continue;
      const right = this.grains[c] === cup.accepts;
      this.remove(c);
      if (right) { if (cup.remaining > 0) cup.remaining--; }
      else if (cup.remaining > 0) {
        cup.wrongAt = this.tick;
        if (cup.strict) this.lost = true;
      }
      return true;
    }
    return false;
  }

  private emit() {
    if (this.grainCount >= (this.level.wrap ? MAX_GRAINS_WRAP : MAX_GRAINS)) return;
    this.level.emitters.forEach((e, i) => {
      this.pending[i] += e.rate / STEPS_PER_SECOND;
      while (this.pending[i] >= 1) {
        this.pending[i]--;
        const x = Math.round(e.x / CELL) - 2 + Math.floor(this.random() * 4);
        const c = Math.round(e.y / CELL) * COLS + x;
        if (!this.free(c)) continue;
        this.grains[c] = 1;
        this.speed[c] = 1;
        this.dir[c] = this.random() < 0.5 ? -1 : 1;
        this.grainCount++;
        this.rowCount[Math.floor(c / COLS)]++;
      }
    });
  }

  private free(c: number) { return this.grains[c] === 0 && this.solid[c] === 0; }

  private move(from: number, to: number) {
    this.grains[to] = this.tint[to] || this.grains[from];
    this.speed[to] = this.speed[from];
    this.dir[to] = this.dir[from];
    this.stamp[to] = this.stamp[from];
    this.grains[from] = 0;
    this.rowCount[Math.floor(from / COLS)]--;
    this.rowCount[Math.floor(to / COLS)]++;
  }

  private remove(c: number) {
    this.grains[c] = 0;
    this.grainCount--;
    this.rowCount[Math.floor(c / COLS)]--;
  }

  /** mulberry32 */
  private random() {
    let t = (this.seed = (this.seed + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
