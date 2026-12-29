# Atualização 02

Registro das fases. Cada uma só entra aqui depois de testada.

| Fase | Conteúdo | Situação |
|---|---|---|
| A | Lobby e navegação | pronta |
| B | Amizades, convites e equipes | pronta |
| C | Novos modos | pronta |
| D | Três arenas | pronta |
| E | Loja, inventário e personalização | pronta |
| F | Perfil e estatísticas | pronta |
| G | Gráficos e controles no celular | pronta |
| H | Integração, testes e otimização | pronta |

## Fase A

**Funciona de verdade**
- Lobby 3D com o personagem escolhido, animação parada, câmera que se ajusta ao espaço livre, giro ao arrastar e troca por setas, teclado ou cartas.
- Oito seções: Jogar, Personagens, Loja, Personalização, Amigos, Equipe, Perfil e Configurações.
- Conta sem senha: identificador único, nome e personagem gravados no servidor. O navegador guarda um segredo e o servidor só o resumo dele.
- Indicador de conexão com tempo de resposta, pessoas conectadas e pessoas em partida, com reconexão automática.
- Convite por endereço (`?sala=123456`) para salas com código.
- Avisos, tela de conexão com cancelamento e textos para lista vazia e erro.

**Tem tela, mas depende de fases seguintes** (a própria tela avisa)
- Loja e Personalização: prontas na fase E.

**Decisões**
- A conexão do lobby é separada da conexão da partida e fica aberta por trás dela, para os convites da fase B chegarem em qualquer tela.
- O protocolo só ganhou mensagens. Um cliente antigo, sem conta, continua entrando em partidas.
- `server/store.js` grava em arquivo e tem uma interface pequena, para trocar por banco de dados sem mexer em quem usa.

## Personagens 05 a 08

Pedidos entre as fases A e B. Cada um tem modelo feito a partir da folha de referência, retrato, animações, sons, ícones, efeitos e bots próprios.

| Personagem | Função | Vida | Ataque | Habilidades |
|---|---|---|---|---|
| 05 | Estrategista | 700 | cortes de lâmina; o terceiro solta uma lua de energia | Passo de Retorno, Véu Guardião, Mão do Além, **Guardião Desperto** |
| 06 | Duelista | 700 | haste longa; a ponta fere mais | Salto com Haste, Giro Cortante, Lâmina de Ida e Volta, **Arsenal Completo** |
| 07 | Estrategista | 500 | ondas de som que se abrem | Passo Mudo, Ordem: Parem, Ordem: Avante, **Grito Absoluto** |
| 08 | Vanguarda | 1000 | patadas largas | Rolamento, Couraça, Arremesso, **Forma Colossal** |

**O que mudou por baixo**
- Mecânicas novas na simulação: retorno ao ponto de partida, escudo em área, gancho, espírito que luta ao lado, arma que rebate projéteis, lâmina que volta, chuva de armas, silêncio, camuflagem, aceleração de aliados, dano guardado e devolvido, arremesso e golpes que tremem o chão.
- `PROTOCOL` subiu para 3: quem estiver com a página antiga aberta é avisado para recarregar.
- A abertura baixa só o personagem escolhido; os outros chegam em seguida.
- A escolha de personagem comportava oito cartas em todos os tamanhos de tela testados.

## Fase B

**Funciona de verdade**
- Procurar por nome completo (sem diferenciar acento e maiúscula) ou por identificador; mandar, aceitar, recusar e cancelar pedidos; desfazer amizade com confirmação. Tudo gravado na conta.
- Situação de cada amigo, atualizada na hora: no lobby, treinando, em partida ou offline com a última visita.
- Equipe de até 4 pessoas: convidar amigos, cancelar convite, aceitar, recusar, sair, tirar alguém, passar a liderança e permitir que amigos entrem sem convite.
- A equipe aparece em 3D em volta do seu personagem na tela inicial e em Equipe, com os nomes.
- Quem lidera começa a partida e leva quem estiver no lobby ou no treino para a mesma sala, do mesmo lado. O servidor guarda os lugares por 20 segundos. Quem sair no meio pode voltar pelo botão "Entrar na partida".
- Avisos para pedidos, convites e mudanças na equipe, e contador na barra.

**Regras**
- Amizade: até 100 por conta e 50 pedidos pendentes. Quem teve um pedido recusado espera 24 horas para repetir.
- Convite de equipe vale 10 minutos. Quem perde a conexão tem 3 minutos para voltar sem sair da equipe (`AWAY_MS` muda o prazo).
- O servidor valida tudo e limita a frequência dos pedidos. O navegador só mostra o que recebe.

**Onde fica**
- `server/social.js`: regras. `server/lobby.js`: quem está onde (`people`), escolha de sala e lado (`seat`) e lugares guardados (`hold`).
- `client/src/lobby/people.js`: peças de tela e avisos. `sections/friends.js` e `sections/team.js`: as duas seções.
- Mensagens novas: `find`, `friend`, `party` e `at` (do navegador); `social`, `found`, `note` e `go` (do servidor). `PROTOCOL` subiu para 4.

**Limites**
- As equipes ficam na memória: reiniciar o servidor desfaz todas.
- Não há bloqueio de pessoas nem conversa por texto.

## Fase C

**Funciona de verdade**
- Dominação: áreas A, B e C com conquista, disputa e pontos independentes. Vence por pontuação (150) ou por tempo (7 min), com prorrogação de até 1 minuto no empate.
- Escolta: o relicário anda com a equipe que ataca no anel, para na disputa e recua se for abandonado. Duas paradas guardam o avanço e dão mais 60 segundos. Na segunda etapa os papéis se invertem. Vence quem for mais longe ou, se as duas equipes chegarem ao fim, a mais rápida.
- Combate em Equipe: um ponto por eliminação, limite de 40, relógio de 7 minutos; no empate a próxima eliminação decide. Cair do mapa dá o ponto ao adversário.
- Treinamento: sete lições (andar, pular, atacar e cada habilidade), quatro alvos, medidor de dano e opções na pausa: recargas, suprema sempre pronta, não ser eliminado e alvos parados, andando ou atacando. Troca de personagem na hora. Roda no navegador, sem servidor.
- O modo original continua, agora como "Conquista do Altar", para não ser confundido com Dominação.
- Escolha do modo em Jogar, lembrada no aparelho. Vale para partida rápida, sala com código, equipe e partida contra bots.
- Placar, relógio, marcadores, avisos, ajuda e resultado próprios de cada modo. Empate tem resultado próprio.
- Bots com metas por modo: dividem-se entre as áreas, acompanham ou seguram o relicário e procuram oponentes. Também deixaram de recuar para fora do mapa.

**Por baixo**
- `shared/modes/`: um arquivo por modo, com o mesmo contrato. A partida só chama `init`, `start`, `step`, `onKill`, `goal` e `snapshot`.
- `client/src/modes/`: a vista de cada modo. O painel pergunta a ela o que mostrar.
- `layouts` em cada mapa: áreas, percurso e alvos. Um modo só pode ser jogado em mapa que tenha a entrada dele.
- No `join`, o campo novo `game` pede o modo; `welcome` responde com `mode`. Quem não envia `game` joga o modo original. `PROTOCOL` subiu para 5.

**Medido com partidas só de bots**

| Modo | Partidas | Vitórias da equipe 1 e da equipe 2 | Duração média |
|---|---|---|---|
| Conquista do Altar | 40 | 20 e 20 | 3 min 38 s |
| Dominação | 56 | 27 e 29 | 3 min 38 s |
| Escolta | 32 | 15 e 17 | 5 min 40 s |
| Combate em Equipe | 30 | 17 e 13 | 3 min 41 s |

**Limites**
- O relicário flutua acima dos jogadores e não serve de cobertura.
- No treinamento os alvos usam só o ataque básico.

## Fase D

**Funciona de verdade**
- Distrito Urbano: avenida com praça, duas ruas laterais, becos, galeria coberta, lojas, telhados baixos com escada e passarela.
- Complexo Industrial: galpão com dois níveis, passarelas, rampas de grade, pátio de contêineres, linha de carga e tanques.
- Centro de Treinamento: área central ampla com pódio, dois mezaninos, torres, blocos empilhados, painéis e barreiras. O Treinamento mudou para cá.
- O Santuário Suspenso continua disponível, sem alteração na forma.
- Escolha de mapa em Jogar, com imagem. Vale para partida rápida, sala com código, equipe e partida contra bots. Sem escolha, vale o recomendado para o modo.
- Carregamento independente: o lobby não baixa mapa nenhum, a partida baixa só o seu, e a memória de vídeo é devolvida ao sair.

**Por baixo**
- `shared/maps/index.js`: catálogo, mapas de cada modo (`FOR`) e carga sob demanda. O servidor carrega a forma de todos.
- `shared/maps/kit.js` e `client/src/maps/kit.js`: peças comuns para descrever e desenhar. Texturas e letreiros são desenhados no navegador, sem imagens para baixar.
- `client/src/world.js` ficou só com o que é igual em todo mapa: luz, curas, plataformas de salto e portas das bases.
- A cena é montada depois da resposta do servidor, que agora diz o mapa (`welcome.map`). No `join`, o campo novo é `map`; o servidor ignora um mapa que não serve para o modo.
- `PROTOCOL` subiu para 6. Página antiga aberta cai no Santuário Suspenso; se tentar entrar em sala de outro mapa, recebe o aviso para recarregar.
- Os bots entendem dois pisos no mesmo ponto do mapa.

**Medido com partidas só de bots**

| Modo e mapa | Partidas | Vitórias da equipe 1 e da equipe 2 | Duração média |
|---|---|---|---|
| Dominação, Distrito Urbano | 32 | 18 e 14 | 3 min 41 s |
| Escolta, Complexo Industrial | 80 | 36 e 44 | 5 min 38 s |
| Combate em Equipe, Centro de Treinamento | 28 | 13 e 15 | 4 min |

**Limites**
- Os bots usam pouco as partes altas: menos de 5% das eliminações acontecem lá.
- Janelas, vitrines e veículos são cenário: não abrem nem quebram.

## Personagens 09 e 10 (pedido entre as fases D e E)

| | Função | Vida | Ataque básico | Habilidades |
|---|---|---|---|---|
| 09 | Vanguarda | 950 | três socos de energia áspera, com chance de golpe de sorte | Dobrar a Aposta, Porta de Aço, Esferas da Casa, **Sorte Grande** |
| 10 | Estrategista | 520 | estrelas que prendem marcas no alvo (até 3) | Polo Contrário, Constelação, Atração, **Firmamento** |

**Mecânicas novas**
- Investida em dois tempos: a segunda vai mais longe e fere em dobro.
- Porta que barra projéteis inimigos, deixa passar os da própria equipe, empurra quem tenta atravessar e quebra com dano.
- Projétil que quica e fica mais forte a cada ricochete.
- Golpe de sorte: a chance sobe a cada acerto comum e volta ao início quando sai. O sorteio usa o gerador da partida, no servidor.
- Prêmio sorteado na última habilidade: Força, Ritmo ou Fortuna. É só tema: nada é apostado nem comprado.
- Linhas entre aliados que curam as pontas e ferem quem as cruza; atração de todos os marcados para um ponto; campo móvel que afasta e marca.

**Por baixo**
- Entidades novas: `shutter`, `link` e `dome`. A foto do mundo ganhou um campo opcional, a lista de quem está ligado. `PROTOCOL` subiu para 7.
- As cartas cabem em uma fila de dez ou em duas de cinco, conforme a tela.
- Os nomes são Hakari (09) e Kirara (10), definidos só em `shared/characters/names.js`.

**Medido com 168 partidas só de bots:** o 09 venceu 42% das partidas em que esteve e o 10, 57%. Os outros oito ficaram entre 39% e 59%.

## Fase E

**Funciona de verdade**
- Loja com cinco categorias, filtros por tipo e por situação, página de cada item e demonstração 3D no personagem escolhido. Tudo é gratuito: não há preço, moeda nem pagamento em lugar nenhum do código.
- Vinte itens para pegar: 4 pegadas, 3 chegadas, 3 eliminações, 3 apresentações, 4 gestos e 3 miras. Efeitos usam as cores de cada personagem; animações usam o esqueleto que todos já têm.
- Personalização por personagem, com oito espaços. A mira vale para todos de uma vez.
- Inventário gravado na conta. O servidor confere cada pedido: se o item existe, se é gratuito, se está no inventário e se serve no espaço.
- Os outros jogadores veem pegadas, chegada, eliminação, gesto e apresentação, na partida e na equipe do lobby.
- Gesto durante a partida: tecla G ou botão no toque. Tem intervalo de 1,5 s e não sai durante uma habilidade, atordoado ou eliminado.
- As pegadas eram rastros chamativos (brasas, pétalas, fita de luz e tinta). A pedido, viraram marcas pequenas e translúcidas no chão, uma por passo, que somem em cerca de dois segundos.
- Pegadas somem com camuflagem ou mergulho na sombra, para não denunciar quem se escondeu.

**Conteúdo futuro** (a própria tela avisa)
- Acessórios: dependem de modelos que ainda não foram fornecidos.

**Decisões**
- As regras de inventário ficam em `shared/cosmetics.js` e rodam no servidor. A versão de teste, sem servidor, usa as mesmas regras e salva no aparelho.
- Item com `by: 'reward'` aparece na Loja, mas ela não o entrega. Quem entrega é o servidor, quando a meta do item é cumprida (ver Fase F).
- `PROTOCOL` continua em 7: só entraram mensagens novas (`bag`, `gesture`) e um campo opcional na lista de jogadores (`l`). Página aberta antes da atualização continua jogando.
- Item retirado do catálogo deixa de aparecer sem estragar a conta. Contas antigas começam com o inventário vazio.
- Bots não usam cosméticos.
- As imagens do catálogo são quadros do próprio jogo, gerados por `tools/capturas.mjs`.

## Fase F

**Funciona de verdade**
- Perfil com nome, identificador, ícone, moldura, cartão, título, números e as últimas 20 partidas.
- Números: partidas, vitórias, derrotas, empates, saídas antes do fim, eliminações, mortes, assistências, dano, cura em aliados, tempo no objetivo, tempo de jogo e personagens mais usados.
- Quem registra é o servidor, a partir da partida que ele mesmo simulou. O navegador não consegue mandar números.
- 35 peças de perfil: 9 ícones, 6 molduras, 7 cartões e 13 títulos. 13 são grátis na Loja; as outras 22 são recompensas, com a meta e o progresso na tela.
- Recompensa chega no fim da partida, com aviso, sem recarregar.
- Perfil de outras pessoas: tocar no nome em Amigos, Equipe ou no resultado da busca. A vitrine mostra o personagem e a skin da pessoa.
- Privacidade: cada conta escolhe quem vê números e partidas (todo mundo, só amigos, ninguém). Nome, identificador, personagem e cartão são sempre públicos.

**Como conta**
- Só partidas online. Treino e partidas contra bots rodam no aparelho e o servidor não teria como conferir.
- Partida online com bots completando os times conta, e o histórico diz com quantas pessoas ela foi.
- Menos de 30 segundos em jogo não entra. Sair antes do fim soma os números, mas não é vitória nem derrota.
- Desligar ou reiniciar o servidor no meio de uma partida não registra nada.
- Na versão sem servidor contam as partidas contra bots, guardadas só no aparelho.

**Depende de fora**
- Os números começam em zero: partidas antigas não foram guardadas.
- Tudo fica em `data/accounts.json`. Se a hospedagem apagar essa pasta num reenvio, contas e números se perdem.

**Por baixo**
- `shared/record.js`: soma, metas e entrega, iguais no servidor e no navegador. `Match.report()` faz o resumo. `client/src/cosmetics/badges.js` desenha as peças.
- Mensagens novas, sem mudar `PROTOCOL`: `profile` (pedido e resposta) e `earned`. Contas antigas funcionam sem conversão.

## Fase G

**Funciona de verdade: gráficos** (Configurações > Gráficos, no lobby e na pausa)
- Cinco predefinições (Muito baixo, Baixo, Médio, Alto, Muito alto) e cada opção em separado. Mexer em uma vira "Personalizada". Tudo muda na hora, até no meio da partida, e fica salvo no aparelho.
- Resolução: de 25% a 100% da tela, com o tamanho real em pixels ao lado. As predefinições se ajustam à tela de cada aparelho.
- Sombras: desligadas ou mapas de 1024, 2048 e 4096, com alcance crescente.
- Distância de renderização: a câmera corta em 115 m, 170 m ou no fim do mapa. O menor alcance ainda cobre a arena inteira. O cenário distante é dividido em fatias, e a câmera pula as que não vê.
- Texturas: limite de 512, 1024 ou o original. As dos personagens têm 2048 x 2560; em "Médias" ocupam seis vezes menos memória de vídeo.
- Partículas: 35%, 65% ou todas, nos golpes, nas pétalas e no ar do mapa.
- Pós-processamento: brilho nas luzes; no nível seguinte, também cor e vinheta. A força do brilho é de cada mapa (`glow`).
- Iluminação: só a do mapa, com contraluz nos personagens, ou com golpes que iluminam o que está em volta.
- Reflexos: foto do mapa nas superfícies lisas ou, no nível seguinte, o chão espelhando a cena e os personagens.
- Suavização: FXAA, MSAA 2x ou 4x. O 2x some da lista quando a placa não oferece.
- Resolução automática: baixa quando os quadros atrasam e volta quando sobra. Se baixar não adianta (modo de pouca energia, que trava em 30), devolve a imagem inteira.
- Contador de FPS opcional.

**Funciona de verdade: celular**
- Editor de controles (Configurações > Controles > Editar botões na tela): arrastar, tamanho, opacidade, um botão ou todos. Usa os próprios botões da partida.
- Três configurações para guardar, cada uma com posições próprias para a tela deitada e em pé. Restaurar um botão ou tudo.
- Direcional levado para a direita troca os lados de andar e mirar.
- Layout em pé refeito: antes a suprema cobria o direcional em telas estreitas. Nenhum controle padrão se sobrepõe, de 320 pontos de largura para cima (há teste).
- Configurações em abas, com o botão Pronto sempre à vista.

**Logo**
- Ícone do atalho no iPhone, no Android (com versão para recorte redondo), na aba do navegador e na tela de carregamento. Arquivos em `client/assets/logo/`, lista em `client/app.webmanifest`.

**Depende de fora**
- O ícone no atalho vale para o endereço do jogo hospedado. No artefato quem define o ícone é o site que mostra a página.
- O iPhone costuma separar os dados do atalho dos dados do Safari: o atalho pode começar com uma conta nova.
- Os testes foram em navegador com toque simulado e placa de vídeo por software. Falta medir quadros em aparelhos reais.

**Por baixo**
- `client/src/graphics/`: `levels.js` (opções e resolução automática), `screen.js` (desenho do quadro), `textures.js`, `reflections.js`, `lamps.js`. `client/src/touch/`: `layout.js` e `editor.js`.
- Uma cena acompanha as opções com `graphics(g)` e `screen.join(cena)`. A opção antiga `quality` é convertida na primeira abertura.
- Servidor, protocolo e simulação não mudaram: cada pessoa escolhe a própria qualidade e joga com qualquer outra.

## Fase H

**Integração**
- Quem cai volta. Rede perdida, tela bloqueada ou página recarregada: o lugar fica guardado por 60 segundos, um bot joga enquanto isso e o placar mostra "reconectando". O jogo tenta voltar sozinho; depois de recarregar, o lobby oferece "Voltar".
- Uma conta joga uma partida por vez. Abrir em outra janela leva a partida junto, no mesmo personagem.
- Um erro em uma sala fecha só aquela sala, sem mexer na honra de ninguém. Antes derrubaria o servidor inteiro.
- Página aberta antes desta versão recebe o aviso para recarregar (`PROTOCOL` 8). Contas antigas entram com nome, amigos, números e itens; a honra começa em zero.

**Otimização**
- Um relógio só para todas as salas. Com 20 salas, 90 conexões e os lugares restantes com bots, o servidor passou de 52% para 41% de um núcleo na máquina de teste, com 20 atualizações por segundo para todos, cerca de 28 KB/s por pessoa e 115 MB de memória.
- Durante o carregamento o cenário não é desenhado, e as outras artes são baixadas depois que o lobby abre.

**Conferido**
- Mais de 100 partidas inteiras simuladas, em todos os modos e mapas, com entradas e quedas no meio: todas terminaram e nenhuma gerou valor inválido.
- Duas pessoas em navegadores de verdade, uma no celular em pé e outra no computador: amizade, convite, equipe, mesmo lado, fim da partida, honra e moedas.
- Conexão cortada no meio da partida e retomada no mesmo lugar.

**Falta fora daqui**: aparelhos reais, Safari e o próprio Square Cloud.

## Telas de carregamento
- Três artes, sorteadas sem repetir a última, na abertura e ao entrar em partida. A barra acompanha etapas reais (conexão, mapa, cena). Cada arte tem o ponto de corte próprio para a tela em pé.
- Arquivos em `client/assets/loading/`, código em `client/src/loading.js`; a primeira sai de `client/index.html`.

## Honra, moedas e personagens
- Começam liberados: personagens 01 a 04. Os outros se compram ou se escolhem no Caminho da honra. No treino dá para testar todos.
- **Honra**: vitória +20, e mais 2 a cada vitória seguida (20, 22, 24...). Derrota -10 e zera a sequência. Nunca fica abaixo de zero.
- **Caminho da honra**: a cada 500, um personagem à escolha; a cada 100 no meio do caminho, 300 moedas. Vale a maior honra já alcançada, então perder não fecha o que abriu.
- **Moedas**: 100 por vitória, 70 por empate, 40 por derrota, mais até 60 pelo desempenho. Personagem custa 15.000.
- Decisões tomadas aqui, fáceis de mudar em `shared/honor.js`: empate não mexe na honra; sair antes do fim conta como derrota; partida em que se jogou menos de 30 segundos não conta; vitória sem nenhuma ação não rende; sala com código é amistosa e não vale honra nem moedas.
- No jogo hospedado só o servidor soma, vende e entrega. A versão sem servidor usa as mesmas regras com as partidas contra bots, guardadas no aparelho.

## Pedido à parte: trava de mira no celular

- Quando a mira passa a até 4,5° do corpo de um inimigo visível, ela gruda nele e a câmera o acompanha. Quatro cantos vermelhos aparecem em volta da mira.
- O arrasto continua valendo, a 42% do normal. Passando de 8° do corpo, solta. Também solta quando o alvo cai, se esconde por 0,4 s, usa teleporte ou sai do alcance.
- O ataque básico sai para onde o alvo vai estar, contando a velocidade do disparo e o atraso da rede. Mudar de direção ainda desvia.
- Não gruda através de parede, em quem está camuflado nem em quem está na própria base. O servidor continua decidindo todos os acertos.
- Configurações: ligar ou desligar, força de 50% a 200% e o disparo automático, separados. Teclado e mouse não usam.
- Arquivos: `client/src/aimlock.js` (novo), `client/src/game.js`, `client/src/input.js`, `client/src/settings-form.js`, `client/src/ui.js`, `tests/aimlock.test.mjs`.

## Oito skins (pedido entre as fases E e F)

| Skin | Arquivo em `client/assets/skins/` |
|---|---|
| Gojou Casual e Gojou Combatente | `character01.casual`, `character01.fighter` |
| Yuuji Casual | `character02.casual` |
| Megumi Casual | `character03.casual` |
| Nobara Casual | `character04.casual` |
| Hakari Casual e Hakari Combatente | `character09.casual`, `character09.fighter` |
| Kirara Casual | `character10.casual` |

- Cada uma é um modelo próprio, feito e pintado a partir da folha de quatro vistas enviada, por `tools/build_skins.py`. O esqueleto é o mesmo, então animações, armas na mão e efeitos não mudaram.
- Eram gratuitas quando saíram; hoje custam diamantes, e quem já tinha não paga (`docs/SKINS-RARIDADES-E-CONJUNTOS.md`). Ficam na conta e só servem no próprio personagem. Não mudam vida, dano, velocidade nem a área que recebe tiros.
- Aparecem na Loja, na Personalização, no lobby, na equipe, na partida para todos os jogadores e nos retratos do placar e dos avisos de eliminação.
- Cada skin só é baixada quando alguém a usa ou a abre na Loja (de 0,9 a 1,8 MB). Enquanto baixa na partida, o personagem aparece com o visual original. Se não chegar, continua com ele.
- `PROTOCOL` continua em 7. Página aberta antes da atualização mostra o visual original.
- `tools/build_characters.py` foi dividido em peças reaproveitáveis. Os dez modelos originais saem iguais, byte a byte.
