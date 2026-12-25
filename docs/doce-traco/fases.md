# Doce Traço: fases

Definidas como dados em `levels/index.ts` (cozinha) e `levels/natal.ts`, dentro de `src/games/doce-traco`. Todas são desenho próprio.

| # | Nome | O que ensina | Sorte | Tremor 6 | Tremor 12 | Traços |
|---|---|---|---|---|---|---|
| 1 | Primeira linha | Ligar o bico à caneca | 3% | 100% | 100% | 1 |
| 2 | A prateleira | Contornar um obstáculo | 2% | 100% | 100% | 1 |
| 3 | A fresta | Passar por um ponto exato | 2% | 100% | 100% | 1 |
| 4 | Debaixo do telhado | Entrar pelo lado, com rampa rasa | 0% | 98% | 83% | 1 |
| 5 | A escada | Encadear rampas rasas, com vazão baixa | 0% | 100% | 100% | 2 |
| 6 | Duas canecas | Dividir o açúcar | 0% | 70% | 43% | 1 |
| 7 | Alto e baixo | Dividir em alturas diferentes, com obstáculo | 0% | 53% | 35% | 1 |
| 8 | Três cafés | Tudo junto, com dois bicos | 0% | 48% | 50% | 5 |
| 9 | Morango | Tingir no filtro (fase de respiro) | 2% | 100% | 100% | 1 |
| 10 | Branco e rosa | Tingir só metade do açúcar | 0% | 70% | 43% | 1 |
| 11 | Desvio | Desviar o branco do filtro | 0% | 60% | 23% | 2 |
| 12 | Rosa e verde | Dois filtros, com volta por baixo da prateleira | 0% | 85% | 33% | 3 |
| 13 | Vale a última cor | Filtros empilhados | 0% | 70% | 20% | 2 |
| 14 | Trocados | Caminhos que se cruzam: encher uma, desfazer, encher a outra | 0% | 75% | 58% | 2 |
| 15 | Três destinos | Branco, rosa e verde, com obstáculo | 0% | 98% | 80% | 3 |
| 16 | Três sabores | Três cores, todas fora de lugar | 0% | 100% | 100% | 5 |

| # | Nome | O que ensina | Meta |
|---|---|---|---|
| 17 | De ponta-cabeça | Inverter a gravidade; caneca de boca para baixo | 1 |
| 18 | Sobe e desce | Usar os dois sentidos | 2 |
| 19 | Banho de cor | Subir para tingir e descer para encher | 1 |
| 20 | Volta ao mundo | O que cai embaixo volta por cima | 1 |
| 21 | Segunda volta | Tingir na primeira volta, encher na segunda | 2 |
| 22 | Portal | Atravessar uma parede | 2 |
| 23 | Lados trocados | Dois portais cruzados e dois filtros | 1 |
| 24 | Só rosa, por favor | Caneca exclusiva | 1 |
| 25 | Apague | O dedo apaga em vez de desenhar | 1 |
| 26 | Um corte só | Abrir tudo com um gesto | 1 |
| 27 | Comporta | Apagar o certo e deixar o resto | 2 |
| 28 | Banquete | Três canecas, duas cores e gravidade | 2 |

### Pacote de Natal

Mesmas regras, com tema próprio. Ids a partir de 101.

| # | Nome | Ideia | Meta |
|---|---|---|---|
| 1 | Pinheiro | A árvore já divide o açúcar | 2 |
| 2 | Chaminé | Acertar a boca da chaminé | 1 |
| 3 | Presente | Abrir a tampa, apagando | 1 |
| 4 | Pisca-pisca | Filtros e canecas em lados opostos | 4 |
| 5 | Neve que sobe | Gravidade e filtro | 1 |
| 6 | Bengala doce | Portal, filtro e caneca exclusiva | 2 |
| 7 | Trenó | Dar a volta na tela já tingido | 1 |
| 8 | Ceia | Dois bicos, três canecas e gravidade | 3 |

## Como a dificuldade foi medida

`pnpm dificuldade:doce-traco 3` joga a fase na simulação:

- **Sorte:** de 100 linhas retas aleatórias perto de um bico, quantas vencem em 25 s.
- **Tremor:** a solução de referência com cada ponto deslocado ao acaso em até 6 ou 12 unidades (40 tentativas). Quanto menor, mais precisão a fase exige.
- **Traços:** quantos a solução de referência usa.

São indicadores, não a dificuldade percebida: as amostras são pequenas e medem só uma solução por fase. As fases 6 e 7 ficam bem mais fáceis enchendo uma caneca por vez e desfazendo a linha. A avaliação que vale é a de pessoas jogando.

Da 9 à 13 cresce a precisão exigida. Da 14 à 16 a mira importa pouco e o desafio é planejar a ordem, o que esta medição não capta: a posição delas no fim é julgamento nosso, a confirmar com jogadores.

Da 17 em diante, só o tremor foi medido (`SORTE=nao`). Com 6 unidades, todas ficam entre 80% e 100%, ou seja, nenhuma depende de mira exata. As mais exigentes com 12 unidades: 28 (35%), 24 (43%), Natal 7 (45%), 23 (50%) e 27 (58%).

A ordem das 8 primeiras veio dessa medição. "Duas canecas" era a quarta e desceu para sexta.

## Decisões

- **Todas as fases ficam abertas.** Não poder pular fases depois de reinstalar é reclamação conhecida no jogo original. As vencidas aparecem marcadas.
- **Progresso** em `localStorage`, só no aparelho. O jogo abre na primeira fase não vencida.
- **O menu pausa** a simulação.
- **Desfazer é livre**, mesmo depois de encher uma caneca, mas custa estrelas.

## Estrelas

Cada fase tem uma meta de linhas, `par`:

| Linhas feitas | Estrelas |
|---|---|
| até a meta | 3 |
| até a meta + 2 | 2 |
| mais que isso | 1 |

- Linhas desfeitas contam. Reiniciar zera a conta. Toques acidentais (menos de 6 unidades) não contam.
- O topo mostra quantas estrelas ainda dá para ganhar na tentativa.
- Vale o melhor resultado.
- A solução em `testing/solutions.ts` precisa cumprir a meta; os testes conferem.

## Criar uma fase

1. Acrescente ao pacote em `levels/`, com `id` na sequência e a meta `par`. Mundo de 360×640.
2. Canecas a pelo menos 24 unidades das bordas; bico com `y` ≥ 120, para não ficar sob os botões em telas baixas.
3. Ponha uma solução em `testing/solutions.ts`.
   Os passos possíveis (traço, desfazer, girar, esperar) estão descritos no tipo `Step`.
4. `pnpm test` confere que a solução vence com 3 sementes e que nenhuma caneca recebe açúcar sem desenho.
5. Meça a dificuldade e atualize a tabela acima.
