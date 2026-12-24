import { ChevronDown, ChevronUp, ChevronsLeftRight, Coins, Feather, Footprints, Magnet, Siren, Star, Zap } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { HintKind, PowerKind } from '../engine/types';
import type { Hud } from '../game';

const POWER_VIEW: Record<PowerKind | 'board', { icon: LucideIcon; name: string; color: string }> = {
  magnet: { icon: Magnet, name: 'Ímã', color: '#ff5a5f' },
  shoes: { icon: Footprints, name: 'Tênis de chiclete', color: '#2fa9dc' },
  double: { icon: Star, name: 'Pontos em dobro', color: '#9a5cf5' },
  wings: { icon: Feather, name: 'Asas da Fada', color: '#ff7ab4' },
  board: { icon: Zap, name: 'Prancha-escova', color: '#ff9a2e' },
};
const HINTS: Record<HintKind, { icon: LucideIcon; text: string }> = {
  side: { icon: ChevronsLeftRight, text: 'Deslize para o lado para desviar' },
  up: { icon: ChevronUp, text: 'Deslize para cima para pular' },
  down: { icon: ChevronDown, text: 'Deslize para baixo para rolar' },
};

export function GameHud({ hud, multiplier, onBoard }: { hud: Hud; multiplier: number; onBoard: () => void }) {
  const hint = hud.hint && HINTS[hud.hint];
  const doubled = hud.powers.some(power => power.kind === 'double');
  const riding = hud.powers.some(power => power.kind === 'board');
  return <div className="de-hud">
    {hud.chased && <div className="de-danger" aria-hidden="true" />}
    <div className="de-score">
      <strong><span className={doubled ? 'de-multiplier de-doubled' : 'de-multiplier'}>×{multiplier * (doubled ? 2 : 1)}</span>{hud.score.toLocaleString('pt-BR')}</strong>
      <span className="de-chip"><Coins size={16} aria-hidden="true" />{hud.coins}</span>
    </div>
    <div className="de-powers">{hud.powers.map(({ kind, ratio }) => {
      const { icon: Icon, name, color } = POWER_VIEW[kind];
      return <div key={kind} className="de-power" role="img" aria-label={name} style={{ background: `conic-gradient(${color} ${ratio * 360}deg, #ffffff80 0)` }}><span style={{ color }}><Icon size={20} strokeWidth={2.6} /></span></div>;
    })}</div>
    {hud.chased && <p className="de-alert"><Siren size={19} aria-hidden="true" /> Ela está perto! Não tropece</p>}
    <div role="status" aria-live="polite">{hint && <div className={`de-hint de-hint-${hud.hint}`}><hint.icon size={54} strokeWidth={3} aria-hidden="true" /><p>{hint.text}</p></div>}</div>
    {hud.boards > 0 && !riding && !hud.over && <button className="de-board" onClick={onBoard} aria-label={`Usar prancha-escova, ${hud.boards} restantes`}><Zap size={26} fill="currentColor" aria-hidden="true" /><b>{hud.boards}</b></button>}
  </div>;
}
