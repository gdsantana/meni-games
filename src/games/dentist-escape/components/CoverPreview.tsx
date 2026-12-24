import Image from 'next/image';

export function CoverPreview() {
  return <Image src="/games/dentist-escape/cover.webp" alt="Criança de mochila correndo da dentista, que segura um boticão gigante" fill sizes="(min-width: 640px) 420px, 100vw" className="object-cover" priority />;
}
