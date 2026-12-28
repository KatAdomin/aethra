# Atualização 02

Registro das fases. Cada uma só entra aqui depois de testada.

| Fase | Conteúdo | Situação |
|---|---|---|
| A | Lobby e navegação | pronta |
| B | Amizades, convites e equipes | pronta |
| C | Novos modos | a fazer |
| D | Três arenas | a fazer |
| E | Loja, inventário e personalização | a fazer |
| F | Perfil e estatísticas | a fazer |
| G | Gráficos e controles no celular | a fazer |
| H | Integração, testes e otimização | a fazer |

## Fase A

**Funciona de verdade**
- Lobby 3D com o personagem escolhido, animação parada, câmera que se ajusta ao espaço livre, giro ao arrastar e troca por setas, teclado ou cartas.
- Oito seções: Jogar, Personagens, Loja, Personalização, Amigos, Equipe, Perfil e Configurações.
- Conta sem senha: identificador único, nome e personagem gravados no servidor. O navegador guarda um segredo e o servidor só o resumo dele.
- Indicador de conexão com tempo de resposta, pessoas conectadas e pessoas em partida, com reconexão automática.
- Convite por endereço (`?sala=123456`) para salas com código.
- Avisos, tela de conexão com cancelamento e textos para lista vazia e erro.

**Tem tela, mas depende de fases seguintes** (a própria tela avisa)
- Loja e Personalização: só as aparências originais, uma por personagem. Itens novos dependem de modelos que ainda não foram fornecidos (E).
- Perfil: estatísticas e histórico (F).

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
- A escolha de personagem comporta oito cartas em todos os tamanhos de tela testados.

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
