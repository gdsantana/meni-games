"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import "@fontsource/lilita-one/latin-400.css";
import { mountGame } from "../game";
import "./doce-traco.css";

/** Só a marcação. O jogo roda fora do React, em game.ts, para não redesenhar componentes a cada quadro. */
export function DoceTracoGame() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => mountGame(root.current!), []);

  return <main ref={root} className="dt-shell">
    <canvas id="dt-game" aria-label="Área do jogo: desenhe linhas para levar o açúcar até a caneca" />
    <header>
      <button id="dt-menu" type="button" aria-label="Escolher level">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h4v4H5zM15 5h4v4h-4zM5 15h4v4H5zM15 15h4v4h-4z" /></svg>
      </button>
      <h1><span id="dt-level">Level 1</span><span id="dt-stars" /></h1>
      <button id="dt-speed" type="button" aria-label="Velocidade dobrada" aria-pressed={false}>2x</button>
      <button id="dt-undo" type="button" aria-label="Desfazer última linha" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4.5 10H14a5 5 0 0 1 0 10h-3" /></svg>
      </button>
      <button id="dt-restart" type="button" aria-label="Reiniciar o level">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.400M19.5 3.5v4.300h-4.300" /></svg>
      </button>
    </header>
    <button id="dt-gravity" type="button" aria-label="Inverter a gravidade" hidden>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20V5M3 9l4-4 4 4M17 4v15M13 15l4 4 4-4" /></svg>
    </button>
    <p id="dt-hint" />
    <output id="dt-fps" hidden />
    <section id="dt-win" role="dialog" aria-labelledby="dt-win-title" hidden>
      <h2 id="dt-win-title">Adoçou!</h2>
      <div id="dt-win-stars" />
      <p id="dt-win-text" />
      <button id="dt-next" type="button" />
      <button id="dt-again" type="button">Jogar de novo</button>
    </section>
    <section id="dt-lose" role="dialog" aria-labelledby="dt-lose-title" hidden>
      <h2 id="dt-lose-title">Misturou!</h2>
      <p>A caneca listrada não aceita nem um grão de outra cor.</p>
      <button id="dt-retry" type="button">Tentar de novo</button>
    </section>
    <section id="dt-levels" role="dialog" aria-labelledby="dt-levels-title" hidden>
      <div>
        <header>
          <Link href="/" aria-label="Voltar ao início">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
          </Link>
          <h2 id="dt-levels-title">Doce Traço</h2>
          <span id="dt-total" />
          <button id="dt-close" type="button" aria-label="Voltar ao jogo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <p id="dt-sound">
          <button id="dt-music" type="button">Música</button>
          <button id="dt-effects" type="button">Efeitos</button>
        </p>
        <div id="dt-list" />
      </div>
    </section>
    <section id="dt-rotate"><p>Gire o celular para jogar em pé</p></section>
  </main>;
}
