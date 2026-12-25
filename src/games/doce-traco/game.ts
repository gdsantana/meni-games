import { Sound } from "./audio/sound";
import { bindPointer } from "./input/pointer";
import { levels, numberOf, packOf, packs } from "./levels";
import type { Level, Point } from "./levels/types";
import { Renderer } from "./render/renderer";
import { STEPS_PER_SECOND, WORLD_W } from "./engine/constants";
import { World } from "./engine/world";
import { MAX_STARS, starsFor } from "./engine/stars";
import { GameStorage, type Channel } from "./storage/game-storage";

/**
 * Liga o jogo à marcação de DoceTracoGame.tsx, que o React desenha uma vez e não atualiza mais.
 * Devolve a função que encerra tudo ao sair da página.
 */
export function mountGame(root: HTMLElement): () => void {
  const session = new AbortController();
  const { signal } = session;

  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#dt-${id}`)!;
  const canvas = $<HTMLCanvasElement>("game");
  const undo = $<HTMLButtonElement>("undo");
  const hint = $("hint");
  const win = $("win");
  const lose = $("lose");
  const gravity = $("gravity");
  const menu = $("levels");
  const fps = $("fps");

  const renderer = new Renderer(canvas);
  const storage = new GameStorage();
  const sound = new Sound(storage.sound, signal);
  const star = (on: boolean) =>
    `<svg viewBox="0 0 24 24" aria-hidden="true"${on ? ' class="on"' : ""}><path d="M12 1.8l3.1 6.7 7.3.9-5.4 5 1.4 7.2L12 18l-6.4 3.6 1.4-7.2-5.4-5 7.3-.9z"/></svg>`;
  const starRow = (n: number) =>
    `<span class="stars" role="img" aria-label="${n} de ${MAX_STARS} estrelas">${Array.from({ length: MAX_STARS }, (_, i) =>
      star(i < n)).join("")}</span>`;
  const nextOf = (l: Level): Level | undefined => levels[levels.indexOf(l) + 1];

  let level = levels.find((l) => !storage.stars(l.id)) ?? levels[0];
  let world: World;
  /** Instante da vitória, em ms; o aviso espera um pouco para se ver a caneca encher. */
  let wonAt: number | null = null;
  let lostAt: number | null = null;
  /** Estrelas mostradas no topo, para só redesenhar quando mudam. */
  let shown = -1;
  let fast = false;
  /** Para saber, a cada quadro, o que caiu nas canecas desde o anterior. */
  let filled = 0;
  let toGo = 0;
  const remaining = () => world.cups.reduce((sum, c) => sum + c.remaining, 0);

  const refresh = () => {
    undo.disabled = !world.canUndo;
    hint.classList.toggle("gone", world.canUndo || world.cursor !== null || world.gravity < 0);
    gravity.classList.toggle("up", world.gravity < 0);
    // Quantas estrelas ainda dá para ganhar nesta tentativa.
    const n = starsFor(world.drawn, level.par);
    if (n !== shown) $("stars").innerHTML = starRow((shown = n));
  };

  /** Leva um elemento da página a um ponto do mundo. */
  function place(el: HTMLElement, at?: Point) {
    if (!at) return;
    const { x, y } = renderer.toScreen(at.x, at.y);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }

  function placeAll() {
    place(hint, level.hint);
    place(gravity, level.gravity);
  }

  function start(chosen = level) {
    level = chosen;
    world = new World(level, Math.floor(Math.random() * 2 ** 32));
    wonAt = lostAt = null;
    win.hidden = lose.hidden = menu.hidden = true;
    const { theme } = packOf(level);
    root.dataset.theme = theme;
    renderer.setTheme(theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(root).backgroundColor);
    sound.setTheme(theme);
    $("level").textContent = `${theme === "natal" ? "Natal" : "Level"} ${numberOf(level)}`;
    filled = 0;
    toGo = remaining();
    hint.textContent = level.hint?.text ?? "";
    gravity.hidden = !level.gravity;
    placeAll();
    refresh();
  }

  function showWin() {
    const next = nextOf(level);
    const stars = starsFor(world.drawn, level.par);
    const lines = (n: number) => level.erase
      ? `${n} ${n === 1 ? "apagada" : "apagadas"}`
      : `${n} ${n === 1 ? "linha" : "linhas"}`;
    $("win-stars").innerHTML = starRow(stars);
    $("win-text").textContent = stars === MAX_STARS
      ? `Você fez ${lines(world.drawn)}. Perfeito!`
      : `Você fez ${lines(world.drawn)}, contando as desfeitas. Com ${level.par}, são 3 estrelas.`;
    if (levels.every((l) => storage.stars(l.id) > 0) && !next) $("win-text").textContent += " Você venceu todos os levels!";
    $("next").textContent = !next ? "Escolher level" : packOf(next) === packOf(level) ? "Próximo level" : `Ir para ${packOf(next).title}`;
    win.hidden = false;
    $("next").focus({ preventScroll: true });
  }

  function showMenu() {
    world.endStroke();
    const total = levels.reduce((sum, l) => sum + storage.stars(l.id), 0);
    const max = levels.length * MAX_STARS;
    $("total").innerHTML = `<span class="stars" role="img" aria-label="${total} de ${max} estrelas">${total}/${max} ${star(true)}</span>`;
    const mug = (l: Level) => {
      const stars = storage.stars(l.id);
      const done = stars > 0;
      return `<li><button type="button" data-id="${l.id}"${l === level ? ' aria-current="true"' : ""}
        aria-label="Level ${numberOf(l)}, ${l.name}${done ? `, concluído com ${stars} de ${MAX_STARS} estrelas` : ""}">
        <svg viewBox="0 0 74 56" aria-hidden="true">
          <path d="M52 14h4a11 11 0 0 1 0 22h-4" fill="none" stroke="#e9d6b8" stroke-width="6"/>
          <path d="M10 4h44v32a12 12 0 0 1-12 12H22a12 12 0 0 1-12-12z" fill="${done ? "#ffce85" : "#fff6e6"}"/>
          <rect x="3" y="50" width="58" height="5" rx="2.5" fill="#e9d6b8"/>
          ${done
            ? '<path d="m22 27 8 8 13-17" fill="none" stroke="#0b3337" stroke-width="6"/>'
            : `<text x="32" y="35">${numberOf(l)}</text>`}
        </svg><b>${l.name}</b>${done ? starRow(stars) : ""}</button></li>`;
    };
    $("list").innerHTML = packs.map((p) => `<h3>${p.title}</h3><ol>${p.levels.map(mug).join("")}</ol>`).join("");
    menu.hidden = false;
    $("list").querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
  }

  function resize() {
    renderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
    root.style.setProperty("--stage-w", `${WORLD_W * renderer.scale}px`);
    placeAll();
  }

  bindPointer(canvas, {
    start(x, y) {
      if (world.won || world.lost) return;
      const p = renderer.toWorld(x, y);
      world.beginStroke(p.x, p.y);
      refresh();
    },
    move(x, y) {
      const p = renderer.toWorld(x, y);
      world.extendStroke(p.x, p.y);
    },
    end() {
      world.endStroke();
      refresh();
    },
  }, signal);
  undo.addEventListener("click", () => { if (!world.won && !world.lost) { world.undo(); sound.undo(); refresh(); } });
  gravity.addEventListener("click", () => { if (!world.won && !world.lost) { world.flip(); sound.flip(world.gravity < 0); refresh(); } });
  $("speed").addEventListener("click", () => {
    fast = !fast;
    $("speed").setAttribute("aria-pressed", String(fast));
  });
  for (const channel of ["music", "effects"] as Channel[]) {
    const button = $(channel);
    const show = () => button.setAttribute("aria-pressed", String(storage.sound[channel]));
    button.addEventListener("click", () => { storage.toggleSound(channel); sound.applyVolume(); show(); });
    show();
  }
  $("retry").addEventListener("click", () => start());
  $("restart").addEventListener("click", () => start());
  $("again").addEventListener("click", () => start());
  $("next").addEventListener("click", () => {
    const next = nextOf(level);
    if (next) start(next);
    else showMenu();
  });
  $("menu").addEventListener("click", showMenu);
  $("close").addEventListener("click", () => { menu.hidden = true; });
  $("list").addEventListener("click", (e) => {
    const id = Number((e.target as Element).closest<HTMLElement>("[data-id]")?.dataset.id);
    const chosen = levels.find((l) => l.id === id);
    if (chosen) start(chosen);
  });
  window.addEventListener("resize", resize, { signal });

  /** Mesma condição de #dt-rotate em doce-traco.css. */
  const sideways = matchMedia("(orientation: landscape) and (max-height: 480px)");
  const STEP = 1000 / STEPS_PER_SECOND;
  let last = performance.now();
  let pending = 0;
  let frames = 0;
  let since = last;

  function frame(now: number) {
    // Aba em segundo plano ou travada: não tenta recuperar o tempo perdido.
    pending += Math.min(now - last, 100) * (fast ? 2 : 1);
    last = now;
    if (!menu.hidden || sideways.matches) pending = 0; // o menu e o celular deitado pausam o jogo
    while (pending >= STEP) { world.step(); pending -= STEP; }

    const left = remaining();
    if (left < toGo) sound.grain(1 - left / world.cups.reduce((sum, c) => sum + c.target, 0));
    toGo = left;
    const full = world.cups.filter((c) => c.remaining === 0).length;
    if (full > filled && !world.won) sound.cup();
    filled = full;

    if (world.won && wonAt === null) {
      wonAt = now;
      world.endStroke();
      refresh();
      const stars = starsFor(world.drawn, level.par);
      storage.complete(level.id, stars);
      sound.win(stars);
    }
    if (world.lost && lostAt === null) { lostAt = now; world.endStroke(); sound.lose(); }
    if (lostAt !== null && lose.hidden && menu.hidden && now - lostAt > 900) {
      lose.hidden = false;
      $("retry").focus({ preventScroll: true });
    }
    if (wonAt !== null && win.hidden && menu.hidden && now - wonAt > 700) showWin();
    renderer.draw(world, now / 1000);
    // Para o teste de tela saber quando uma caneca encheu.
    canvas.dataset.full = String(full);

    // Medidor para testar em celular de verdade: abrir com #fps no fim do endereço.
    frames++;
    if (now - since >= 500) {
      fps.hidden = location.hash !== "#fps";
      fps.textContent = `${Math.round((frames * 1000) / (now - since))} fps, ${world.grainCount} grãos`;
      frames = 0;
      since = now;
    }
    request = requestAnimationFrame(frame);
  }

  resize();
  start();
  let request = requestAnimationFrame(frame);
  signal.addEventListener("abort", () => cancelAnimationFrame(request));

  return () => session.abort();
}
