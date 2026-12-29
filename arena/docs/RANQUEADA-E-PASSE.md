# Novos modos, Ranqueada, diamantes e passe de batalha

## Modos novos

- **Captura do Estandarte** (`shared/modes/capture.js`): pegue o estandarte inimigo e leve até o lugar do seu. Quem carrega anda mais devagar e aparece para todos. Caiu, larga; um aliado encosta e devolve, ou ele volta sozinho em 14 segundos. Vence quem capturar 3 vezes ou estiver na frente aos 8 minutos. No empate, a próxima captura decide; se ninguém marcar na prorrogação, ganha quem carregou o estandarte por mais tempo.
- **Última Equipe** (`shared/modes/rounds.js`): ninguém volta durante a rodada. Uma barreira fecha em volta do centro e fere quem fica fora, até na base. Quem caiu assiste aos aliados. Vence quem fizer 4 rodadas, em no máximo 9.

## Ranqueada

1. O servidor sorteia modo e mapa entre todos os que combinam, sem repetir o modo que saiu no sorteio anterior.
2. Espera 15 segundos por mais gente. Bots completam as vagas. Ninguém entra depois do cara ou coroa.
3. **Cara ou coroa** decide a equipe que começa.
4. **Banimentos**: 2 por equipe, uma vez cada, 15 segundos. Dá para não banir. Sem resposta, não bane.
5. **Escolhas em ordem**: a equipe que começou escolhe 1, a outra 2, depois 2, 2 e 1. São 22 segundos. Ninguém repete personagem, nem do outro lado. Sem resposta, vale quem a pessoa estava olhando.
6. Cada pessoa usa os personagens que já liberou. Se todos os dela foram banidos ou escolhidos, os livres abrem para ela só nessa partida.
7. Não dá para trocar de personagem durante a partida. No fim, todos voltam ao lobby, e a próxima tem outro sorteio.

### Elo e graus

| Grau | Começa em | Vitória | Derrota | Prêmio |
|---|---|---|---|---|
| Grau 5 (o primeiro) | 0 | +10 | −5 | |
| Grau 4 | 150 | +10 | −7 | |
| Grau 3 (o maior, por enquanto) | 300 | +10 | −8 | personagem 41, Hana |

O Elo nunca fica abaixo de 0. Empate não muda nada. Sair depois do cara ou coroa conta como derrota; quem cai tem um minuto para voltar ao lugar. Vencer parado a partida toda não dá Elo. As partidas também contam para honra, moedas e perfil.

O prêmio vale pelo maior Elo que a conta já teve: quem chega ao grau recebe na hora e não perde se cair depois. Quem já tinha chegado recebe quando o servidor reiniciar. Ele não se compra nem sai no Caminho da honra, mas dá para testar no treino.

Para dar outro personagem como prêmio, ponha `hero: 'characterNN'` na linha do grau. Para mudar os números ou somar um grau, edite `RANKS` e `WIN` em `shared/rank.js`. O desenho do emblema fica em `client/src/emblem.js`. Tempos, banimentos e ordem ficam em `shared/draft.js`.

**Contra bots neste aparelho**: no jogo hospedado é treino do draft e não vale Elo. Na versão de teste, sem servidor, o Elo fica salvo só no aparelho.

## Diamantes

A cada 150 de honra, o Caminho da honra dá 5 diamantes (`GEMS`, em `shared/honor.js`). Contas antigas podem receber os que já alcançaram. Eles compram skins na Loja (`docs/SKINS-RARIDADES-E-CONJUNTOS.md`) e a trilha extra do passe. Não existe venda por dinheiro.

## Passe de batalha

Está aberto, com a temporada "Mestre das Maldições", inteira do personagem 40. O que ela dá está em `docs/PERSONAGEM-40-E-PASSE.md`.

| Parte | Arquivo |
|---|---|
| Temporada: aberta ou não, tema, níveis, experiência, preço | `shared/season.js` |
| Recompensas de cada temporada (`PRIZES`) e regras de receber | `shared/pass.js` |
| Itens exclusivos (`by: 'pass'`) | `season()`, em `shared/cosmetics.js` |
| Desenhos | `client/src/cosmetics/`, `client/lobby.css` e `client/src/animations/extras.js` |
| Conta e pedidos | `server/accounts.js` (`do: 'pass'` e `do: 'plus'`) |
| Tela | `client/src/lobby/sections/pass.js` |

São 30 níveis em duas trilhas: a livre, para todos, e a extra, aberta com 150 diamantes. Contam as partidas online abertas, as mesmas que valem honra.

**Para fechar**: troque `open: true` por `open: false` em `shared/season.js`. O passe some, quem recebeu alguma coisa continua com ela, e o personagem do tema passa a ser vendido por moedas e a sair no Caminho da honra. **Para uma temporada nova**: outro `id` em `shared/season.js`, as recompensas dela em `PRIZES` e os itens com `season('id', …)`. O progresso zera, e os itens recebidos ficam na conta.

## Como testar

- Jogar, Ranqueada, "Praticar o draft contra bots" mostra tudo sem depender de outras pessoas.
- `npm test` roda, entre outros, `tests/ranked.test.mjs`, `tests/pass.test.mjs` e `tests/modes.test.mjs`.
