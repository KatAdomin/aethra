# Skins: raridades, conjuntos e diamantes

São 23 skins na Loja, mais uma que só sai do passe de batalha (`docs/PERSONAGEM-40-E-PASSE.md`). As 15 novas foram modeladas a partir das folhas de quatro vistas enviadas; as 8 antigas ganharam raridade, conjunto e preço também. Quem já tinha uma skin antiga continua com ela e não paga nada.

## Raridades

| Raridade | Preço em diamantes | Skins |
|---|---|---|
| Comum | 10 | Casual de Gojou, Yuuji, Megumi, Nobara, Maki, Kirara, Mahito e Nanami |
| Rara | 20 | Hakari Casual; Combatente de Gojou, Hakari e Naoya; Miwa Inverno |
| Épica | 30 | Inverno de Nobara, Mei Mei e Uro; Mai Gala; Toji Quimono; Kirara Punk |
| Lendária | 50 | Utahime Gala, Yuki Gala, Sukuna Quimono, Kirara Estrela Virtual |

A raridade só muda o preço e o destaque na Loja. Nenhuma skin muda vida, dano, velocidade nem a área que recebe tiros.

O Caminho da honra inteiro dá 580 diamantes e as 23 skins juntas custam 560: dá para ter todas só jogando. Um teste confere essa conta quando entra skin ou preço novo.

## Conjuntos

Palco (2), Noite de Gala (3), Tradição (2), Inverno (4), Combate (3) e Dia de Folga (9). A Loja agrupa por conjunto e mostra quantas peças a conta já tem. Completar um conjunto não dá prêmio por enquanto.

## Como funciona

- Tocar em uma skin mostra o modelo no personagem, sem pagar. Comprar pede dois toques.
- Diamantes vêm do Caminho da honra (5 a cada 150 de honra). Não existe venda por dinheiro.
- Dá para comprar skin de personagem ainda bloqueado; a tela avisa antes.
- No jogo hospedado quem cobra e entrega é o servidor (`server/accounts.js`, pedido `gems`). Na versão de teste a mesma regra roda no aparelho.

## Onde mexer

- Preço das raridades: `RARITIES`, em `shared/cosmetics.js`.
- Raridade de uma skin: a linha `skin(...)` dela, em `ITEMS`. Conjuntos: `SETS`; nome e conjunto de cada tipo: `KINDS`.
- Modelos: `tools/outfits/characterNN_tipo.py`, uma por skin, com as peças comuns em `tools/outfits/common.py`. As 8 antigas continuam em `tools/build_skins.py`.
