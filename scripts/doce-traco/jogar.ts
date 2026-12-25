// Joga todas as fases por toque, num navegador real, com o site no ar.
// Uso: pnpm build && pnpm start, e em outro terminal:
//   pnpm e2e:doce-traco             (jogo; imagens em .next/doce-traco)
//   pnpm e2e:doce-traco desempenho  (quadros por segundo)
// Exige o Playwright instalado globalmente. BASE_URL troca o endereço.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import { solutions, type Path } from "../../src/games/doce-traco/testing/solutions";

type Point = Path[number];
// O Playwright não é dependência do projeto, então não há tipos dele aqui.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Page = any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let browser: any;

const root = execSync("npm root -g").toString().trim();
const { chromium } = createRequire(__filename)(`${root}/playwright`);
const url = `${process.env.BASE_URL ?? "http://localhost:3000"}/games/doce-traco`;
const OUT = ".next/doce-traco";
mkdirSync(OUT, { recursive: true });

async function open(width: number, height: number, hash = "") {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e: Error) => errors.push(e.message));
  await page.goto(url + hash);
  const cdp = await ctx.newCDPSession(page);
  const scale = Math.min(width / 360, height / 640);
  const px = ([x, y]: Point) => ({ x: (width - 360 * scale) / 2 + x * scale, y: height - 640 * scale + y * scale });
  const touch = (type: string, p?: Point) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [px(p)] : [] });
  const swipe = async (points: Path, steps = 6) => {
    await touch("touchStart", points[0]);
    for (let i = 1; i < points.length; i++) for (let k = 1; k <= steps; k++) {
      const [a, b] = [points[i - 1], points[i]];
      await touch("touchMove", [a[0] + ((b[0] - a[0]) * k) / steps, a[1] + ((b[1] - a[1]) * k) / steps]);
      await page.waitForTimeout(16);
    }
    await touch("touchEnd");
  };
  const name = `${width}x${height}`;
  return { name, ctx, page, cdp, errors, swipe, shot: (n: string) => page.screenshot({ path: `${OUT}/${name}-${n}.png` }) };
}

const ids = Object.keys(solutions).map(Number);
const LAST = ids.at(-1)!;
const label = (id: number) => (id > 100 ? `Natal ${id - 100}` : `Level ${id}`);
const level = (page: Page) => page.locator("#dt-level").textContent();

async function controls(width: number, height: number) {
  const { name, ctx, page, errors, swipe, shot } = await open(width, height);
  const undo = page.locator("#dt-undo");
  await page.waitForTimeout(1200);
  await shot("inicio");
  assert((await page.locator("h1").boundingBox()).height < 50, "título e estrelas numa linha só");
  assert(await undo.isDisabled(), "desfazer começa desligado");
  await swipe([[20, 300], [180, 320]]);
  assert(await undo.isEnabled(), "desfazer liga depois da linha");
  await undo.tap();
  assert(await undo.isDisabled(), "desfazer remove a linha");
  await swipe([[200, 200], [200, 600]]); // arrasto para baixo: não pode rolar nem recarregar
  assert.equal(await page.evaluate(() => scrollY + visualViewport!.offsetTop), 0, "página não rola");
  assert(await undo.isEnabled(), "página não recarregou");
  assert.equal(await page.locator("#dt-stars .on").count(), 2, "linha desfeita também conta");
  await page.locator("#dt-restart").tap();
  assert.equal(await page.locator("#dt-stars .on").count(), 3, "reiniciar devolve as estrelas");
  assert(await undo.isDisabled(), "reiniciar limpa as linhas");
  await page.locator("#dt-menu").tap();
  await page.waitForTimeout(100);
  await shot("menu");
  for (const b of await page.locator("#dt-list button, #dt-close").all()) {
    const r = await b.boundingBox();
    assert(r.width >= 44 && r.height >= 44 && r.x >= 0 && r.x + r.width <= width, "alvo de toque inteiro e grande");
  }
  await page.locator("#dt-levels").evaluate((el: Element) => el.scrollTo(0, el.scrollHeight));
  const close = await page.locator("#dt-close").boundingBox();
  assert(close.y >= 0 && close.y < 60, "fechar continua visível com o menu rolado");
  await page.locator("#dt-music").tap();
  assert.equal(await page.locator("#dt-music").getAttribute("aria-pressed"), "false", "música desliga");
  assert.match(await page.evaluate(() => localStorage.getItem("meni-games:doce-traco")), /"music":false/);
  await page.locator("#dt-close").tap();
  await page.locator("#dt-speed").tap();
  assert.equal(await page.locator("#dt-speed").getAttribute("aria-pressed"), "true", "2x liga");
  assert(await page.locator("#dt-levels").isHidden(), "fechar volta ao jogo");
  assert.deepEqual(errors, []);
  await ctx.close();
  return `controles ${name}`;
}

/** Entra pelo menu, vence as fases em sequência pelo botão "próximo" e confere o progresso salvo. */
async function play(width: number, height: number, first: number, last: number) {
  const { name, ctx, page, errors, swipe, shot } = await open(width, height);
  await page.locator("#dt-menu").tap();
  await page.locator(`[data-id="${first}"]`).tap();
  const chosen = ids.slice(ids.indexOf(first), ids.indexOf(last) + 1);
  for (const id of chosen) {
    assert.equal(await level(page), label(id));
    let full = 0;
    for (const step of solutions[id]) {
      if (Array.isArray(step)) await swipe(step);
      else if (step === "girar") await page.locator("#dt-gravity").tap();
      else if (typeof step === "object") await page.waitForTimeout(step.s * 1000);
      else {
        await page.waitForFunction((n: number) => Number(document.getElementById("dt-game")!.dataset.full) > n, full++, { timeout: 25000 });
        if (typeof step === "number") for (let i = 0; i < step; i++) await page.locator("#dt-undo").tap();
      }
    }
    await page.waitForTimeout(2300);
    await shot(`level${id}`);
    await page.locator("#dt-win").waitFor({ state: "visible", timeout: 30000 });
    await page.waitForTimeout(400);
    await shot(`level${id}-vitoria`);
    if (id === last) break;
    await page.locator("#dt-next").tap();
  }
  await page.locator("#dt-next").tap();
  if (last === LAST) assert(await page.locator("#dt-levels").isVisible(), "depois da última fase vem o menu");
  await page.reload();
  assert.equal(await level(page), first === 1 ? label(last + 1) : label(1), "volta na primeira fase não vencida");
  await page.locator("#dt-menu").tap();
  await page.locator("#dt-levels").waitFor({ state: "visible" });
  const saved = await page.evaluate(() => localStorage.getItem("meni-games:doce-traco"));
  assert.equal(await page.locator('#dt-list [aria-label*="concluído com 3"]').count(), chosen.length, `progresso salvo: ${saved}`);
  await shot("menu-progresso");
  assert.deepEqual(errors, []);
  await ctx.close();
  return `fases ${first} a ${last} em ${name}`;
}

/** Açúcar branco na caneca exclusiva rosa. */
async function lose() {
  const { ctx, page, errors, swipe, shot } = await open(360, 640);
  await page.locator("#dt-menu").tap();
  await page.locator('[data-id="24"]').tap();
  await swipe([[200, 360], [90, 440]]);
  await page.locator("#dt-lose").waitFor({ state: "visible", timeout: 10000 });
  await shot("derrota");
  await page.locator("#dt-retry").tap();
  assert(await page.locator("#dt-lose").isHidden() && await page.locator("#dt-undo").isDisabled(), "tentar de novo recomeça");
  assert.deepEqual(errors, []);
  await ctx.close();
  return "derrota";
}

/** Celular intermediário simulado (CPU 6x mais lenta) com açúcar represado. */
async function measure() {
  const { ctx, page, cdp, swipe } = await open(390, 844, "#fps");
  await swipe([[20, 250], [60, 560], [200, 560], [235, 250]]);
  await page.waitForTimeout(12000);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await page.waitForTimeout(3000);
  const fps = await page.locator("#dt-fps").textContent();
  await ctx.close();
  return `${fps} com CPU 6x mais lenta`;
}

async function main() {
  browser = await chromium.launch();
  const jobs = process.argv[2] === "desempenho"
    ? [measure()]
    : [
        lose(), controls(360, 560), controls(390, 844),
        play(360, 640, 1, 3), play(412, 915, 4, 5), play(360, 560, 6, 8), play(390, 844, 9, 11),
        play(360, 640, 12, 13), play(390, 844, 14, 15), play(412, 915, 16, 18),
        play(360, 560, 19, 21), play(390, 844, 22, 24), play(360, 640, 25, 27), play(412, 915, 28, 102),
        play(390, 844, 103, 105), play(360, 640, 106, LAST),
      ];
  try { for (const r of await Promise.all(jobs)) console.log(`ok: ${r}`); }
  finally { await browser.close(); }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
