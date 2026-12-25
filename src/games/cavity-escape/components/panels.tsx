import type { ReactNode } from 'react';
import { Check, Coins, Feather, Footprints, Home, Magnet, Play, RotateCcw, Sparkles, Star, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  BOARD_PRICE, CHARACTERS, MAX_BOARDS, POWER_INFO, POWER_KINDS, UPGRADE_PRICES, buyBoard, buyUpgrade, chooseCharacter, missionsFor, multiplierOf,
  type CharacterId, type Progress, type RunResult,
} from '../engine/progress';
import type { RunSummary } from '../game';

const number = (value: number) => Math.floor(value).toLocaleString('pt-BR');
const POWER_ICONS = { magnet: Magnet, shoes: Footprints, double: Star, wings: Feather };
const SWATCHES: Record<CharacterId, [string, string, string]> = {
  bia: ['#2f1c18', '#8d5534', '#ffc93c'], leo: ['#ff5a4e', '#f6c39c', '#38c6a5'], nina: ['#e2592b', '#fbd3b6', '#9b7bf0'], dino: ['#6ccb5f', '#dc9f74', '#ff9d3c'],
};
const RESCUE_LINES = [
  'Uma varinhada, e o Monstro da Cárie saiu correndo.',
  'Seus dentinhos estão limpos e a salvo.',
  'Ela contou um segredo: o monstro morre de medo de escova.',
  'Quem escova três vezes por dia corre mais tranquilo.',
  'O fio dental também é um superpoder.',
  'Visitar a dentista deixa o monstro bem fraquinho.',
];

type PanelProps = { open: boolean; onClose: () => void; progress: Progress };
type ShopProps = PanelProps & { onChange: (progress: Progress) => void };

function Panel({ open, onClose, title, description, children }: { open: boolean; onClose: () => void; title: string; description: string; children: ReactNode }) {
  return <Dialog open={open} onOpenChange={next => { if (!next) onClose(); }}>
    <DialogContent className="ce-panel">
      <div><DialogTitle className="ce-panel-title">{title}</DialogTitle><DialogDescription>{description}</DialogDescription></div>
      {children}
    </DialogContent>
  </Dialog>;
}

function Price({ value }: { value: number }) {
  return <><Coins size={15} aria-hidden="true" /><span className="sr-only">Comprar por </span>{number(value)}<span className="sr-only"> moedas</span></>;
}

export function CharactersPanel({ open, onClose, progress, onChange }: ShopProps) {
  return <Panel open={open} onClose={onClose} title="Quem vai fugir?" description={`Você tem ${number(progress.coins)} moedas.`}>
    <ul className="ce-list">{CHARACTERS.map(character => {
      const owned = progress.owned.includes(character.id), selected = progress.character === character.id;
      const [hair, skin, top] = SWATCHES[character.id];
      return <li key={character.id} className={selected ? 'ce-selected' : ''}>
        <svg viewBox="0 0 40 40" className="ce-avatar" aria-hidden="true"><rect width="40" height="40" rx="12" fill="#eaf8ff" /><rect x="10" y="29" width="20" height="14" rx="7" fill={top} /><circle cx="20" cy="19" r="11" fill={skin} /><path d="M8.5 19a11.5 11.5 0 0 1 23 0q-11.5-7-23 0Z" fill={hair} /><circle cx="16" cy="20" r="1.7" fill="#2b1b2e" /><circle cx="24" cy="20" r="1.7" fill="#2b1b2e" /><path d="M17 24q3 3 6 0" stroke="#8c2340" strokeWidth="1.6" fill="none" strokeLinecap="round" /></svg>
        <div><strong>{character.name}</strong><span>{character.description}</span></div>
        <button className="ce-buy" disabled={selected || (!owned && progress.coins < character.price)} onClick={() => onChange(chooseCharacter(progress, character.id))} aria-label={selected ? `${character.name} já está em uso` : owned ? `Usar ${character.name}` : undefined}>
          {selected ? <Check size={18} /> : owned ? 'Usar' : <Price value={character.price} />}
        </button>
      </li>;
    })}</ul>
  </Panel>;
}

export function ShopPanel({ open, onClose, progress, onChange }: ShopProps) {
  return <Panel open={open} onClose={onClose} title="Loja da Fada" description={`Você tem ${number(progress.coins)} moedas. A Dra. Estrela entrega na corrida.`}>
    <ul className="ce-list">
      <li>
        <span className="ce-icon" style={{ color: '#ff9a2e' }}><Zap size={22} /></span>
        <div><strong>Prancha-escova <small>{progress.boards} guardadas</small></strong><span>Aguenta uma batida. Toque duas vezes para usar.</span></div>
        <button className="ce-buy" disabled={progress.coins < BOARD_PRICE || progress.boards >= MAX_BOARDS} onClick={() => onChange(buyBoard(progress))}><Price value={BOARD_PRICE} /></button>
      </li>
      {POWER_KINDS.map(kind => {
        const Icon = POWER_ICONS[kind], { name, description } = POWER_INFO[kind], level = progress.upgrades[kind], price = UPGRADE_PRICES[level];
        return <li key={kind}>
          <span className="ce-icon"><Icon size={22} /></span>
          <div><strong>{name}</strong><span>{description}</span><i className="ce-level" role="img" aria-label={`Nível ${level} de ${UPGRADE_PRICES.length}`}>{UPGRADE_PRICES.map((_, i) => <b key={i} className={i < level ? 'on' : ''} />)}</i></div>
          <button className="ce-buy" disabled={price === undefined || progress.coins < price} onClick={() => onChange(buyUpgrade(progress, kind))}>{price === undefined ? 'Máx.' : <Price value={price} />}</button>
        </li>;
      })}
    </ul>
  </Panel>;
}

function Missions({ progress }: { progress: Progress }) {
  return <ul className="ce-missions">{missionsFor(progress.missionLevel).map((mission, i) => {
    const value = Math.min(mission.target, progress.missionProgress[i]), done = value >= mission.target;
    return <li key={mission.text} className={done ? 'ce-done' : ''}>
      <span>{done && <Check size={15} aria-label="Concluída:" />}{mission.text}</span><small>{number(value)}/{number(mission.target)}</small>
      <i><b style={{ width: `${(value / mission.target) * 100}%` }} /></i>
    </li>;
  })}</ul>;
}

export function MissionsPanel({ open, onClose, progress }: PanelProps) {
  const multiplier = multiplierOf(progress);
  return <Panel open={open} onClose={onClose} title="Missões" description={`Complete as três para subir o multiplicador de ×${multiplier} para ×${multiplier + 1}.`}><Missions progress={progress} /></Panel>;
}

const stay = (event: Event) => event.preventDefault();

export function PausePanel({ open, sound, onSound, onResume, onQuit }: { open: boolean; sound: boolean; onSound: () => void; onResume: () => void; onQuit: () => void }) {
  return <Dialog open={open} onOpenChange={next => { if (!next) onResume(); }}>
    <DialogContent className="ce-panel ce-center" showCloseButton={false} onPointerDownOutside={stay}>
      <div><DialogTitle className="ce-panel-title">Pausa para respirar</DialogTitle><DialogDescription>A Dra. Estrela está segurando o monstro para você.</DialogDescription></div>
      <button className="ce-button ce-primary" onClick={onResume}><Play size={20} fill="currentColor" aria-hidden="true" /> Continuar</button>
      <button className="ce-button" onClick={onSound}>{sound ? <Volume2 size={19} aria-hidden="true" /> : <VolumeX size={19} aria-hidden="true" />} {sound ? 'Desligar som' : 'Ligar som'}</button>
      <button className="ce-button" onClick={onQuit}><Home size={19} aria-hidden="true" /> Encerrar corrida</button>
    </DialogContent>
  </Dialog>;
}

export function OverPanel({ open, summary, result, onPlay, onMenu }: { open: boolean; summary: RunSummary; result: RunResult; onPlay: () => void; onMenu: () => void }) {
  const { progress, newBest, levelUp } = result;
  return <Dialog open={open}>
    <DialogContent className="ce-panel ce-center" showCloseButton={false} onPointerDownOutside={stay} onEscapeKeyDown={stay}>
      <div>
        <DialogTitle className="ce-panel-title">A Dra. Estrela salvou você!</DialogTitle>
        <DialogDescription>{RESCUE_LINES[progress.runs % RESCUE_LINES.length]}</DialogDescription>
      </div>
      <div className="ce-result">
        {newBest && <span className="ce-best"><Trophy size={15} aria-hidden="true" /> Novo recorde!</span>}
        <strong>{number(summary.score)}</strong><span>pontos</span>
        <dl><div><dt>Distância</dt><dd>{number(summary.stats.distance)} m</dd></div><div><dt>Moedas</dt><dd>+{number(summary.stats.coins)}</dd></div></dl>
      </div>
      {levelUp ? <p className="ce-levelup"><Sparkles size={18} aria-hidden="true" /> Missões completas! Agora seus pontos valem ×{multiplierOf(progress)}</p> : <Missions progress={progress} />}
      <button className="ce-button ce-primary" onClick={onPlay}><RotateCcw size={20} aria-hidden="true" /> Correr de novo</button>
      <button className="ce-button" onClick={onMenu}>Loja e personagens</button>
    </DialogContent>
  </Dialog>;
}
