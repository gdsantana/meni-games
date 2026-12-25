import { ChevronDown, ChevronUp, ChevronsLeftRight, Coins, Feather, Footprints, Magnet, Siren, Sparkles, Star, Zap } from 'lucide-react';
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
  return <div className="ce-hud">
    {hud.chased && <div className="ce-danger" aria-hidden="true" />}
    <div className="ce-score">
      <strong><span className={doubled ? 'ce-multiplier ce-doubled' : 'ce-multiplier'}>×{multiplier * (doubled ? 2 : 1)}</span>{hud.score.toLocaleString('pt-BR')}</strong>
      <span className="ce-chip"><Coins size={16} aria-hidden="true" />{hud.coins}</span>
    </div>
    <div className="ce-powers">{hud.powers.map(({ kind, ratio }) => {
      const { icon: Icon, name, color } = POWER_VIEW[kind];
      return <div key={kind} className="ce-power" role="img" aria-label={name} style={{ background: `conic-gradient(${color} ${ratio * 360}deg, #ffffff80 0)` }}><span style={{ color }}><Icon size={20} strokeWidth={2.6} /></span></div>;
    })}</div>
    {hud.chased && <p className="ce-alert"><Siren size={19} aria-hidden="true" /> O monstro está perto! Não tropece</p>}
    <div role="status" aria-live="polite">{hud.gift && !hint && !hud.chased && <p className="ce-gift"><Sparkles size={18} aria-hidden="true" /> Dra. Estrela trouxe: {POWER_VIEW[hud.gift].name}!</p>}{hint && <div className={`ce-hint ce-hint-${hud.hint}`}><hint.icon size={54} strokeWidth={3} aria-hidden="true" /><p>{hint.text}</p></div>}</div>
    {hud.boards > 0 && !riding && !hud.over && <button className="ce-board" onClick={onBoard} aria-label={`Usar prancha-escova, ${hud.boards} restantes`}><Zap size={26} fill="currentColor" aria-hidden="true" /><b>{hud.boards}</b></button>}
  </div>;
}
