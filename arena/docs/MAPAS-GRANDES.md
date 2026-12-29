# Mapas grandes

Os quatro mapas foram refeitos do zero, com cerca de 236 x 124 m (antes, 110 x 50 m). Todos servem para os seis modos, na partida rápida, em sala com código, contra bots e na Ranqueada.

## De onde veio o desenho

A referência foi a estrutura dos mapas do Marvel Rivals, sem copiar nenhum deles:

- um caminho principal e um flanco de cada lado, ligados por passagens;
- lugares altos que olham para os objetivos, sempre com mais de uma subida;
- prédios em que se entra, com portas, janelas, andares e telhado;
- uma passagem por baixo do centro;
- pontos apertados antes de cada objetivo e curas longe do caminho principal.

Não há medidas oficiais dos mapas de lá. O tamanho daqui saiu do tempo de caminhada.

## O que tem em cada um

| Mapa | Norte | Centro | Sul | Por baixo |
|---|---|---|---|---|
| Santuário Suspenso | mosteiro e santuário | jardim e altar | vila | gruta |
| Distrito Urbano | rua do comércio, garagem, hotel | avenida e praça | mercado e escritórios | metrô |
| Complexo Industrial | pátio de contêineres e guindaste | usina, entre oficina e administração | canal | galeria de serviço |
| Centro de Treinamento | pista de obstáculos e ginásio | arena com arquibancadas | piscina, simulação e vestiários | corredor técnico |

Isso vale para a equipe da esquerda. O outro lado é o mesmo mapa girado meia-volta, então as duas equipes têm o mesmo caminho.

O nome do lugar aparece no alto da tela ao entrar nele (`places`, no arquivo do mapa).

## O que mudou nas regras

- **Corrida ao sair da base**: 1,4 vez a velocidade por até 9 s, até atacar ou levar dano (`sprint`, em `shared/config.js`). Compensa a distância.
- **Tempos e metas** de cada modo foram ajustados à distância; estão em `RULES`, em `shared/modes/`.
- **Última Equipe**: a barreira começa em 134 m e fecha até 9 m.
- `PROTOCOL` subiu para 14: página antiga aberta recebe o aviso para recarregar.

## Como funciona por dentro

- `shared/maps/kit.js` tem as peças: `house` (paredes, portas, janelas, andares e escadas), `bridge`, `slab` e `dig` (piso com furos e escavação), `ramp` e `rampZ`. O mapa descreve só a metade da equipe 0.
- `shared/physics.js` guarda os sólidos em quadrados de 6 m; cada colisão olha só os que estão perto.
- `shared/sim/nav.js` monta sozinho a malha por onde os bots andam, a partir da forma do mapa.
- `client/src/maps/kit.js` separa o cenário em quadrados de 60 m, para a placa de vídeo pular o que está fora da câmera.

## Conferência

Duas partidas de bots em cada um dos 24 pares de modo e mapa: todas terminaram, os bots ficaram parados sem motivo em no máximo 0,5% do tempo e as vitórias se dividiram entre os lados. No Santuário, eles ainda caem de 2 a 19 vezes por partida.
