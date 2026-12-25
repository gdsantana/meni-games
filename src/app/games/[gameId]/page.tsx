import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { GameLoader } from '@/platform/catalog/GameLoader';
import { games, getGame } from '@/platform/catalog/registry';

type Props = { params: Promise<{ gameId: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return games.map(game => ({ gameId: game.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = getGame((await params).gameId);
  return game ? { title: `${game.name} | Meni Games`, description: game.seoDescription } : {};
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const game = getGame((await params).gameId);
  return {
    ...(game?.themeColor ? { themeColor: game.themeColor } : {}),
    ...(game?.immersive ? { maximumScale: 1, userScalable: false } : {}),
  };
}

export default async function GamePage({ params }: Props) {
  const game = getGame((await params).gameId);
  if (!game) notFound();
  return <GameLoader id={game.id} />;
}
