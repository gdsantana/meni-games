'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Coins, Pause, Play, ShoppingBag, Target, Trophy, Users, Volume2, VolumeX } from 'lucide-react';
import { listenToSwipes } from '@/platform/runtime/swipe';
import { CHARACTERS, createProgress, finishRun, multiplierOf, type Progress, type RunResult } from '../engine/progress';
import type { Action } from '../engine/types';
import { CavityEscapeGame, type Hud, type RunSummary } from '../game';
import type { ModelSource } from '../render/models';
import { progressStorage } from '../storage/progress-storage';
import { GameHud } from './GameHud';
import { CharactersPanel, MissionsPanel, OverPanel, PausePanel, ShopPanel } from './panels';
import './cavity-escape.css';

type Screen = 'loading' | 'menu' | 'playing' | 'paused' | 'countdown' | 'over' | 'error';
type Panel = 'characters' | 'shop' | 'missions' | null;

const EMPTY_HUD: Hud = { score: 0, coins: 0, distance: 0, boards: 0, chased: false, powers: [], hint: null, gift: null, over: false };
/** Falas da dentista no menu; a primeira apresenta a história. */
const GUIDE_LINES = [
  'O Monstro da Cárie acordou! Corra até a clínica que eu levo os poderes da Fada.',
  'Estou com você! Cada presente meu deixa a fuga mais fácil.',
  'Desvie dos doces enfeitiçados e escove os dentes depois da corrida!',
  'Se ele alcançar você, eu apareço. É para isso que serve uma dentista.',
];
const KEYS: Record<string, Action> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', ' ': 'board',
};

export function CavityEscape({ modelSource }: { modelSource?: ModelSource }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<CavityEscapeGame | null>(null);
  const [screen, setScreen] = useState<Screen>('loading');
  const [panel, setPanel] = useState<Panel>(null);
  const [loaded, setLoaded] = useState(0);
  const [failure, setFailure] = useState('');
  const [hud, setHud] = useState(EMPTY_HUD);
  const [count, setCount] = useState(3);
  const [over, setOver] = useState<{ summary: RunSummary; result: RunResult } | null>(null);
  // O jogo só roda no navegador (`ssr: false` no carregador), então o armazenamento já existe aqui.
  const [progress, setProgress] = useState<Progress>(() => progressStorage.load() ?? createProgress());
  const latest = useRef(progress);

  const commit = useCallback((next: Progress) => {
    latest.current = next;
    setProgress(next);
    progressStorage.save(next);
  }, []);

  useEffect(() => {
    if (!canvas.current) return;
    let instance: CavityEscapeGame;
    let active = true;
    const fail = (message: string) => { if (active) { setFailure(message); setScreen('error'); } };
    try {
      instance = new CavityEscapeGame(canvas.current, {
        onHud: setHud,
        onOver: summary => {
          const result = finishRun(latest.current, summary);
          commit(result.progress);
          setOver({ summary, result });
          setScreen('over');
        },
        onContextLost: () => fail('O navegador interrompeu os gráficos 3D. Recarregue para voltar a jogar.'),
      }, modelSource);
    } catch {
      fail('Este navegador não conseguiu abrir os gráficos 3D (WebGL). Tente atualizar o navegador ou usar outro.');
      return;
    }
    game.current = instance;
    instance.audio.setMuted(!latest.current.sound);
    if (process.env.NODE_ENV !== 'production') Object.assign(window, { cavityEscape: instance, cavityBot: () => import('../engine/bot') });
    instance.load(latest.current.character, setLoaded)
      .then(() => { if (active) setScreen('menu'); })
      .catch(() => fail('Não foi possível baixar os cenários. Confira a conexão e tente de novo.'));
    return () => { active = false; game.current = null; instance.dispose(); };
  }, [commit, modelSource]);

  const play = useCallback(() => {
    const current = game.current;
    if (!current) return;
    current.audio.unlock();
    current.audio.tap();
    setPanel(null);
    setHud({ ...EMPTY_HUD, boards: latest.current.boards });
    setScreen('playing');
    current.start(latest.current);
  }, []);

  const pause = useCallback(() => { game.current?.pause(); setScreen('paused'); }, []);
  const resume = useCallback(() => { game.current?.audio.unlock(); setCount(3); setScreen('countdown'); }, []);

  useEffect(() => {
    if (screen !== 'countdown') return;
    const timer = setTimeout(() => {
      if (count > 1) { game.current?.audio.tap(); setCount(count - 1); } else { game.current?.resume(); setScreen('playing'); }
    }, 650);
    return () => clearTimeout(timer);
  }, [screen, count]);

  // Aba oculta: pausa a corrida; nas outras telas, só interrompe a animação.
  useEffect(() => {
    const change = () => {
      if (document.visibilityState === 'hidden') {
        if (screen === 'playing' || screen === 'countdown') pause(); else game.current?.pause();
      } else if (screen === 'menu' || screen === 'over') game.current?.resume();
    };
    document.addEventListener('visibilitychange', change);
    return () => document.removeEventListener('visibilitychange', change);
  }, [screen, pause]);

  useEffect(() => {
    if (screen !== 'playing' || !canvas.current) return;
    const stop = listenToSwipes(canvas.current, {
      onSwipe: direction => game.current?.act(direction),
      onDoubleTap: () => game.current?.act('board'),
    });
    const keydown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === 'Escape' || event.key.toLowerCase() === 'p') { event.preventDefault(); pause(); return; }
      const action = KEYS[event.key] ?? KEYS[event.key.toLowerCase()];
      if (!action) return;
      event.preventDefault();
      if (!event.repeat) game.current?.act(action);
    };
    window.addEventListener('keydown', keydown);
    return () => { stop(); window.removeEventListener('keydown', keydown); };
  }, [screen, pause]);

  function toMenu() {
    if (screen === 'paused' && game.current) commit(finishRun(latest.current, game.current.summary()).progress);
    game.current?.audio.unlock();
    game.current?.menu();
    setScreen('menu');
  }
  function toggleSound() {
    const sound = !progress.sound;
    commit({ ...progress, sound });
    game.current?.audio.setMuted(!sound);
    game.current?.audio.unlock();
  }
  function open(next: Panel) { game.current?.audio.unlock(); game.current?.audio.tap(); setPanel(next); }
  /** Aplica uma compra; as funções da loja devolvem o mesmo objeto quando ela não é possível. */
  function shop(next: Progress) {
    game.current?.audio.unlock();
    if (next === progress) { game.current?.audio.denied(); return; }
    if (next.character !== progress.character) void game.current?.setCharacter(next.character).catch(() => {});
    if (next.coins < progress.coins) game.current?.audio.buy(); else game.current?.audio.tap();
    commit(next);
  }

  const inRun = screen === 'playing' || screen === 'paused' || screen === 'countdown';
  const characterName = CHARACTERS.find(c => c.id === progress.character)!.name;

  return <main className="ce-root">
    <canvas ref={canvas} className="ce-canvas" aria-label="Fuga da Cárie, jogo de corrida em 3D" />

    {screen === 'loading' && <div className="ce-loading" role="status">
      <ToothLogo />
      <p>Chamando a Fada do Dente…</p>
      <div className="ce-bar" role="progressbar" aria-label="Carregamento" aria-valuenow={Math.round(loaded * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${loaded * 100}%` }} /></div>
    </div>}

    {screen === 'error' && <div className="ce-loading" role="alert">
      <ToothLogo /><p>{failure}</p>
      <button className="ce-button ce-primary" onClick={() => window.location.reload()}>Tentar de novo</button>
      <Link href="/" className="ce-text-link">Voltar ao início</Link>
    </div>}

    {screen === 'menu' && <div className="ce-menu">
      <div className="ce-top">
        <Link href="/" className="ce-round" aria-label="Voltar ao Meni Games"><ArrowLeft size={22} /></Link>
        <div className="ce-top-end">
          <span className="ce-chip"><Coins size={17} aria-hidden="true" /><span className="sr-only">Moedas: </span>{progress.coins.toLocaleString('pt-BR')}</span>
          <button className="ce-round" onClick={toggleSound} aria-label={progress.sound ? 'Desligar som' : 'Ligar som'}>{progress.sound ? <Volume2 size={21} /> : <VolumeX size={21} />}</button>
        </div>
      </div>
      <h1 className="ce-title"><small>Fuga da</small>Cárie</h1>
      <div className="ce-bottom">
        <p className="ce-bubble"><strong>Dra. Estrela</strong>{GUIDE_LINES[progress.runs % GUIDE_LINES.length]}</p>
        {progress.best > 0 && <p className="ce-record"><Trophy size={16} aria-hidden="true" /> Recorde {progress.best.toLocaleString('pt-BR')} · {progress.bestDistance.toLocaleString('pt-BR')} m</p>}
        <button className="ce-button ce-primary ce-play" onClick={play}><Play size={24} fill="currentColor" aria-hidden="true" /> Correr!</button>
        <nav className="ce-tabs" aria-label="Opções do jogo">
          <button onClick={() => open('characters')}><Users size={21} aria-hidden="true" />{characterName}</button>
          <button onClick={() => open('shop')}><ShoppingBag size={21} aria-hidden="true" />Loja</button>
          <button onClick={() => open('missions')}><Target size={21} aria-hidden="true" />Missões</button>
        </nav>
      </div>
    </div>}

    {inRun && <GameHud hud={hud} multiplier={multiplierOf(progress)} onBoard={() => game.current?.act('board')} />}
    {screen === 'playing' && !hud.over && <button className="ce-round ce-pause" onClick={pause} aria-label="Pausar"><Pause size={22} fill="currentColor" /></button>}
    {screen === 'countdown' && <div className="ce-countdown" role="status" key={count}>{count}</div>}

    <CharactersPanel open={panel === 'characters'} onClose={() => setPanel(null)} progress={progress} onChange={shop} />
    <ShopPanel open={panel === 'shop'} onClose={() => setPanel(null)} progress={progress} onChange={shop} />
    <MissionsPanel open={panel === 'missions'} onClose={() => setPanel(null)} progress={progress} />
    <PausePanel open={screen === 'paused'} sound={progress.sound} onSound={toggleSound} onResume={resume} onQuit={toMenu} />
    {over && <OverPanel open={screen === 'over'} summary={over.summary} result={over.result} onPlay={play} onMenu={toMenu} />}
  </main>;
}

function ToothLogo() {
  return <svg className="ce-tooth" viewBox="0 0 100 104" aria-hidden="true">
    <path d="M50 14c14-12 42-10 42 18 0 20-9 26-11 46-2 22-18 22-20 2-1-16-21-16-22 0-2 20-18 20-20-2C17 58 8 52 8 32 8 4 36 2 50 14Z" fill="#fff" stroke="#ffb3c9" strokeWidth="5" />
    <circle cx="36" cy="38" r="5" fill="#382d35" /><circle cx="64" cy="38" r="5" fill="#382d35" /><path d="M40 50q10 10 20 0" fill="none" stroke="#c2335c" strokeWidth="5" strokeLinecap="round" />
  </svg>;
}

