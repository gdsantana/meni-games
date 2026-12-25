import Image from 'next/image';

export function CoverPreview() {
  return <Image src="/games/cavity-escape/cover.webp" alt="Criança correndo do Monstro da Cárie, ao lado da dentista com asas de fada e varinha" fill sizes="(min-width: 640px) 420px, 100vw" className="object-cover" priority />;
}
