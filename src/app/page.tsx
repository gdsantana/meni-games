import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, Heart, Sparkles } from "lucide-react";
import { categories, gameHref, games } from "@/platform/catalog/registry";
import type { GameManifest } from "@/platform/catalog/types";

const ACCENTS: Record<GameManifest["accent"], string> = {
  pink: "bg-[#fff0f5] text-[#d47e9d]",
  lavender: "bg-[#f2effc] text-[#8779b6]",
  peach: "bg-[#fff1e9] text-[#ca8c69]",
  mint: "bg-[#e6f7f0] text-[#3f8f70]",
};

/** Cartão grande, para jogos que trazem uma ilustração própria no manifesto. */
function FeaturedCard({ game, preview: Preview }: { game: GameManifest; preview: NonNullable<GameManifest["preview"]> }) {
  const Icon = game.icon;
  return (
    <Link href={gameHref(game)} className="group grid overflow-hidden rounded-[22px] border border-[#f0dce4] bg-white shadow-[0_14px_40px_-30px_rgba(113,62,81,.4)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e9bfce] hover:shadow-[0_18px_45px_-30px_rgba(113,62,81,.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:grid-cols-[1fr_minmax(265px,38%)]">
      <div className="flex flex-col items-start justify-center p-6 sm:p-9">
        <div className="flex items-center gap-3"><span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${ACCENTS[game.accent]}`}><Icon className="size-5" strokeWidth={1.9} /></span><h4 className="text-[25px] font-extrabold tracking-[-.04em]">{game.name}</h4></div>
        <p className="mt-2 max-w-[370px] text-sm leading-6 text-muted-foreground">{game.description}</p>
        <span className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-foreground shadow-sm transition-colors group-hover:bg-[#dc82a2]">Começar a jogar <ArrowRight className="size-4" /></span>
      </div>
      <div className="relative order-first flex min-h-[210px] items-center justify-center overflow-hidden border-b border-[#f6e9ee] bg-[#fff8fa] sm:order-none sm:border-b-0 sm:border-l"><Preview /></div>
    </Link>
  );
}

function GameCard({ game }: { game: GameManifest }) {
  const Icon = game.icon;
  return (
    <Link href={gameHref(game)} className="flex min-h-[104px] items-start gap-3.5 rounded-2xl border border-[#f2e6eb] bg-white/70 p-4 transition-colors hover:border-[#e9bfce] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${ACCENTS[game.accent]}`}><Icon className="size-[18px]" strokeWidth={1.8} /></span>
      <div className="min-w-0"><h4 className="text-sm font-extrabold">{game.name}</h4><p className="mt-1.5 text-xs leading-[1.55] text-muted-foreground">{game.description}</p></div>
    </Link>
  );
}

export default function Home() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 pb-12 sm:px-8">
      <header className="flex h-[76px] items-center justify-between border-b border-[#f3e8ed]">
        <Link href="/" aria-label="Meni Games, início" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Image src="/brand/meni-games.webp" alt="Meni Games" width={2172} height={724} className="h-auto w-[180px]" priority />
        </Link>
        <span className="hidden items-center gap-1.5 text-xs font-semibold text-muted-foreground sm:flex"><Heart className="size-3.5 fill-[#f3c6d5] text-[#e9a9bf]" />feito para um tempinho seu</span>
      </header>

      <section className="relative overflow-hidden pb-10 pt-11 sm:pb-14 sm:pt-[68px]">
        <div className="relative max-w-[640px]">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#f2dce5] bg-white/90 px-3.5 py-1.5 text-[11px] font-extrabold tracking-[.04em] text-[#a45e77]"><Sparkles className="size-3.5" /> seu cantinho de pausa</p>
          <h1 className="max-w-[560px] text-[40px] font-extrabold leading-[1.08] tracking-[-.055em] sm:text-[58px]">Um respiro leve<br className="hidden sm:block" /> no meio do seu dia<span className="text-[#e99bb5]">.</span></h1>
          <p className="mt-4 max-w-[435px] text-[15px] leading-7 text-muted-foreground sm:mt-5 sm:text-[17px]">Jogos para desacelerar, exercitar a mente ou sair correndo — no seu tempo, do seu jeito.</p>
          <a href="#jogos" className="mt-7 inline-flex items-center gap-2 text-sm font-extrabold text-[#a45e77] transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">encontre seu próximo jogo <ArrowDown className="size-4" /></a>
        </div>
      </section>

      <section id="jogos" aria-labelledby="games-heading" className="scroll-mt-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div><p className="text-[11px] font-extrabold tracking-[.04em] text-[#a45e77]">coleção</p><h2 id="games-heading" className="mt-1 text-[24px] font-extrabold tracking-[-.04em] sm:text-[28px]">Escolha como quer pausar</h2></div>
          <span className="pb-1 text-xs font-semibold text-muted-foreground">{games.length} jogos</span>
        </div>

        {categories.map(category => {
          const entries = games.filter(game => game.category === category.id);
          if (entries.length === 0) return null;
          return <section key={category.id} aria-labelledby={`category-${category.id}`} className="mb-9 last:mb-0">
            <h3 id={`category-${category.id}`} className="mb-3 text-[15px] font-extrabold tracking-[-.02em]">{category.name}</h3>
            <div className="grid gap-4">
              {entries.map(game => game.preview && <FeaturedCard key={game.id} game={game} preview={game.preview} />)}
              <div className="grid gap-3 empty:hidden sm:grid-cols-2">{entries.map(game => !game.preview && <GameCard key={game.id} game={game} />)}</div>
            </div>
          </section>;
        })}
      </section>

      <footer className="mt-12 flex flex-col gap-2 border-t border-[#f3e8ed] pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><span>Um jogo de cada vez. Uma pausa de cada vez.</span><span>feito com carinho <Heart className="mx-0.5 inline size-3 fill-[#efbdd0] text-[#e8a3bb]" /> para você</span></footer>
    </main>
  );
}
