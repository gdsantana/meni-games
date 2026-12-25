import { COLORS, type SugarColor } from "../levels/colors";
import type { Theme } from "../levels";
import type { Cup, Filter, Portal } from "../levels/types";
import { BAND_H, CELL, ERASE_RADIUS, COLS, LINE_WIDTH, ROWS, SAUCER_H, SAUCER_OUT, WORLD_H, WORLD_W } from "../engine/constants";
import type { Point } from "../levels/types";
import type { CupState, Stroke, World } from "../engine/world";

const FONT = '"Lilita One", "Arial Rounded MT Bold", system-ui, sans-serif';
const C = {
  line: "#ffb454", chalk: "#8fe0da", cream: "#fff6e6", creamShade: "#e9d6b8", ink: "#0b3337",
  glass: "#5fa3a6", glassLight: "#a9d3d2", chrome: "#dfe9e8", chromeShade: "#9db7b8", danger: "#d7263d",
};
/** Cores do ambiente. As da página ficam em components/doce-traco.css, em [data-theme]. */
const THEMES = {
  cozinha: {
    wall: "#0f4a50", light: "#175a60", outside: "#0b3a3f", awning: "#125359",
    wood: "#c26a4a", woodLight: "#e08c69", woodShade: "#96492f",
  },
  natal: {
    wall: "#571a2b", light: "#6b2438", outside: "#43111f", awning: "#8c2f42",
    wood: "#3f8f63", woodLight: "#6fbf8c", woodShade: "#2a6a47",
  },
} satisfies Record<Theme, Record<string, string>>;

interface Paint { cup: string; shade: string; fill: string; grains: string[] }
/** Cada cor tem também um símbolo (drawSymbol), para não depender só do matiz. */
const PAINT: Record<SugarColor, Paint> = {
  branco: { cup: C.cream, shade: C.creamShade, fill: "#ffce85", grains: ["#ffffff", "#fffbf4", "#f6eee2", "#ffffff"] },
  morango: { cup: "#ff9db4", shade: "#e27a95", fill: "#f4557c", grains: ["#ff7d9c", "#ff96b0", "#ff6a8d", "#ffa9bf"] },
  limao: { cup: "#cdee72", shade: "#a5cb45", fill: "#97cc1f", grains: ["#bdea45", "#cdf26a", "#aede2f", "#d9f78a"] },
  mirtilo: { cup: "#a3c8ff", shade: "#7ba5e6", fill: "#5b93f0", grains: ["#7db2ff", "#96c2ff", "#6ba5fb", "#b0d1ff"] },
};
const VARIANTS = 4;
/** Cor de cada tom, em ABGR (ImageData little-endian): cristais, não uma massa chapada. */
const SHADES = Uint32Array.from(COLORS.flatMap((c) => PAINT[c].grains), (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0xff000000 | ((n & 0xff) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
});
/** Altura das ondas do toldo, no topo do mundo. */
const AWNING = 10;
/** Uma cor por par de portais. */
const PORTALS = ["#ffd84d", "#c9a7ff", "#ff9a5c"];
/** Por quantos passos a caneca acusa açúcar da cor errada. */
const WRONG_STEPS = 12;

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly grainCanvas = document.createElement("canvas");
  private readonly grainCtx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly pixels: Uint32Array;
  /** Tom fixo por célula, sorteado uma vez para não formar listras. */
  private readonly shade = Uint8Array.from({ length: COLS * ROWS }, () => Math.random() * VARIANTS);
  /** Posição e escala do mundo dentro da tela, em px de CSS. */
  scale = 1;
  offsetX = 0;
  offsetY = 0;
  private dpr = 1;
  private env: (typeof THEMES)[Theme] = THEMES.cozinha;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    this.grainCanvas.width = COLS;
    this.grainCanvas.height = ROWS;
    this.grainCtx = this.grainCanvas.getContext("2d")!;
    this.image = this.grainCtx.createImageData(COLS, ROWS);
    this.pixels = new Uint32Array(this.image.data.buffer);
  }

  setTheme(theme: Theme) { this.env = THEMES[theme]; }

  resize(width: number, height: number, dpr: number) {
    this.dpr = Math.min(dpr, 3);
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
    this.scale = Math.min(width / WORLD_W, height / WORLD_H);
    this.offsetX = (width - WORLD_W * this.scale) / 2;
    // Encosta embaixo: a sobra vira espaço para os botões, e o açúcar cai até a borda.
    this.offsetY = height - WORLD_H * this.scale;
  }

  toScreen(x: number, y: number): Point {
    return { x: this.offsetX + x * this.scale, y: this.offsetY + y * this.scale };
  }

  toWorld(clientX: number, clientY: number): Point {
    return { x: (clientX - this.offsetX) / this.scale, y: (clientY - this.offsetY) / this.scale };
  }

  /** `time` em segundos, só para animações. */
  draw(world: World, time: number) {
    const { ctx, scale, dpr } = this;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.env.wall;
    ctx.fillRect(0, 0, w, h);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, this.offsetX * dpr, this.offsetY * dpr);

    if (this.env === THEMES.natal) this.drawSnowyWindow();
    else this.drawWindowLight();
    this.drawSolids(world);
    this.drawStrokes(world.fixed, world.level.erase ? C.chalk : this.env.woodLight);
    this.drawStrokes(world.strokes, C.line);
    for (const f of world.level.filters ?? []) this.drawFilter(f);
    world.level.portals?.forEach((p, i) => this.drawPortal(p, PORTALS[i % PORTALS.length], world.gravity));
    this.drawGrains(world);
    this.drawAwning();
    if (world.level.wrap) this.drawWrapMarks(world.gravity);
    for (const e of world.level.emitters) this.drawPourer(e.x, e.y, world.gravity);
    world.level.cups.forEach((c, i) => this.drawCup(c, world.cups[i], world.tick, time));

    if (world.level.erase && world.cursor) this.drawEraser(world.cursor);

    // Em telas largas, o que passa das laterais do mundo não faz parte do jogo.
    if (this.offsetX > 1) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = this.env.outside;
      ctx.fillRect(0, 0, this.offsetX, h);
      ctx.fillRect(w / dpr - this.offsetX, 0, this.offsetX, h);
    }
  }

  /** Luz da janela na parede da cozinha. */
  private drawWindowLight() {
    const { ctx } = this;
    ctx.fillStyle = this.env.light;
    const lean = 70;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const y0 = 40 + row * 168, y1 = y0 + 156;
        const x = (y: number) => 70 + col * 122 + (y / WORLD_H) * lean;
        ctx.beginPath();
        ctx.moveTo(x(y0), y0 + col * 14);
        ctx.lineTo(x(y0) + 110, y0 + col * 14 + 13);
        ctx.lineTo(x(y1) + 110, y1 + col * 14 + 13);
        ctx.lineTo(x(y1), y1 + col * 14);
        ctx.fill();
      }
    }
  }

  /** Toldo listrado: marca onde o mundo termina e cobre a sobra das telas altas. */
  private drawAwning() {
    const { ctx } = this;
    const top = -this.offsetY / this.scale - 1;
    const w = 30;
    for (let x = 0, i = 0; x < WORLD_W; x += w, i++) {
      ctx.fillStyle = i % 2 ? this.env.awning : this.env.outside;
      ctx.beginPath();
      ctx.moveTo(x, top); ctx.lineTo(x + w, top); ctx.lineTo(x + w, 0);
      ctx.ellipse(x + w / 2, 0, w / 2, AWNING, 0, 0, Math.PI);
      ctx.fill();
    }
  }

  /** Prateleiras e paredes de madeira, com luz vindo de cima e da esquerda. */
  private drawSolids(world: World) {
    const { ctx } = this;
    for (const { x, y, w, h } of world.level.solids) {
      ctx.fillStyle = this.env.wood; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = this.env.woodShade;
      if (w > h) ctx.fillRect(x, y + h - 4, w, 4); else ctx.fillRect(x + w - 4, y, 4, h);
      ctx.fillStyle = this.env.woodLight;
      if (w > h) ctx.fillRect(x, y, w, 2); else ctx.fillRect(x, y, 2, h);
    }
  }

  /** Natal: janela com neve no peitoril e um fio de luzes. */
  private drawSnowyWindow() {
    const { ctx } = this;
    ctx.fillStyle = this.env.light;
    ctx.beginPath(); ctx.roundRect(56, 150, 248, 356, 10); ctx.fill();
    for (const x of [68, 186]) {
      for (const y of [162, 334]) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, 106, 160); ctx.clip();
        ctx.fillStyle = "#39203f"; ctx.fillRect(x, y, 106, 160);
        ctx.fillStyle = "#6a4763";
        ctx.beginPath(); ctx.ellipse(x + (x < 100 ? 30 : 76), y + 164, 74, 26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        this.drawSnowflake(x + (y < 200 ? 34 : 70), y + 62, 17);
        this.drawSnowflake(x + (y < 200 ? 78 : 28), y + 100, 10);
      }
    }
    ctx.strokeStyle = this.env.outside;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 62);
    for (let x = 0; x < WORLD_W; x += 120) ctx.quadraticCurveTo(x + 60, 96, x + 120, 62);
    ctx.stroke();
    const bulbs = ["#c9566b", "#c99a4a", "#5f9e78", "#5f86b8"];
    for (let i = 0; i < 12; i++) {
      const t = ((i % 4) + 0.5) / 4;
      ctx.fillStyle = bulbs[i % 4];
      ctx.beginPath(); ctx.ellipse(Math.floor(i / 4) * 120 + t * 120, 68 + 68 * t * (1 - t), 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  private drawSnowflake(x: number, y: number, r: number) {
    const { ctx } = this;
    ctx.strokeStyle = "#6a4763";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3, dx = Math.cos(a), dy = Math.sin(a);
      ctx.moveTo(x, y); ctx.lineTo(x + dx * r, y + dy * r);
      for (const s of [-1, 1]) {
        ctx.moveTo(x + dx * r * 0.55, y + dy * r * 0.55);
        ctx.lineTo(x + Math.cos(a + s * 0.45) * r * 0.9, y + Math.sin(a + s * 0.45) * r * 0.9);
      }
    }
    ctx.stroke();
  }

  private drawStrokes(strokes: Stroke[], color: string) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = LINE_WIDTH;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (const s of strokes) {
      for (const run of s.runs) {
        ctx.moveTo(run[0].x, run[0].y);
        ctx.lineTo(run[0].x, run[0].y);
        for (let i = 1; i < run.length; i++) ctx.lineTo(run[i].x, run[i].y);
      }
    }
    ctx.stroke();
  }

  private drawGrains(world: World) {
    const { grains } = world;
    for (let c = 0; c < grains.length; c++) {
      this.pixels[c] = grains[c] ? SHADES[(grains[c] - 1) * VARIANTS + this.shade[c]] : 0;
    }
    this.grainCtx.putImageData(this.image, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.grainCanvas, 0, 0, COLS * CELL, ROWS * CELL);
  }

  /** Açucareiro de balcão virado para baixo; (x, y) é a ponta do bico. */
  private drawPourer(x: number, y: number, gravity: number) {
    const { ctx } = this;
    ctx.save();
    // Com a gravidade invertida, o açucareiro fica em pé.
    ctx.translate(0, y); ctx.scale(1, gravity); ctx.translate(0, -y);
    const shape = (pts: number[][], fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      pts.forEach(([a, b]) => ctx.lineTo(x + a, y + b));
      ctx.fill();
    };
    // vidro
    ctx.fillStyle = C.glass;
    ctx.beginPath(); ctx.roundRect(x - 20, y - 60, 40, 40, [9, 9, 0, 0]); ctx.fill();
    // açúcar dentro
    ctx.fillStyle = C.cream;
    ctx.beginPath(); ctx.roundRect(x - 16, y - 46, 32, 26, 2); ctx.fill();
    ctx.fillStyle = C.glassLight;
    ctx.beginPath(); ctx.roundRect(x - 15, y - 55, 4, 32, 2); ctx.fill();
    // tampa e bico de metal
    shape([[-22, -22], [22, -22], [17, -13], [-17, -13]], C.chrome);
    shape([[4, -22], [22, -22], [17, -13], [4, -13]], C.chromeShade);
    shape([[-8, -13], [8, -13], [5, 0], [-5, 0]], C.chrome);
    shape([[1, -13], [8, -13], [5, 0], [1, 0]], C.chromeShade);
    ctx.restore();
  }

  /** Faixa de calda translúcida: o açúcar passa e sai tingido. */
  private drawFilter({ x, y, w, h, color }: Filter) {
    const { ctx } = this;
    const p = PAINT[color];
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = p.fill;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.cup;
    ctx.fillRect(x, y, w, 2);
    ctx.fillRect(x, y + h - 2, w, 2);
    for (let sx = x + 10; sx <= x + w - 8; sx += 20) this.drawSymbol(color, sx, y + h / 2, 3.2, p.cup);
  }

  /** Entrada cheia, saída vazada; as setas apontam para onde o açúcar vai. */
  private drawPortal({ from, to, w }: Portal, color: string, gravity: number) {
    const { ctx } = this;
    for (const [p, entry] of [[from, true], [to, false]] as const) {
      ctx.fillStyle = entry ? color : this.env.outside;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(p.x + 1, p.y + 1, w - 2, BAND_H - 2, BAND_H / 2 - 1); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = entry ? C.ink : color;
      for (let x = p.x + 13; x <= p.x + w - 10; x += 16) this.drawChevron(x, p.y + BAND_H / 2, gravity);
    }
  }

  private drawChevron(x: number, y: number, gravity: number) {
    const { ctx } = this;
    ctx.lineWidth = 2.4;
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 2 * gravity); ctx.lineTo(x, y + 2 * gravity); ctx.lineTo(x + 4, y - 2 * gravity);
    ctx.stroke();
  }

  /** Bordas de cima e de baixo ligadas. */
  private drawWrapMarks(gravity: number) {
    this.ctx.strokeStyle = PORTALS[0];
    for (let x = 20; x < WORLD_W; x += 40) {
      this.drawChevron(x, WORLD_H - 6, gravity);
      this.drawChevron(x, 6 + AWNING, gravity);
    }
  }

  private drawEraser({ x, y }: Point) {
    const { ctx } = this;
    ctx.strokeStyle = C.cream;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, ERASE_RADIUS + 3, 0, Math.PI * 2); ctx.stroke();
  }

  private drawSymbol(color: SugarColor, x: number, y: number, r: number, fill: string) {
    if (color === "branco") return;
    const { ctx } = this;
    ctx.fillStyle = fill;
    ctx.beginPath();
    if (color === "morango") ctx.arc(x, y, r, 0, Math.PI * 2);
    else if (color === "limao") { ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 1.15, y + r * 0.9); ctx.lineTo(x - r * 1.15, y + r * 0.9); }
    else ctx.rect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8);
    ctx.fill();
  }

  private drawCup(cup: Cup, state: CupState, tick: number, time: number) {
    const { ctx } = this;
    const { x, y, w, h, color = "branco", flip, strict } = cup;
    const { remaining, target, wrongAt } = state;
    const full = 1 - remaining / target;
    const paint = PAINT[color];
    const wrong = remaining > 0 && wrongAt >= 0 && tick - wrongAt < WRONG_STEPS;
    if (remaining === 0 && !flip) this.drawSteam(x + w / 2, y - 8, time);
    ctx.save();
    if (flip) { ctx.translate(0, 2 * y + h); ctx.scale(1, -1); }
    // alça
    ctx.strokeStyle = paint.shade;
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(x + w, y + h * 0.46, 13, 14, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    // corpo
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, [2, 2, 14, 14]); ctx.clip();
    ctx.fillStyle = paint.cup; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = paint.fill; ctx.fillRect(x, y + h * (1 - full), w, h * full);
    ctx.fillStyle = "rgba(120, 70, 10, .16)"; ctx.fillRect(x + w - 11, y, 11, h);
    if (strict) {
      // Borda listrada: caneca exclusiva.
      ctx.fillStyle = "#fff"; ctx.fillRect(x, y, w, 8);
      ctx.fillStyle = C.danger;
      for (let i = 0; i < w; i += 12) {
        ctx.beginPath();
        ctx.moveTo(x + i, y + 8); ctx.lineTo(x + i + 6, y); ctx.lineTo(x + i + 12, y); ctx.lineTo(x + i + 6, y + 8);
        ctx.fill();
      }
    }
    ctx.restore();
    // pires
    ctx.fillStyle = paint.shade;
    ctx.beginPath(); ctx.roundRect(x - SAUCER_OUT, y + h, w + 2 * SAUCER_OUT, SAUCER_H, [1, 1, 5, 5]); ctx.fill();
    ctx.restore();

    ctx.fillStyle = C.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (remaining > 0) {
      // Com símbolo em cima, o número desce um pouco.
      const down = color === "branco" ? (strict ? 6 : 2) : strict ? 12 : 9;
      this.drawSymbol(color, x + w / 2 - 2, y + (strict ? 16 : 11), 5, C.ink);
      ctx.fillStyle = C.ink;
      ctx.font = `27px ${FONT}`;
      ctx.fillText(String(remaining), x + w / 2 - 2, y + h / 2 + down);
      if (wrong) this.drawWrong(x + w / 2, flip ? y + h + 16 : y - 16);
    } else {
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 6;
      ctx.lineCap = ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(x + w / 2 - 14, y + h / 2 + 1);
      ctx.lineTo(x + w / 2 - 4, y + h / 2 + 11);
      ctx.lineTo(x + w / 2 + 12, y + h / 2 - 9);
      ctx.stroke();
    }
  }

  /** Aviso de açúcar da cor errada. */
  private drawWrong(x: number, y: number) {
    const { ctx } = this;
    ctx.fillStyle = C.danger;
    ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 4); ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x + 4, y - 4); ctx.lineTo(x - 4, y + 4);
    ctx.stroke();
  }

  private drawSteam(x: number, y: number, time: number) {
    const { ctx } = this;
    ctx.strokeStyle = "rgba(255, 246, 230, .55)";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (const dx of [-13, 0, 13]) {
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) ctx.lineTo(x + dx + Math.sin(i * 0.6 + time * 2.5 + dx) * 3, y - i * 2.8);
      ctx.stroke();
    }
  }
}
