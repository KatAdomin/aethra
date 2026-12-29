# Personagem 41 (Hana) e o balanceamento geral

## Hana

Estrategista. **Só sai na Ranqueada, ao chegar ao Grau 3** (300 de Elo). Todos os outros continuam liberados.

- A conta recebe na hora em que chega ao grau, com aviso na tela de resultado. Cair de grau depois não tira.
- Quem já tinha chegado ao Grau 3 recebe quando o servidor reiniciar.
- Não se compra e não sai no Caminho da honra. Bloqueada, ela aparece com cadeado, o quanto falta de Elo e o botão "Testar no treino". No draft, só quem tem pode escolher. Bots usam.
- Na versão de teste, sem servidor, vale o Elo guardado no aparelho.

Vida 765, velocidade 6,6.

| Golpe | O que faz |
|---|---|
| Penas de Luz | Penas que buscam o inimigo de leve e curam os aliados por onde passam. A quarta é maior: fere mais e atravessa. 12 tiros, recarga de 1,4 s. |
| Asas Abertas (12 s) | Abre as asas e voa, recuperando um pouco de vida. Dá para atacar e curar lá de cima; pular sobe mais. Voando você leva 1,5× de dano; use de novo para descer. |
| Luz que Extingue (11 s) | Um feixe cai no ponto mirado: arranca escudos e reforços, atrasa as habilidades e desfaz invocações do inimigo. Aliados ali se curam. |
| Abraço de Asas (9 s) | Asas de luz envolvem o aliado na mira: cura, escudo, velocidade e fim dos efeitos ruins. Sem ninguém na mira, vale para você. |
| Escada de Jacó (suprema) | Um pilar de luz desce do céu. Dentro dele nenhuma técnica inimiga funciona: sem escudos, sem reforços e sem habilidades. A equipe se cura, e o pilar estoura no fim. |

A Escada de Jacó desfaz invocações de habilidades e também de supremas. A Luz que Extingue só desfaz as de habilidades.

| Parte | Arquivo |
|---|---|
| Atributos e habilidades | `shared/characters/character41.js` |
| Prêmio do grau | `hero`, em `RANKS`, de `shared/rank.js`; entrega em `claimRank`, de `shared/honor.js` |
| Modelo | `tools/cast/character41.py`, a partir de `tools/reference/character41.png` |
| Animações, com asas e auréola | `client/src/animations/character41.js` |
| Efeitos | `client/src/effects/character41.js` |

## Balanceamento

Medido com partidas de 4 contra 4 só de bots, equipes sorteadas, nos seis modos e nos quatro mapas: 1.417 antes e 1.189 depois, já com os números finais. O acerto usou 5.617 partidas ao todo.

- **Vitórias por personagem**: iam de 31% a 72%. Agora vão de 41% a 58%. Cada personagem jogou cerca de 200 partidas na confirmação, então uns 4 pontos para cima ou para baixo são sorte.
- Bots não jogam como gente. Personagens de mira ou combinação difícil podem render mais nas mãos de alguém.

### Funções

O duelista causava o mesmo dano do vanguarda com bem menos vida. Agora cada função faz o papel dela.

| Função | Vitórias antes | Depois | Vida média | Dano por minuto antes | Depois |
|---|---|---|---|---|---|
| Vanguarda | 53% | 49% | 1334 | 2044 | 1831 |
| Duelista | 45% | 50% | 1017 | 2060 | 2106 |
| Estrategista | 53% | 50% | 886 | 1648 | 1499 |

Dano: duelista × 1,22, vanguarda × 1 e estrategista × 1,04 (era × 1,12 para todos). Curas e escudos dos estrategistas: × 1,6 (era × 1,35).

### Regras

- **Supremas** demoram mais: pela conta do dano médio, eram uns 30 segundos e agora são uns 50.
- **Atordoar em sequência**: quem acabou de ser atordoado resiste por 3 segundos, e o próximo dura 45% do normal.
- **Escolta**: quem atacava primeiro vencia só 40%, porque a marca guardada era a de depois do recuo do relicário. Agora vale o ponto mais longe para as duas equipes, e supremas e recargas zeram na troca de papéis. Ficou em 47% a 52%.
- **Captura**: 15% acabavam empatadas. Se nem a prorrogação resolver, ganha quem carregou o estandarte por mais tempo. Ficou em 2%.

### Fichas que mudaram

- **Nobara**: mais vida, pregos mais rápidos e fortes, e detonação e suprema com mais dano por marca.
- **Jogo**: brasa mais veloz e com explosão maior, sopro mais longo, vulcão mais resistente e com recarga menor, meteoro que cai antes.
- **Uraume**: congelamento mais curto (0,9 para 0,65 s), marcas que somem antes e suprema que atrasa menos.
- **Toji, Mei Mei e Reggie**: menos vida, que era alta demais para a função.

### Cada personagem

Acerto: vida / dano / cura em cima da ficha (`TRIM`, em `shared/characters/pace.js`).

| Nº | Personagem | Função | Vitórias antes | Depois | Vida | Acerto |
|---|---|---|---|---|---|---|
| 01 | Gojou | Duelista | 46% | 51% | 890 | +1% / +1% / não cura |
| 02 | Yuuji | Vanguarda | 56% | 48% | 1060 | — / — / não cura |
| 03 | Megumi | Estrategista | 51% | 48% | 825 | +3% / +4% / +6% |
| 04 | Nobara | Duelista | 31% | 55% | 825 | −2% / −3% / não cura |
| 05 | Yuuta | Estrategista | 45% | 49% | 1115 | −2% / −1% / −5% |
| 06 | Maki | Duelista | 41% | 49% | 1140 | −1% / −3% / não cura |
| 07 | Toge | Estrategista | 50% | 47% | 890 | +8% / +8% / +11% |
| 08 | Panda | Vanguarda | 53% | 50% | 1380 | −2% / −3% / não cura |
| 09 | Hakari | Vanguarda | 48% | 52% | 1425 | +6% / +11% / não cura |
| 10 | Kirara | Estrategista | 50% | 46% | 775 | — / −5% / −1% |
| 11 | Choso | Duelista | 55% | 49% | 900 | −2% / −5% / não cura |
| 12 | Todo | Vanguarda | 46% | 53% | 1410 | +6% / +10% / não cura |
| 13 | Utahime | Estrategista | 57% | 48% | 770 | −4% / −13% / −17% |
| 14 | Gakuganji | Estrategista | 47% | 45% | 1015 | +5% / +6% / +7% |
| 15 | Mahito | Duelista | 54% | 41% | 1010 | −8% / −13% / não cura |
| 16 | Jogo | Duelista | 31% | 58% | 945 | — / −1% / não cura |
| 17 | Hanami | Vanguarda | 56% | 52% | 1400 | +1% / +3% / não cura |
| 18 | Dagon | Vanguarda | 46% | 55% | 1440 | +4% / +7% / não cura |
| 19 | Mei Mei | Duelista | 46% | 53% | 1170 | −4% / −5% / não cura |
| 20 | Sukuna | Duelista | 40% | 48% | 1185 | +3% / +4% / não cura |
| 21 | Naoya | Duelista | 49% | 47% | 1040 | −1% / −1% / não cura |
| 22 | Uraume | Estrategista | 66% | 54% | 990 | +13% / +14% / +21% |
| 23 | Larue | Estrategista | 51% | 53% | 765 | −3% / −7% / −10% |
| 24 | Ishigori | Duelista | 47% | 44% | 1020 | — / — / não cura |
| 25 | Higuruma | Vanguarda | 55% | 42% | 1330 | +3% / +5% / não cura |
| 26 | Yuki | Vanguarda | 60% | 45% | 1330 | +1% / +1% / não cura |
| 27 | Uro | Duelista | 44% | 46% | 890 | — / −1% / não cura |
| 28 | Toji | Duelista | 44% | 49% | 1240 | +1% / — / não cura |
| 29 | Junpei | Estrategista | 54% | 58% | 835 | −2% / −4% / −1% |
| 30 | Mechamaru | Vanguarda | 54% | 47% | 1330 | +4% / +7% / não cura |
| 31 | Kashimo | Duelista | 46% | 57% | 1130 | −5% / −8% / não cura |
| 32 | Yaga | Vanguarda | 56% | 48% | 1140 | −7% / −11% / não cura |
| 33 | Mai | Duelista | 42% | 53% | 830 | −1% / −2% / não cura |
| 34 | Miwa | Duelista | 48% | 54% | 1045 | −4% / −6% / não cura |
| 35 | Nanami | Duelista | 48% | 53% | 1130 | −6% / −9% / não cura |
| 36 | Miguel | Vanguarda | 59% | 49% | 1400 | +4% / +6% / não cura |
| 37 | Momo | Estrategista | 48% | 51% | 895 | +5% / +7% / +7% |
| 38 | Reggie | Estrategista | 48% | 49% | 995 | +7% / +9% / +10% |
| 39 | Hazenoki | Vanguarda | 53% | 52% | 1360 | +5% / +9% / não cura |
| 40 | Geto | Duelista | 60% | 50% | 900 | −10% / −16% / não cura |
| 41 | Hana | Estrategista | 71% | 55% | 765 | −6% / −6% / −10% |

Para medir de novo: `node tools/balance.mjs run medida.jsonl 300` e depois `node tools/balance.mjs show medida.jsonl`.
