// Mede a dificuldade de fases. Uso: pnpm dificuldade:doce-traco 3 101
// SORTE=nao pula a parte das linhas aleatórias, que é a mais demorada.
import { levels } from "../../src/games/doce-traco/levels";
import { play } from "../../src/games/doce-traco/testing/play";
import { solutions, type Path, type Step } from "../../src/games/doce-traco/testing/solutions";

function measure(id: number) {
  const level = levels.find((l) => l.id === id)!;
  let seed = 12345;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const rate = (n: number, make: () => Step[]) => {
    let won = 0;
    for (let i = 0; i < n; i++) if (play(level, make(), i + 1, 25) > 0) won++;
    return `${Math.round((100 * won) / n)}%`;
  };
  const shaky = (e: number) => () =>
    solutions[id].map((p) => !Array.isArray(p) ? p : p.map(([x, y]) => [x + (rnd() * 2 - 1) * e, y + (rnd() * 2 - 1) * e] as [number, number]));
  // Uma linha reta que começa perto de um fluxo e termina em qualquer lugar.
  const lucky = (): Path[] => {
    const e = level.emitters[Math.floor(rnd() * level.emitters.length)];
    return [[[e.x + (rnd() - 0.5) * 60, 140 + rnd() * 360], [20 + rnd() * 320, 160 + rnd() * 400]]];
  };
  console.log(`fase ${id} | sorte ${process.env.SORTE === "nao" ? "-" : rate(100, lucky)} | tremor 6: ${rate(40, shaky(6))} | tremor 12: ${rate(40, shaky(12))} | traços ${solutions[id].filter(Array.isArray).length}`);
}

const ids = process.argv.slice(2).map(Number).filter((id) => id in solutions);
if (!ids.length) console.error("Informe o número de uma ou mais fases. As de Natal começam em 101.");
ids.forEach(measure);
