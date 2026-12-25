# Meni Games

Jogos leves para uma pausa no dia. Aplicação mobile-first em português brasileiro, com identidade branca e rosa-bebê.

| Jogo | Rota | Tipo |
| --- | --- | --- |
| Fuga da Cárie | `/games/cavity-escape` | Corrida infinita 3D (three.js) |
| Sudoku | `/games/sudoku` | Quebra-cabeça |
| Jogos de lógica | `/games/logic` | Quebra-cabeça |
| Caça-palavras | `/games/word-search` | Quebra-cabeça |
| Doce Traço | `/games/doce-traco` | Quebra-cabeça de física (canvas 2D) |

## Executar

Use Node.js 22+ e pnpm 11.

```sh
pnpm install
pnpm dev       # http://localhost:3000
pnpm build     # produção
pnpm start     # servir produção
pnpm lint      # análise estática
pnpm typecheck # TypeScript
pnpm test      # testes dos motores e do catálogo
pnpm assets:cavity-escape  # regera os modelos 3D da Fuga da Cárie
pnpm e2e:doce-traco         # vence as fases do Doce Traço num navegador
```

## Stack e arquitetura

Next.js App Router (Webpack), React, TypeScript strict, Tailwind CSS 4, componentes shadcn/ui sobre Radix, Lucide e Nunito Sans. Sem backend, contas ou banco de dados.

A plataforma não conhece as regras de nenhum jogo, e nenhum jogo importa outro:

```
src/
  app/                      home, layout e a rota única games/[gameId]
  platform/
    catalog/                contrato GameManifest, catálogo e carregador sob demanda
    storage/                armazenamento local versionado
    runtime/                peças para jogos em tempo real: laço de quadros, gestos, som sintetizado, qualidade adaptativa
  components/ui/            botão e diálogo acessível compartilhados
  games/<id>/               um módulo por jogo
    manifest.ts             nome, textos, categoria, ícone e ilustração
    index.ts                componente do jogo (export default)
    engine/                 regras puras, sem React nem DOM, com testes
    components/  storage/   interface e persistência
scripts/<id>/               geração de assets
public/games/<id>/          assets do jogo
```

A home, as rotas e os metadados saem do catálogo. Cada jogo vira um pacote separado: abrir o Sudoku não baixa o motor 3D.

## Adicionar outro jogo

1. Crie `src/games/<id>/` com `manifest.ts` (objeto `GameManifest`) e `index.ts` (export default do componente).
2. Inclua o manifesto em `src/platform/catalog/registry.ts`. A posição na lista é a ordem na home.
3. Inclua uma linha em `src/platform/catalog/GameLoader.tsx` com `dynamic(() => import('@/games/<id>'))`.

A rota `/games/<id>` passa a existir sozinha. `pnpm test` acusa se faltar algum passo. Para jogos em tela cheia, use `immersive: true` no manifesto; para uma nova seção na home, acrescente a categoria em `types.ts` e `registry.ts`. Regras e estado ficam em `engine/`; só suba algo para `platform/` quando um segundo jogo precisar.

## Fuga da Cárie

Corrida infinita em três faixas: uma criança foge do Monstro da Cárie. A Dra. Estrela, dentista e mensageira da Fada do Dente, está do lado dela: entrega os poderes na pista, voa junto quando a criança ganha asas e, se o monstro a alcança, chega para espantá-lo com a varinha.

**Tom da história.** A dentista é sempre aliada. O perigo vem do monstro e dos doces enfeitiçados por ele. O caminho sai do mundo dos doces, cruza a cidade e chega à clínica, que é o refúgio. Vale manter essa regra em textos, cenas e sons novos.

| Gesto | Teclado | Ação |
| --- | --- | --- |
| Deslizar para os lados | ← → ou A D | Trocar de faixa |
| Deslizar para cima | ↑ ou W | Pular |
| Deslizar para baixo | ↓ ou S | Rolar; no ar, descer rápido |
| Tocar duas vezes | Espaço | Usar a prancha-escova |
| Botão de pausa | P ou Esc | Pausar |

**Regras.** Bater de frente em algo pesado (bolo, refrigerante, máquina de chicletes, trem) encerra a corrida. Bater em algo leve (bengala doce, barra de chocolate, barreira) ou na lateral de um trem é um tropeço: o monstro chega perto por 5,5 s, e um segundo tropeço nesse tempo é o fim. Rampas levam ao teto dos trens-pasta. Poderes: ímã, tênis de chiclete (super pulo), sorriso 2× e asas da Fada (voo). A prancha-escova absorve uma batida. Moedas compram melhorias e personagens; completar três missões sobe o multiplicador de pontos.

**Motor (`engine/`).** Simulação pura e determinística por semente. A velocidade depende só da distância, então o gerador mede o espaço entre obstáculos em tempo de reação (1,15 s no início, nunca menos de 0,7 s). Toda seção mantém uma faixa-caminho que nunca recebe um bloqueio. Um robô (`bot.ts`) prova isso nos testes, percorrendo pistas inteiras sem tropeçar, inclusive na velocidade máxima.

**Renderização (`render/`).** three.js com três materiais compartilhados e cores por vértice, sem texturas. Um ajuste no vertex shader curva o horizonte. Moedas e partículas são instanciadas. Se o aparelho não mantém 45 quadros por segundo, a resolução cai e depois as sombras são desligadas. `game.ts` une simulação, palco e som, e não conhece React.

**Assets.** Os modelos `.glb` em `public/games/cavity-escape/models` são originais, gerados por `scripts/cavity-escape`. Para trocar um deles por um modelo do Blender, mantenha o nome do arquivo, a escala em metros, os materiais `matte`, `gloss` ou `glow` e, nos personagens, os nomes dos nós articulados (`hips`, `torso`, `head`, `armL`…). Rodar o script regrava todos os arquivos. Músicas e efeitos são sintetizados no navegador.

**Progresso.** Chave `meni-games:cavity-escape` no `localStorage`. Em desenvolvimento, `window.cavityEscape` expõe o jogo para inspeção e testes automatizados.

## Doce Traço

Puzzle de física em `/games/doce-traco`: o açúcar cai de um bico e o jogador desenha linhas com o dedo até a caneca certa. São 36 fases (28 da cozinha e 8 de Natal), com filtros de cor, gravidade, portais, linhas para apagar e até três estrelas. Só celular em retrato.

O código fica em `src/games/doce-traco`:

- `engine`: simulação do açúcar, sem React nem DOM e determinística por semente.
- `levels`: fases como dados.
- `testing`: uma solução por fase; os testes provam que todas são vencíveis dentro da meta.
- `render`, `audio`, `input`: canvas 2D, música e efeitos sintetizados no navegador e toque.
- `storage`: chave `meni-games:doce-traco`, versão 1, com estrelas e preferências de som.
- `game.ts`: une tudo. O React só desenha a marcação (`components`) e chama `mountGame`, que devolve a função de encerrar.

Regras e física em [docs/doce-traco/mecanicas.md](docs/doce-traco/mecanicas.md); fases, dificuldade e como criar uma nova em [docs/doce-traco/fases.md](docs/doce-traco/fases.md).

```sh
pnpm dificuldade:doce-traco 3   # mede a dificuldade da fase 3
pnpm e2e:doce-traco             # vence todas as fases por toque; exige o site no ar e o Playwright global
```

Para medir quadros por segundo num celular, abra `/games/doce-traco#fps`.

## Sudoku: geração procedural e dificuldade

Cada partida nasce de uma grade completa criada por backtracking com ordem aleatória de candidatos. O gerador embaralha as posições das pistas e tenta removê-las uma a uma. Uma busca com máscaras de bits e escolha da célula com menos candidatos conta soluções, interrompendo na segunda: apenas remoções que preservam **exatamente uma solução** são aceitas.

O número de pistas orienta a busca, mas **não define a dificuldade**. Um avaliador resolve o candidato com técnicas em ordem crescente e classifica pela técnica mais complexa necessária:

- **Fácil:** singles nus e ocultos.
- **Médio:** requer exclusões por candidatos bloqueados ou pares nus, além dos singles.
- **Difícil:** requer X-Wing ou dedução por contradição de candidatos que não permitem nenhuma conclusão válida.

A contradição usa uma busca exaustiva para provar que um candidato é impossível; não é uma tentativa aleatória do jogador. A classificação expressa a complexidade deste avaliador, não uma escala universal de dificuldade humana. Só são entregues grades que o avaliador resolve e classifica no nível solicitado. Nenhuma coleção de tabuleiros é utilizada; a pequena ilustração da home é apenas decorativa.

Os comandos usam Webpack para empacotar o Web Worker como JavaScript executável; o bundle do Turbopack desta versão emitia o arquivo TypeScript sem compilação.

Há um limite de 60 candidatos por pedido e de passos no avaliador. A interface usa Web Worker, mostra carregamento e oferece nova tentativa em caso de falha, sem substituir a partida anterior. Um limite adicional de 45 segundos encerra o worker em dispositivos muito lentos. Não há fallback para um tabuleiro fixo nem para outro nível. Identificador, solução e distribuição de pistas são novos a cada geração.

## Sudoku: jogabilidade

Selecione uma célula e use o teclado numérico. As pistas originais são protegidas. Linhas, colunas, blocos, números iguais, seleção e conflitos recebem destaques distintos. O destaque de conflitos pode ser desativado nas configurações.

Anotações registram candidatos no formato 3×3. Preenchimentos, anotações, apagamentos e dicas podem ser desfeitos e refeitos, com até 200 ações no histórico. A dica preenche uma célula vazia ou corrige uma entrada com o número da solução única. Reiniciar mantém as pistas; novo jogo gera outro desafio. Ambos pedem confirmação antes de substituir progresso inacabado.

Setas navegam entre casas, 1–9 preenchem, Backspace/Delete apagam. Tab alcança controles e Escape fecha diálogos compatíveis. Atalhos do navegador com modificadores são preservados. O diálogo de vitória só aparece quando a grade corresponde à solução, nunca apenas por estar cheia.

A exibição do tempo vem desativada por padrão e pode ser habilitada em **Configurações → Exibir tempo**. A preferência é salva neste navegador; a contagem continua em segundo plano quando o tempo está oculto.

O relógio usa tempo monotônico, em vez de contar intervalos, para evitar drift. Pausa explícita, aba oculta e conclusão interrompem a contagem. Ao retornar ao site, a partida aguarda a opção de continuar.

## Sudoku: persistência

O `localStorage` usa a chave `meni-games:sudoku` com versão 1. Salva identificador, pistas, solução, entradas, notas, dificuldade, tempo acumulado, pausa, status, seleção, modo de notas, preferência de conflitos e históricos. A persistência ocorre após mudanças de estado, inclusive atualizações do relógio.

O carregamento acontece após a montagem para evitar diferenças de hidratação. Dados inválidos são descartados com segurança e versões desconhecidas não são interpretadas como o formato atual. Falhas de acesso ou quota são informadas na interface. Restaurar mantém o tabuleiro original e não aciona o gerador. O progresso fica apenas no navegador e pode ser perdido se seus dados forem apagados.

## Verificação

`pnpm test` cobre os motores dos cinco jogos e a consistência do catálogo, com o executor nativo do Node. Interface, toque e desempenho em aparelhos físicos ainda devem ser conferidos antes de uma publicação pública.

## Prévia de compartilhamento

Os metadados Open Graph e Twitter incluem título, descrição em português e a imagem `public/brand/social-preview.png` (1200×630), com a logo original em fundo claro. As páginas herdam a prévia da plataforma.

Configure `NEXT_PUBLIC_SITE_URL` com o endereço público completo (incluindo `https://`) antes do build. Na Vercel, o endereço de produção é detectado automaticamente quando disponível. Sem configuração, o desenvolvimento usa `http://localhost:3000`. A imagem precisa estar acessível publicamente para que aplicativos de mensagens carreguem a prévia; serviços podem manter versões antigas em cache.
