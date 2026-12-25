export type VersionedStorage<T> = { key: string; load: () => T | null; save: (value: T) => boolean };

/**
 * Armazenamento local no formato da plataforma: chave `meni-games:<id>` e envelope com versão.
 * Dados inválidos ou de outra versão são ignorados, e a falta de acesso ao navegador
 * (modo privado, cota cheia) nunca derruba o jogo.
 */
export function createVersionedStorage<T>(id: string, version: number, parse: (data: unknown) => T | null): VersionedStorage<T> {
  const key = `meni-games:${id}`;
  return {
    key,
    load() {
      try {
        const stored = JSON.parse(localStorage.getItem(key) ?? 'null');
        return stored?.version === version ? parse(stored.data) : null;
      } catch { return null; }
    },
    save(value) {
      try { localStorage.setItem(key, JSON.stringify({ version, data: value })); return true; } catch { return false; }
    },
  };
}
