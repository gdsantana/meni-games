import Image from 'next/image';

export function CoverPreview() {
  return <Image src="/games/doce-traco/cover.webp" alt="Açúcar escorrendo por uma linha desenhada até duas canecas, uma rosa e uma verde" fill sizes="(min-width: 640px) 420px, 100vw" className="object-cover" />;
}
