# Formação

Cada personagem tem a própria honra. A honra da conta, a do Caminho da honra, é a soma de todas.

## Como se ganha

- A partida vale honra para o personagem mais usado nela (`h` no registro da partida).
- Vitória vale 20, mais 2 para cada vitória seguida. Derrota ou saída tira 10 do personagem usado, que nunca fica abaixo de zero.
- A sequência de vitórias é da conta: trocar de personagem não zera.
- Exemplo: três vitórias com o Kashimo dão 20, 22 e 24 (66 com ele). A quarta, com o Yuuji, dá 26 com o Yuuji. O Caminho mostra 92.

## Recompensas de cada personagem

| Honra | Recompensa |
|---|---|
| 200 | Moldura para a foto de perfil |
| 400 | Fundo do perfil e um título |
| 600 | Animação de surgimento |
| 800 | Animação de eliminação |
| 1.000 | Skin rara de graça |

Conta a maior honra já alcançada: o que abriu não fecha depois de uma derrota. Quem já comprou a skin rara recebe o preço dela em diamantes. Quem chega a 1.000 com um personagem ainda sem skin rara fica com a recompensa guardada até ela existir.

## Colocar a skin rara de um personagem

Basta criar a skin em `shared/cosmetics.js` com a raridade `rare` (e o modelo, como nas outras). Ela vira a recompensa de 1.000 sozinha, inclusive para quem já chegou lá.

## Contas de antes

Na primeira vez que a conta abre, a honra que ela tinha é dividida entre os personagens pelas vitórias de cada um. O total não muda. Sem vitórias registradas, a honra antiga fica em `old` e continua na soma.

## Onde fica

- `shared/formation.js`: regras, iguais no servidor e no navegador.
- `shared/formation-items.js`: nomes e textos das peças dos 41.
- `client/src/lobby/formation.js`: o bloco em Personagens.
- `client/src/cosmetics/arrivals-form.js` e `finishes-form.js`: as animações, montadas com `shapes.js` (modelos) e `stagecraft.js` (efeitos).
- `client/src/cosmetics/frames-form.js`: símbolos e molduras.
- `client/assets/perfis/`: fundos de perfil, feitos por `tools/perfis.mjs`. As imagens das animações no catálogo saem de `tools/capturas.mjs`.
- `tests/formation.test.mjs`: testes.
