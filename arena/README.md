# Arena

Hero shooter 3D multiplayer, 4 contra 4, no navegador. Projeto de fã independente e gratuito: não há loja, pagamento nem anúncio.

## Rodar

```bash
cd arena
npm install
npm start          # http://localhost:8090
npm test
```

A porta muda com `PORT=80 npm start`. O mesmo processo serve o jogo e as partidas (WebSocket em `/ws`). O treino contra bots roda inteiro no navegador, mas os arquivos precisam vir de um servidor: abrir o `index.html` direto do disco não funciona.

## Controles

| Ação | Teclado e mouse | Toque |
|---|---|---|
| Andar | WASD | arrastar no lado esquerdo |
| Mirar | mouse | arrastar no lado direito |
| Ataque básico | clique | botão vermelho (arraste para mirar) |
| Pular | Espaço | botão de seta |
| Habilidades 1, 2 e 3 | Shift, E, F (ou botão direito) | botões em arco |
| Suprema | Q | botão maior do arco |
| Trocar personagem | H | menu de pausa |
| Placar / pausa | Tab / Esc | botões no canto |

No toque, o ataque básico dispara sozinho quando há um inimigo visível na mira e ao alcance. Dá para desligar nas configurações.

## Lobby

O jogo abre no lobby, com as seções Jogar, Personagens, Loja, Personalização, Amigos, Equipe, Perfil e Configurações. O que cada uma já faz está em `docs/ATUALIZACAO-02.md`.

Na primeira visita o servidor cria uma conta com identificador único, sem senha. Ela fica ligada ao navegador: limpar os dados do site ou trocar de aparelho cria outra.

Para incluir uma seção, crie um arquivo em `client/src/lobby/sections/` com `id`, `label`, `icon`, `title`, `rig` e `render(app, lobby)` e registre em `SECTIONS`, em `client/src/lobby/lobby.js`.

**Amigos e equipe**: procure pelo nome completo ou pelo identificador e mande um pedido. Só amigos podem ser chamados para a equipe, de até 4 pessoas. Quem lidera começa a partida, e quem estiver no lobby ou no treino vai junto, do mesmo lado.

## Modo de jogo

"Domínio": conquiste o altar no centro. Enquanto ele é da sua equipe, a pontuação sobe; vence quem chega a 100. Bots completam as vagas.

## Onde fica cada coisa

```
shared/     regras do jogo, iguais no servidor e no navegador
  characters/   um arquivo por personagem: atributos, ataque e 4 habilidades
  sim/          partida, comportamentos das habilidades, bots
  maps/         mapa (metade descrita, metade espelhada)
  cosmetics.js  catálogo de cosméticos
  config.js     tempos, pontuação, tamanho das equipes
server/     HTTP + WebSocket, salas, validação, contas (accounts.js), amizades e equipes (social.js) e gravação (store.js)
data/       contas dos jogadores, criada pelo servidor (fora do git e do zip)
client/     cena 3D, animações, efeitos, sons, interface
  src/lobby/    lobby: cenário, navegação e uma seção por arquivo
  src/net/      ligação permanente com o servidor
  assets/characters/   modelos .glb e retratos
tools/      gerador dos modelos a partir das imagens de referência
tests/      simulação, rede e conteúdo
```

O servidor decide tudo (posição, acerto, dano, recarga). O navegador só envia comandos e prevê o próprio movimento.

## Mudanças comuns

**Mudar o nome de um personagem**: edite `shared/characters/names.js`, o único arquivo com os nomes. Quem não estiver lá aparece como "Personagem 0X". Os identificadores internos não mudam.

**Ajustar uma habilidade**: edite os números no mesmo arquivo (`damage`, `cooldown`, `radius`, `range`...). `name`, `desc` e `icon` também saem dali.

**Trocar uma habilidade**: mude o `behavior` para outro que exista em `shared/sim/behaviors.js` ou, para movimento, em `MOBILITY` de `shared/physics.js`. Som e animação ficam em `client/src/audio.js` e `animations/character0X.js`. Os efeitos dos personagens 01 a 04 estão em `fx.js`; os dos demais, em `effects/character0X.js`. Armas que aparecem na mão durante o golpe estão em `props.js`. A quarta habilidade é sempre a suprema.

**Usar um modelo 3D próprio**: substitua `client/assets/characters/character0X.glb`. O arquivo precisa ter uma única malha com pele, olhar para +Z, medir cerca de 1,8 m e trazer estes 17 ossos sem rotação na pose de descanso: `hips spine chest neck head` e, para `L` e `R`, `upperArm lowerArm hand upperLeg lowerLeg foot`. Com outro esqueleto, ajuste `BONES` em `client/src/animator.js`.

**Adicionar um personagem**: crie a definição e registre em `shared/characters/index.js`; crie as animações e registre em `client/src/animations/index.js`; acrescente sons em `audio.js`, ícones em `icons.js` e um arquivo em `effects/`, registrado em `effects/index.js`. `npm test` acusa o que faltar, menos os efeitos.

**Refazer os modelos**: `pip install numpy pillow scipy` e `python3 tools/build_characters.py`. As imagens estão em `tools/reference/`.

## Hospedar na Square Cloud

`bash tools/pacote.sh` cria `dist/arena-squarecloud.zip` e `dist/artefato/` (só treino, para a página de teste). No painel, crie uma aplicação nova e envie o zip. A porta vem da plataforma e as dependências são instaladas lá. O endereço sai de `SUBDOMAIN` em `squarecloud.app`; se já estiver em uso, troque e gere o zip de novo.

**Contas dos jogadores**: ficam em `data/accounts.json`, dentro da aplicação (`DATA_DIR` muda a pasta). Antes de enviar uma versão nova, baixe essa pasta pelo gerenciador de arquivos do painel e confira depois se ela continua lá. Apagar a aplicação apaga as contas.

## Limites conhecidos

- Os oito modelos foram reconstruídos a partir das imagens de referência, porque não havia arquivos 3D. As mãos são simples e o rosto não tem animação.
- Os tiros não compensam o atraso da rede: com ping alto é preciso mirar à frente do alvo.
- As salas ficam na memória do servidor; reiniciar encerra as partidas e desfaz as equipes. As amizades ficam.
- Os bots eliminam menos com os personagens 05, 06 e 07 do que com os outros.
- A camuflagem do personagem 07 é feita na tela: o servidor continua enviando a posição dele a todos.
- Na Forma Colossal, o personagem 08 cresce só na aparência; a área que recebe tiros continua a mesma.
