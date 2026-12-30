# Cena de MVP

No fim de toda partida aparece um filme curto de quem jogou melhor, antes do placar. Cada um dos 41 personagens tem a sua cena, com cenário, luz, câmera e história próprios. Não há cena repetida nem genérica.

## O que veio do estudo do Marvel Rivals

O que faz a apresentação de lá funcionar, e como ficou aqui:

| Lá | Aqui |
|---|---|
| O destaque vai para quem mais contribuiu na equipe vencedora, não só para quem abateu mais | `shared/mvp.js` soma dano, cura, abates, assistências, objetivo e mortes |
| Cada herói tem uma cena própria, que serve para qualquer traje | Uma cena por personagem, com a skin que a pessoa estava usando |
| Uma história curta, em um lugar que tem a ver com o herói | Nanami bate o ponto às 18:00, Junpei vê o cinema virar mar, Yaga termina um boneco e a prateleira pula |
| Termina parada, como página de gibi | O quadro final congela, ganha tinta e retícula, e o nome bate na tela |
| Impacto em preto e branco e animação menos fluida de propósito | Quadros de impacto em duas cores e movimentos com menos quadros em algumas cenas |
| Primeiro o destaque, depois o placar | Vitória ou derrota, cena, placar |

As cenas são originais: a referência foi a linguagem, não os desenhos.

## Na partida

1. O resultado aparece grande por 1,9 s enquanto a cena carrega.
2. A cena dura de 6 a 7 s e o quadro final fica 3,6 s, com o nome de quem jogou e os três números que mais pesaram.
3. O placar abre, com a marca MVP na linha da pessoa.

**Pular**: botão no canto, Espaço, Enter ou Esc. Só vale para quem apertou. O teclado fica 0,8 s sem responder, para ninguém pular sem querer.

O fim da partida passou de 12 para 22 s (24 s na Ranqueada), para sobrar tempo de ler o placar. No treino não há MVP. Se o modelo ou a cena não carregar em 5 s, o placar abre direto. Quem volta para uma partida que já acabou também vai direto ao placar.

**No lobby**: Personagens, botão "Ver cena de MVP". Funciona também com personagem bloqueado.

## Quem ganha

| Conta | Vale |
|---|---|
| Ponto de dano | 1 |
| Ponto de cura | 2,8 |
| Abate | 130 |
| Assistência | 80 |
| Segundo no objetivo | 30 |
| Morte | −80 |

Quem é da linha de frente (vanguarda) ganha 12% a mais, porque o dano que segura não aparece no placar. Só concorre a equipe vencedora; no empate, todo mundo. Em partidas de bots, com esses pesos, cada função levou o MVP em proporção parecida.

## As cenas

| Personagem | Cena | O que acontece |
|---|---|---|
| Gojou | O Infinito | Maldições saltam nele e param no ar. Ele levanta a venda, junta o azul e o vermelho, e o roxo apaga tudo. |
| Yuuji | Faísca Negra | Corre na direção de uma maldição enorme, desvia por baixo e acerta o soco com a energia no mesmo instante. |
| Megumi | Fundo das Sombras | Um sinal de mão diante da lua, a sombra engole o chão, as feras saem dela e o colosso se levanta atrás. |
| Nobara | Boneca de Palha | Quatro pregos para o alto, uma martelada só, e a maldição paga pela boneca. |
| Yuuta | Rainha das Maldições | Ele ajoelha diante da lua, ela abre os braços atrás, e os dois cortam juntos. |
| Maki | Mil Armas | No bambuzal, a lança gira uma vez e o bosque inteiro escorrega em diagonal. |
| Toge | Uma Palavra | Neve, silêncio, o zíper desce, e basta uma palavra. Depois, o lanche. |
| Panda | Panda Também Bate | O lanche é interrompido, e quem interrompeu conhece o gorila. |
| Hakari | Sorte Grande | Três setes, a música toca, e ele dança dentro da máquina. |
| Kirara | Constelação | Toca o ar e nascem estrelas; liga uma à outra, e quem estava longe vem voando para o ponto marcado. |
| Choso | O Irmão Mais Velho | Sobre um lago vermelho, nove gotas o rodeiam como irmãos. Ele as une em uma agulha só. |
| Todo | Melhor Amigo | Cada palma troca o lugar de alguém. A última troca põe a maldição na frente do punho, e o palco vira show. |
| Utahime | Dança dos Cem Passos | Portais acesos, leque, passos lentos, e o sino que responde ao último giro. |
| Gakuganji | Solo Final | Luzes apagadas, a plateia no escuro, e um diretor de respeito esmerilhando a guitarra. |
| Mahito | A Forma da Alma | Numa estação vazia, ele estica a mão por brincadeira, o corpo se refaz, e o chão se enche de almas. |
| Jogo | Meteoro | A cabeça ferve, a cratera responde, e o céu cai em cima de tudo. |
| Hanami | A Voz da Floresta | Um toque na terra seca, e o deserto cinza vira campo florido. |
| Dagon | Horizonte | Medita sobre um mar parado. O cardume sobe em volta, e a onda se levanta atrás como uma parede. |
| Mei Mei | Lance Mais Alto | Chuva de ouro, os corvos chegam, a conta fecha. Ela senta no trono e o contador ainda está subindo. |
| Sukuna | Altar Cortante | Um trono de ossos, um dedo erguido, e o mundo cai em fatias. A flecha termina o assunto. |
| Naoya | Vinte e Quatro Quadros | A cena roda em passos, como desenho à mão. Quem errou um quadro virou lâmina de filme, e quebra. |
| Uraume | Jardim Congelado | Patina em silêncio sobre o lago, um sopro na palma, e o inverno floresce inteiro. |
| Larue | Ninguém Fica Para Trás | Cortina, holofote, beijo jogado, e até as maldições da plateia se apaixonam. |
| Ishigori | Descarga Total | Um pente no cabelo, o deserto inteiro na frente, e um disparo que abre o céu em dois. |
| Higuruma | Culpado | A corte se levanta do nada, a balança pende, e a sentença cai do teto. |
| Yuki | Colapso | Chega de moto rasgando a noite, apresenta a companheira redonda, e pesa o mundo inteiro num ponto só. |
| Uro | Quebrar o Horizonte | Caminha de cabeça para baixo no próprio céu, dobra o azul como pano e o parte com um golpe. |
| Toji | O Assassino Invisível | Chuva, um beco, um relâmpago, e ele já está atrás de você. |
| Junpei | Cinema Vazio | Uma sessão só para ele. A tela transborda, a sala vira mar, e a medusa abre como um abajur. |
| Mechamaru | Armadura Absoluta | Um boneco parado no hangar. As peças vêm voando, encaixam uma a uma, e os olhos acendem. |
| Kashimo | Corpo de Raio | Planta o bastão no olho da tempestade e deixa o céu escolher. O céu escolhe ele. |
| Yaga | Exército de Pelúcia | Costura à luz de uma lâmpada, dá o último nó, e a prateleira inteira pula no chão. |
| Mai | Última Bala | Três tiros para as máscaras, um tambor vazio, e a sexta que ela mesma cria. |
| Miwa | Um Corte, Um Passo | Lua cheia, uma pétala que cai devagar, e um saque que só se vê depois. |
| Nanami | Hora Extra | O relógio marca seis em ponto. Afrouxa a gravata, mede sete por três, e derruba o prédio. |
| Miguel | Ritmo da Meia-Noite | Roda de capoeira no pôr do sol da savana. O corpo dança, a corda canta. |
| Momo | Entrega ao Luar | Rasante sobre os telhados, um parafuso entre as nuvens, e a silhueta na frente da lua. |
| Reggie | Pague no Caixa | Confere a compra, dá o troco, e entrega a mercadoria toda de uma vez, do céu. |
| Hazenoki | Troco em Pólvora | Arranca um dente sorrindo, joga pra trás, e o cais inteiro vira fogo de artifício. |
| Geto | Fim da Procissão | A escadaria do templo se enche de olhos. O dragão se enrola, e tudo vira uma espiral. |
| Hana | Escada de Jacó | Uma catedral feita de nuvens. As asas se abrem em silêncio, e a luz desce por todos os lados. |

## Como fazer ou mudar uma cena

Uma cena é um arquivo em `client/src/mvp/scenes/characterNN.js`. O palco (`client/src/mvp/stage.js`) cuida do resto.

| Campo | O que é |
|---|---|
| `title`, `time` | Nome da cena e segundos até congelar |
| `sky`, `paint` | Três cores do céu e as camadas por cima: nuvens, sol ou lua, raios, pinceladas, estrelas (`sky.js`) |
| `floor`, `fog`, `light`, `shade`, `bloom` | Chão, neblina, luzes, cor da tinta e brilho |
| `body` | Poses no tempo: `[[t, pose]]`. As prontas estão em `poses.js` |
| `path` | Por onde o corpo anda: `[[t, x, y, z, giro, tombo, inclinação, 'curva']]` |
| `shots` | Planos da câmera: de `p` até `q`, olhando de `l` até `m`, lente `f`, inclinação `r` |
| `build(S)` | Monta o cenário e o que se mexe nele (`S.tick`). As peças prontas estão em `kit.js` |
| `beats` | O que acontece em cada momento: som, impacto, clarão, tremor, golpe |
| `type` | Cores do nome no quadro final |

O personagem olha para +z e o quadro final fica melhor com a câmera em +z, um pouco à esquerda: o nome ocupa o alto, à esquerda. No celular em pé o palco abre a lente e centraliza o nome sozinho.

Quem pede menos movimento no aparelho, ou desliga o tremor nas configurações, vê a mesma cena sem tremor, sem quadros de impacto e com clarões fracos.

`tests/mvp.test.mjs` roda as 41 cenas inteiras, confere ossos, planos e tempos, e a escolha do MVP.
