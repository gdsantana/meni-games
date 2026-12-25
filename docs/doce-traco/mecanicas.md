# Doce Traço: mecânicas

Cada item indica a origem: **[orig]** vem dos jogos de referência; **[decisão]** é escolha nossa, revisável depois de jogar.

## Ciclo de jogo

1. O açúcar começa a cair de um bico. [orig]
2. O jogador desenha linhas; elas viram sólidos na hora, com o açúcar caindo. [orig]
3. O açúcar bate, escorre, acumula ou cai da tela.
4. Grão que entra na caneca some e o contador diminui 1. [orig]
5. Todas as canecas em 0: fase vencida. [orig]

Só há derrota nas fases com caneca exclusiva. Nas outras, errou, desfaz ou reinicia.

## Elementos

| Elemento | Comportamento | Quando entra |
|---|---|---|
| Bico | Solta grãos brancos sem parar | MVP |
| Linha | Sólida, permanente, sem limite de quantidade | MVP |
| Caneca | Contador até 0 (padrão 100) | MVP |
| Obstáculo fixo | Sólido que já vem na fase | Feito (fase 3) |
| Várias canecas e bicos | A fase termina quando todas chegam a 0 | Feito (fase 3) |
| Filtro de cor | Grão que atravessa muda de cor | Feito (fase 4) |
| Caneca colorida | Só conta grãos da sua cor | Feito (fase 4) |
| Botão de gravidade | Inverte cima e baixo; o açúcar recomeça devagar | Feito |
| Caneca de boca para baixo | Recebe o açúcar que sobe | Feito |
| Tela contínua | O que cai embaixo volta por cima, na mesma coluna e cor | Feito |
| Portal | Só de ida: entra na faixa cheia, sai na vazada, com a mesma cor | Feito |
| Caneca exclusiva | Borda listrada; um grão errado perde a fase | Feito |
| Fase de apagar | O dedo apaga as linhas da fase; desfazer devolve | Feito |

Todos vêm das referências. Regras que as fontes não esclarecem e que decidimos assim:

- **Pires:** é sólido; o açúcar que cai nele escorre para fora.
- **Caneca cheia:** continua engolindo grãos, sem efeito. Evita que o excesso entupa a fase.
- **Cor errada:** é engolida sem contar, e um ✕ vermelho aparece sobre a caneca. Não há punição.
- **Caneca branca:** só conta açúcar branco, como qualquer outra cor.
- **Vários filtros no caminho:** vale o último. As cores não se misturam.
- **Linha sobre filtro:** permitida; o açúcar que escorre por ela também é tingido.
- **Tela contínua:** o bico para em 1.000 grãos, porque o açúcar nunca vai embora. Nas outras fases o limite é 6.000.
- **Portal ocupado na saída:** o grão espera na entrada.
- **Linha desenhada sobre grãos:** o grão sobe para a célula livre mais próxima; se não houver, some.

## Cores

| Nome no código | Na tela | Símbolo |
|---|---|---|
| `branco` | branco | nenhum |
| `morango` | rosa | círculo |
| `limao` | verde | triângulo |
| `mirtilo` | azul | quadrado |

O símbolo aparece no filtro e na caneca, para quem não distingue bem as cores. Definidas em `levels/colors.ts` (regras) e `render/renderer.ts` (tons), em `src/games/doce-traco`.

## Física do açúcar

**Decisão:** grade de células, cada grão ocupa uma. Não usar motor de corpos rígidos (Matter.js, Box2D): são milhares de grãos iguais, sem rotação, e a grade resolve colisão com uma consulta.

- Mundo lógico 360×640; célula de 2 unidades; grade de **180×320**.
- Passo fixo de 60 Hz, independente da taxa da tela (há celulares de 90 e 120 Hz).
- Duas camadas: sólidos (linhas e obstáculos) e grãos.
- O grão anda uma célula por vez dentro do passo, então não atravessa linhas.

A cada passo, de baixo para cima, cada grão tenta:

1. Descer (acelera até 2 células por passo; com 4, o fio de açúcar ficava ralo e rápido demais).
2. Descer na diagonal, preferindo a direção em que já ia. Exige que a célula ao lado também esteja livre, senão vaza por linhas finas.
3. **Rolar:** se está sobre um sólido, procura um degrau para baixo até `ALCANCE` células para cada lado e anda uma célula nessa direção.
4. Ficar parado.

### Por que a regra 3 é indispensável

Teste da fase 1, num script descartável (rampa de 120 células, 60 grãos/s, 20 s, queda de até 4 células por passo). Porcentagem de grãos que chegou ao fim:

| Inclinação | Sem rolar | `ALCANCE` 3 | `ALCANCE` 6 | `ALCANCE` 12 |
|---|---|---|---|---|
| 5° | 0% | 0% | 0% | 7% |
| 10° | 0% | 0% | 14% | 17% |
| 15° | 0% | 0% | 28% | 28% |
| 20° | 0% | 28% | 42% | 42% |
| 30° | 0% | 56% | 84% | 84% |
| 45° | 93% | 93% | 93% | 93% |

O máximo prático é 93%, porque os últimos grãos ainda estavam caindo no fim do teste.

- Sem rolar, o açúcar fica preso em qualquer rampa abaixo de 45°: o jogo não funcionaria.
- **`ALCANCE` = 6** é o valor inicial. Rampas de cerca de 10° já escorrem e as quase planas seguram o açúcar.
- Reproduz a referência: rampa íngreme escoa rápido, rampa rasa acumula.
- Vazão medida no jogo (`ROLL_REACH` = 6): 10 grãos/s a 10°, 17 a 15°, 30 a 20°, 38 a 30° e 87 a 45°.
- O bico do level 1 solta **40 grãos/s**: perto de 30° ou mais escoa tudo; abaixo disso acumula na rampa, mas ainda chega.
- Custo no jogo: cerca de 0,6 ms por passo com 5.100 grãos, num servidor. Falta medir em celular.

### Limites conhecidos do modelo

- Acima de 45° a velocidade não aumenta mais com a inclinação.
- O grão não guarda impulso horizontal: cai reto no fim da rampa, não salta. Avaliar ao jogar o MVP se isso incomoda.

## Desenho com o dedo

- Unir os pontos do toque com segmentos, para não deixar buracos em traços rápidos.
- Espessura de 3 células (6 unidades).
- Só o primeiro dedo desenha; toques extras são ignorados.
- Cada traço, do toque ao soltar, é um item da pilha de desfazer.
- Não desenhar sobre o bico, a caneca e os botões.
