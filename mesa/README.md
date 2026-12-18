# 🎲 Mesa de RPG

Mesa virtual leve para jogar RPG com os amigos, cada um na sua casa. Ela é independente do Aethra: tem servidor
e página próprios, nesta pasta.

- O **mestre** cria a sala e passa o **código** (ou o link) para os jogadores.
- **Dados** de d4 a d100 com fórmulas, e todos veem o resultado na hora. Também dá para fazer uma **rolagem secreta**.
- **Fichas personalizáveis:** o mestre escolhe um sistema pronto ou monta a ficha do zero, muda qualquer campo e
  **entrega** a ficha para um jogador.
- **Mapas:** o mestre envia imagens, escolhe qual os jogadores veem e ajusta a grade.
- **Tokens:** o jogador coloca uma imagem na ficha e ela vira o token no mapa. Ele só move o token se o mestre deixar.
- **Dados 3D com física:** os dados rolam pela mesa e param mostrando o resultado sorteado pelo servidor. Todos
  veem a mesma rolagem. Dá para desligar em "Dados 3D".
- **Cor dos dados:** embaixo dos botões de dado, escolha a cor (Marfim, Ônix, Rubi, Safira, Esmeralda, Ametista,
  Ouro, Quartzo rosa, a sua cor de jogador ou qualquer outra no 🌈). Fica salva na sala e todo mundo vê seus dados
  nessa cor.
- **Holograma do resultado:** quando o dado para, ele dá uma brilhada e o número aparece grande, flutuando em cima,
  como um holograma. Com bônus ou buffs da ficha, o número grande já vem somado e embaixo aparece a conta
  (ex.: `🎲 14 + 5` e `Bênção +2 · Fúria +3`). Com vários dados, cada um mostra o seu número e o total fica em
  cima. Também mostra "Passou/Não passou", "Crítico!" (20 natural no d20) e "Falha crítica" (1 natural).
- **Lançar com a mão (mesa 3D):** ao clicar num dado (ou rolar pela ficha, por um pedido do mestre ou por `/r`), ele
  vai para a sua mão em vez de rolar na hora. Clicar em outros dados junta tudo na mão (d20 + d6 = `1d20+1d6`).
  - Computador: arraste na mesa e solte; quanto mais rápido o gesto, mais forte o arremesso. Esc ou ✕ cancela.
  - Celular: arraste o dedo na mesa e solte. Um toque rápido (ou o botão "Lançar") joga para o meio da mesa.
  - Os outros veem a sua mão segurando os dados (com 🎲 no nome) e depois **o mesmo arremesso**, na mesma
    direção e parando no mesmo lugar. O número é sorteado pelo servidor; o gesto só decide como os dados rolam.
  - Os dados param dentro do mapa, que é a parte da mesa que todo mundo está vendo.
  - Para rolar direto, sem gesto, desmarque "Lançar com a mão". Mesmo assim, os dados saem do seu lugar na mesa e
    todos veem o mesmo arremesso. No modo 2D sempre rola direto.
- **Mesa 3D:** a mesa abre em 3D: uma mesa de madeira com o mapa como tabuleiro e os tokens como miniaturas de
  papelão em pé, com base na cor do dono. A mesa fica numa sala de verdade: piso de tábuas com tapete, paredes com lambri e
  papel de parede, teto com vigas, lustre em cima da mesa, lareira acesa, estantes de livros, janelas com a noite lá
  fora, quadros, plantas, baú e portas. Cada pessoa sentada ganha uma cadeira com almofada na cor dela. Quando a
  câmera se afasta, a parede que ficaria na frente some, como numa casa de bonecas.
  - **Jogos prontos** (aba Objetos → "🎲 Jogos prontos", ou na tela de mesa vazia): o mestre monta um jogo inteiro
    num mapa novo, que aparece para todos. O tabuleiro e as cartas são desenhados pelo próprio site (não gastam
    upload). Peças e cartas podem ser mexidas por todos; o mestre pode travar uma peça.
    - **Cores:** jogo de cartas de cores e números (108 cartas: 0–9, +2, Pular, Inverter, Coringa e Coringa +4).
      Cada um recebe 7 e a primeira já fica virada.
    - **Truco:** baralho de 40 cartas (sem 8, 9, 10 e coringas), 3 para cada, a vira na mesa, placar Nós/Eles e
      a ordem das cartas numa anotação.
    - **Damas** e **Xadrez:** tabuleiro 8×8 com bandejas para as capturadas; as peças encaixam no centro das casas.
      Na damas, toque na peça e use "👑 Virar dama".
    - **Magnata:** jogo de compra e venda de imóveis com tabuleiro de 40 casas, 28 escrituras (é só pegar quando
      comprar), cartas Surpresa e Destino, 24 casas, 8 hotéis, um peão e 1500 de dinheiro (marcador) para cada um.
      Os dados são os do chat (2d6).
    - **Quem é?:** jogo de adivinhar o personagem do outro. Duas bandejas (azul e vermelha) com 24 rostos em pé,
      cada um com cabelo, olhos, óculos, chapéu, barba e brincos diferentes. Cada jogador recebe uma carta secreta
      na mão. Toque num rosto e use "⬇ Abaixar" (ou toque de novo) para derrubar quem não é; "Levantar todos"
      começa de novo.
    - **Caminhos da Vida:** tabuleiro com uma estrada de 64 casas (pagamento, ganhar, pagar, carta, casa, bebê,
      pare) do COMEÇO à APOSENTADORIA. Cada um tem um carrinho com pinos para a família (+ pino / − pino),
      dinheiro em mil e os baralhos Profissões, Casas e Cartas da Vida. Os dados são os do chat (1d10).
    - **Jacaré Mordedor:** um jacaré com 12 dentes. Na vez de cada um, toque num dente (no jacaré ou nos botões
      da barra). Um dente sorteado em segredo faz a boca fechar: NHAC! Ninguém sabe qual é, nem o mestre.
      "🔄 Abrir a boca" sorteia outro dente e começa de novo.
  - **Recolher cartas (só o mestre):** o botão "🃏 Recolher cartas" (aba Objetos) ou "🃏 Recolher as cartas de
    todos" (escudo do mestre) tira todas as cartas da mão de todos os jogadores, devolve cada uma ao seu baralho
    e embaralha. Pede confirmação antes.
  - **Miniatura 3D (grátis, opcional):** na ficha, marque "🧙 Miniatura 3D". A mesa monta um bonequinho 3D
    parecido com a foto do personagem, que fica na mesa e no mapa 3D no lugar da plaquinha:
    - **o rosto da foto** vai pintado na frente da cabeça e **a roupa da foto** (estampa, brasão, cores) vai no
      peito; cabelo, barba e cores são lidos da própria foto;
    - **com a IA ligada** (a mesma chave GEMINI_API_KEY da IA do mapa), ela olha a foto e escolhe o resto: corpo,
      porte, cabelo, barba, orelhas, chifres, asas, chapéu, armadura/roupa, arma, item na outra mão, acessório,
      capa e onde está o rosto. Limite: 60 vezes por sala por dia. Sem a chave (ou na versão de teste) o próprio
      navegador lê a foto de graça e o resto fica no padrão;
    - em "✏ Ajustar boneco" o dono da ficha (ou o mestre) muda tudo vendo a prévia girando: corpo (de pé, quatro
      patas ou flutuante), altura, porte, chapéu, roupa, arma, outra mão, acessório (aljava, mochila, bolsa, colar,
      cachecol, ombreiras), asas, chifres, orelhas, rosto (o da foto ou desenhado com olhões), estampa da foto na
      roupa, capa, cauda e todas as cores. "🤖 Refazer com a IA" (ou "🎨 Ler a foto de novo") recomeça.
    - Desmarcando, a plaquinha volta. Trocar a foto refaz o boneco.
  - **Mapa 3D explorável (opcional, grátis):** na aba Mapas, o mestre marca "🏞 Mapa 3D explorável" no mapa
    enviado. O próprio navegador olha a imagem e monta um mundo 3D grande em cima dela: o chão é a própria
    imagem (fica fiel ao mapa); partes bem escuras viram muros de pedra com tochas; azul vira água; verde-escuro
    vira floresta; verde-claro vira grama com flores; laranja forte vira lava. Todo mundo toca em 🏞 (canto do
    mapa) para entrar.
    - Cada jogador anda com o próprio personagem (se o mestre liberou mover o token), aos pulinhos. Os outros
      veem o movimento na hora, inclusive quem está no mapa 2D ou na mesa 3D.
    - Computador: WASD ou setas para andar, Shift corre, arrastar olha em volta, rodinha aproxima, Espaço pula,
      F ataca. Celular: bolinha da esquerda para andar, arrastar a tela para olhar, botões ⤒ (pular) e ⚔ (atacar).
    - Muros não deixam passar; na água anda mais devagar.
    - Combate: o mestre toca em "⚔ Começar combate". Aparece o aviso COMBATE e o botão ⚔. Atacar mira em quem
      está mais perto e na frente (corpo a corpo até ~2 quadrados; arco, pistola, varinha e cajado até 12).
      A rolagem usa o campo de ataque da ficha (Ataque, Luta, Pontaria… com buffs) ou 1d20, e aparece no chat
      como "⚔ Elara ataca Goblin". O mestre decide o dano, como sempre.
    - O mestre pode controlar qualquer token (lista no alto) ou usar a câmera livre.
  - **Mapa de modelo 3D (.glb):** na aba Mapas, o mestre toca em **🧊 Mapa de modelo 3D (.glb)** e escolhe o
    arquivo (exportado do Blender, SketchUp, Dungeon Alchemist e afins, como **.glb / glTF binário**, sem
    compressão Draco, até 40 MB). A mesa pergunta quantos quadrados de grade o modelo tem de largura (sugere
    1 quadrado = 1,5 m). Pronto: o navegador tira uma "foto" do modelo visto de cima, que vira o mapa 2D e o da
    mesa, e o 3D explorável já vem ligado usando **o próprio modelo** como mundo.
    - Dá para andar por qualquer chão do modelo: sobe escadas e rampas (degraus de até meio metro), passa por
      portas, anda embaixo de telhados e andares de cima; paredes, móveis altos e pilares não deixam passar.
    - Os tokens continuam os mesmos do mapa 2D/mesa: andar no 3D move o token para todo mundo.
    - Só o mestre envia modelos. Na versão de teste (artefato) o modelo fica só na memória e some ao recarregar.
  - **Montar o 3D (IA grátis + pincel do mestre):** só pelas cores, o navegador acerta o básico (grama, água,
    lava, floresta) e só faz muro onde é quase preto. Para ficar fiel, o mestre toca em **🧱 Montar o 3D** (na aba
    Mapas, embaixo da opção do mapa 3D, ou no alto da tela do 3D). Abre o mapa com cores por cima: vermelho = muro,
    amarelo = chão livre/estrada, roxo = casa, azul = água, verde = floresta, laranja = lava.
    - **🤖 Reconhecer com IA:** uma IA de visão olha o mapa e marca cada coisa com uma caixa: muros, portas,
      estradas, rios, casas (viram casas de verdade, com o telhado tirado da própria imagem) e objetos (árvore,
      mesa, cadeira, cama, barril, caixa, baú, estante, lareira, fogueira, poço, estátua, pilar, escada, carroça,
      barco, tenda, cerca, tocha, altar, túmulo, cristal). Cada objeto vira um modelo 3D do tamanho e da cor do
      desenho, e os sólidos não deixam passar. Leva de alguns segundos a 1 minuto. Limite: 30 vezes por sala por dia.
    - **❓ IA, o que é isto?:** arraste uma caixa em volta de algo e toque em 🤖. A IA olha só as áreas marcadas
      e troca a caixa pelo que achou ali (casa, poço, mesa…). As marcações que o mestre fez nunca são apagadas
      pela IA; reconhecer o mapa inteiro de novo só refaz o que a própria IA tinha marcado.
    - Se a IA não estiver ligada, tocar em 🤖 explica o porquê. Na versão de teste (artefato) ela nunca funciona:
      precisa do servidor com a chave.
    - **Pincel:** Muro, Chão livre, Água, Floresta, Casa, Lava e Borracha (volta ao automático), com tamanho.
      O pincel sempre vence a IA e as cores. **➕ Marcar** arrasta uma caixa de qualquer tipo; **🗑 Apagar
      marcação** tira uma caixa errada; **↶ Desfazer** (ou Ctrl+Z). **💾 Salvar** manda para todo mundo, e quem
      estiver no 3D vê o mundo se remontar na hora.
    - Sem a chave da IA o botão 🤖 fica apagado, mas o pincel e as caixas funcionam (inclusive na versão de teste).
  - **Celular deitado:** o painel (chat, fichas…) fica do lado direito. Na barra de cima, ⇥ deixa o painel mais
    estreito (⇤ volta), e "Painel »" esconde o painel para a mesa ocupar a tela toda ("« Painel" traz de volta).
    A escolha fica salva no aparelho.
  - **Cenários:** ao criar a sala, o mestre escolhe o cenário em volta da mesa: **Casa aconchegante** (a sala acima),
    **Taverna** (paredes de pedra e madeira, balcão com banquetas, prateleiras cheias de garrafas de vários tipos,
    barris com torneira, lareira com estandartes, alvo de dardos e outras mesas com canecas e pão), **Navio pirata**
    (convés no meio do mar, canhões, mastros com velas e bandeira pirata, leme, barris, cordas e ilhas ao longe) ou
    **Floresta** (clareira de dia com céu azul, pinheiros, carvalhos, bétulas, árvores frutíferas, salgueiros,
    cogumelos gigantes, arbustos, samambaias, flores, pedras, troncos e borboletas). Depois dá para trocar no escudo
    do mestre (🛡), em "Cenário da mesa 3D"; todos veem a troca na hora. Árvores e mastros que ficariam entre a câmera e
    a mesa somem sozinhos. O botão **2D** (canto do mapa) volta para o mapa plano, mais leve; a escolha
  fica salva no aparelho. Aparelho sem 3D abre direto no 2D.
  - Computador: arrastar move a miniatura (se você puder) ou a visão; botão direito (ou Shift) gira e inclina;
    rodinha dá zoom; Q e E giram a mesa.
  - Celular: um dedo move a miniatura ou a visão; pinça dá zoom; girar dois dedos gira a mesa; dois dedos juntos para
    cima ou para baixo inclinam a câmera.
  - Botões: ⟳ gira a mesa, ◩ alterna entre ver de cima e ver da cadeira, ⤢ enquadra o mapa.
  - **Lugares na mesa:** cada pessoa tem uma cadeira, marcada com uma plaquinha com o nome (👑 no mestre) e um tapete
    na cor dela. O mestre fica na cabeceira. A câmera de cada um começa olhando a mesa do próprio lugar. Para trocar
    de lugar, use o seletor ao lado do nome na aba Jogadores. O jogador só escolhe lugares livres; o mestre muda
    qualquer um e, se o lugar estiver ocupado, os dois trocam. Quem saiu fica com a plaquinha apagada.
  - **Mãos ao vivo:** você vê a mão de cada jogador apontando para onde ele está mexendo, com o nome e a cor dele.
    Quando alguém pega uma miniatura, a mão fecha e a miniatura sobe um pouco; enquanto isso ninguém mais consegue
    pegá-la. A mão some quando a pessoa tira o mouse da mesa ou fica parada. No modo 2D as mãos não aparecem.
- **Cartas, baralhos, marcadores e anotações** (aba **Objetos**, só o mestre vê):
  - **Biblioteca do mestre:** "+ Baralho" monta um baralho (nome, cor do verso e cartas com título, texto e imagem)
    ou começa de um pronto: baralho comum (54), tarô (22 arcanos maiores) ou eventos. Também guarda modelos de
    marcador e de anotação. "Colocar na mesa" põe no mapa aberto; o baralho chega embaralhado.
  - **Baralho na mesa:** toque ou clique nele para Comprar, Virar a de cima, Embaralhar e (mestre) Dar cartas…
    para um jogador ou para todos, Recolher tudo e travar/destravar se os jogadores podem comprar.
  - **Sua mão:** as cartas compradas ficam embaixo do mapa e **só você vê**. Toque numa carta para ver grande e
    escolher jogar (virada para cima ou para baixo), dar para alguém ou devolver ao baralho. Arraste a carta da mão
    para o mapa para jogá-la ali. Os outros só veem quantas cartas você tem (🂠 na aba Jogadores).
  - **Carta virada para baixo:** os jogadores não sabem qual é (o servidor nem manda o nome). O mestre espia
    (carta com 👁). Qualquer um pode virar, pegar para a mão ou mover.
  - **Marcadores:** contadores com nome e cor (vida, rodadas, ouro…), com +/−. Só o mestre mexe, a não ser que ele
    libere 🔓 para os jogadores.
  - **Anotações:** papeizinhos na mesa (botão 🗒 do mapa). Qualquer um escreve; dá para deixar "só eu vejo".
    Só quem escreveu (ou o mestre) muda ou tira.
  - Tudo funciona no 2D e no 3D, no PC e no celular. Em 3D as cartas viram com animação e o baralho fica mais alto
    quanto mais cartas tem. Quem sai da sala devolve as cartas da mão ao baralho.
- **Ficha na mesa (3D):** a ficha de cada jogador fica como uma folha de papel na frente do lugar dele, com retrato,
  nome, barras de vida/mana e os números principais. Ela se atualiza sozinha quando a ficha muda. Toque na folha
  para abrir a ficha. Cada um só vê as folhas que pode ver na aba Fichas (as privadas dos outros não aparecem).
- **Escudo do mestre:**
  - Na mesa 3D aparece um biombo na cabeceira. Os jogadores veem a frente decorada; o mestre enxerga através dele
    para não tapar a mesa. Dá para esconder no próprio painel do escudo.
  - O botão 🛡 (canto do mapa, só para o mestre) abre o painel: rolagens secretas rápidas (d4 a d100 ou fórmula),
    o grupo num relance (vida, mana, números e efeitos de cada personagem; tocar no nome abre a ficha), a rodada com
    o botão "Próxima" e **anotações secretas**, que ficam salvas na sala e nunca são enviadas para os jogadores.
- **Sons:** dados batendo na mesa (no ritmo da física), brilho do holograma (com fanfarra no crítico e som grave na
  falha crítica), cartas comprando, virando e embaralhando, miniaturas pegas e soltas, mensagem no chat e sino quando
  o mestre pede uma rolagem. São gerados no navegador, sem arquivos de áudio. No celular tocam depois do primeiro toque.
- **Configurações (⚙ lá em cima):** valem só para o aparelho.
  - Qualidade gráfica da mesa 3D: Automática, Baixa (sem sombras, imagem mais simples, no máximo 30 quadros por
    segundo, economiza bateria), Média ou Alta. Se o celular esquentar ou travar, use Baixa.
  - Sons ligados/desligados e volume, com botão para testar.
- **Controle do mestre sobre os jogadores** (aba Jogadores):
  - **Bloquear os dados** de um jogador. Ele não consegue rolar nada por conta própria.
  - **Pedir uma rolagem:** um campo da ficha (ex.: Força) ou uma fórmula livre, com dificuldade opcional. O pedido
    aparece em cima do mapa do jogador com o botão "Rolar agora". Funciona mesmo com os dados bloqueados.
  - **Buffs e debuffs** na ficha: nome, descrição, quanto soma ou tira nos dados, se vale para todas as rolagens ou
    para um campo, duração em rodadas e se é **secreto** (o jogador não vê, mas o bônus conta). O token mostra ▲/▼.
  - **Próxima rodada:** desconta uma rodada dos efeitos e tira os que acabaram.
- Chat com mensagens privadas entre jogador e mestre.
- Funciona no PC e no celular. Quem recarrega a página volta para a mesma sala.
- **Vira app no celular:** no iPhone, Safari → Compartilhar → "Adicionar à Tela de Início"; no Android, Chrome → ⋮ →
  "Adicionar à tela inicial". Aparece o ícone do d20 e a mesa abre em tela cheia. Para trocar o ícone, substitua os
  arquivos em `public/icons/` mantendo os mesmos nomes e tamanhos (180, 192 e 512 pixels, quadrados).

## Como rodar no seu computador

Você precisa do Node.js 18 ou mais novo.

```
cd mesa
npm install
npm start
```

Abra http://localhost:3000. Para testar sozinho, abra uma janela anônima: ela entra como um segundo jogador.

Para os amigos entrarem da casa deles, o servidor precisa estar na internet (veja abaixo). Também dá para usar um
túnel, como `npx localtunnel --port 3000` ou o Cloudflare Tunnel, e passar o endereço que ele mostrar.

## Como colocar na internet (Square Cloud, pago no Pix)

1. Gere o pacote com `bash tools/pacote-squarecloud.sh`. O comando cria o `mesa-squarecloud.zip`, já com o
   `squarecloud.app` na raiz.
2. No painel da Square Cloud, vá em **Nova aplicação → Upload** e envie o zip. Tem que ser uma aplicação **nova**:
   se enviar por cima do Aethra (em "Enviar arquivos"), os dois projetos se misturam e o Aethra para com o erro
   `Cannot find package '@anthropic-ai/sdk'`. Para consertar, reenvie o `aethra-squarecloud.zip` no Aethra. A plataforma instala o `ws` sozinha,
   e isso leva cerca de 1 minuto.
3. Abra `https://mesa-rpg-amigos.squareweb.app`. Esse é o link que você manda para os amigos.
   - Se o subdomínio `mesa-rpg-amigos` já estiver em uso, troque a linha `SUBDOMAIN=` no `squarecloud.app`, usando
     só letras minúsculas, números e hífen. Depois gere o zip de novo.
4. Confira se está no ar abrindo `/health` no mesmo endereço. Deve aparecer `{"ok":true,"versao":"..."}`. A
   `versao` muda a cada pacote novo: se continuar igual depois de enviar o zip, a versão nova não entrou (confira
   se enviou na aplicação certa e reinicie).

Detalhes do pacote:
- O ponto de entrada é o `start.js`. Ele ouve na porta 80, que é a porta usada por sites na Square Cloud, ou na
  porta que a plataforma informar pela variável `PORT`.
- `MEMORY=512` sobra: o servidor parado usa cerca de 60 MB.
- Não é preciso configurar nenhuma variável de ambiente para a mesa funcionar.

**Ligar a IA que reconhece o mapa (opcional, plano grátis do Google):**
1. Entre em **Google AI Studio** (aistudio.google.com) com uma conta Google e clique em **Get API key → Create
   API key** (os nomes dos botões podem mudar). Use o plano grátis: não ative cobrança.
2. No painel da Square Cloud, na aplicação **da mesa**, abra **Variáveis de ambiente** e crie
   `GEMINI_API_KEY` com a chave. **Nunca** cole a chave no chat, no código ou no zip.
3. Reinicie a aplicação. O botão 🤖 em "🧱 Montar o 3D" acende.
- Opcional: `MESA_MAPA_MODELO` troca o modelo (padrão `gemini-3.8-flash`). Se o Google aposentar esse nome, a mesa
  avisa "o modelo não existe mais": é só pôr um nome novo de modelo "flash" nessa variável.
- O limite e as regras do plano grátis são do Google e mudam; não consegui confirmar os números atuais. Quando a
  cota acaba, a mesa avisa e o pincel continua funcionando. No plano grátis o Google pode usar as imagens enviadas
  para melhorar os produtos dele: não mande mapas que você não quer compartilhar.

⚠️ **Os dados ficam no disco da aplicação** (pasta `data/`: salas, fichas e imagens). Não consegui confirmar se a
Square Cloud mantém essa pasta quando você **reenvia** um zip novo. Para conferir antes de uma sessão importante:
1. crie uma sala de teste;
2. clique em **Reiniciar** no painel;
3. veja se a sala continua lá;
4. faça o mesmo depois de reenviar o zip.

## Como colocar na internet (Render)

1. Envie o repositório para o GitHub (esta pasta `mesa/` vai junto).
2. No render.com, escolha **New + → Web Service** e depois o repositório.
3. Preencha assim:
   - **Root Directory:** `mesa`
   - **Build Command:** `npm ci --omit=dev`
   - **Start Command:** `node server.js`
   - **Health Check Path:** `/health`
4. Quando terminar, o Render mostra o endereço (ex.: `https://mesa-xyz.onrender.com`). É esse link que você manda
   para os amigos.

⚠️ **Cuidado no plano grátis:** o disco do Render é apagado quando o servidor reinicia ou "dorme" depois de 15
minutos sem uso. Com isso, as salas, as fichas e as imagens somem. Para guardar tudo de verdade, você tem duas opções:
- adicionar um **Persistent Disk** (pago) montado em `/data` e definir a variável `DATA_DIR=/data`; ou
- hospedar em uma VPS ou na Square Cloud com a pasta `data/` persistente.

Variáveis de ambiente:
- `PORT`: porta do servidor (padrão 3000).
- `DATA_DIR`: pasta onde ficam `rooms.json` e as imagens enviadas (padrão `mesa/data`).

## Versão de teste (artefato do Claude)

`npm run build:artifact` gera `dist/artifact.html`: a mesa inteira num arquivo só, sem servidor. Nessa versão você
é o mestre e usa o seletor **Ver como** para jogar no lugar dos jogadores de teste. Ela serve para testar as fichas,
as permissões, o mapa e os dados. Para jogar com os amigos de verdade, é preciso o servidor.

## Fórmulas de dados

| Fórmula        | O que faz                                                  |
|----------------|------------------------------------------------------------|
| `d20`, `3d6+2` | rola e soma                                                |
| `4d6kh3`       | rola 4, fica com os 3 maiores (`kl` = menores)             |
| `2d20kh1`      | vantagem (D&D) · `2d20kl1` = desvantagem                   |
| `3d20kh1`      | teste da Ordem Paranormal (`0d20kh1` = pior de 2)          |
| `1d100<=45`    | teste contra alvo, com sucesso difícil/extremo (Cthulhu)   |
| `1d20+5>=15`   | compara com uma dificuldade                                |
| `d%`           | mesmo que `1d100`                                          |

No chat, `/r 2d6+1 dano da espada` também rola.

Nas fichas, o campo **Número** pode ter uma fórmula de rolagem. Nela, `@` vira o valor do próprio campo e
`@[Nome do campo]` vira o valor de outro campo da mesma ficha. Exemplos:
- D&D: `1d20+(@-10)/2`
- Tormenta20: `1d20+@`
- Ordem Paranormal: `@d20kh1`
- Cthulhu: `1d100<=@`

## Sistemas que já vêm prontos

Genérico, D&D 5ª edição, Tormenta20, Ordem Paranormal, Chamado de Cthulhu 7ª edição e Ficha em branco.
O mestre também pode montar uma ficha e usar **Salvar como modelo**. Depois disso, o modelo aparece na lista de
novas fichas daquela mesa.

## Permissões

| Quem             | O que pode fazer                                                                       |
|------------------|----------------------------------------------------------------------------------------|
| Mestre           | tudo: fichas, campos, mapas, tokens, esconder tokens, remover jogadores, bloquear dados, pedir rolagens, buffs/debuffs, biblioteca, baralhos, marcadores, escudo e anotações secretas |
| Dono da ficha    | trocar a imagem; preencher nome e valores (se o mestre deixar); mover o token (se o mestre deixar) |
| Outros jogadores | ver fichas marcadas como "Todos veem a ficha" (sem editar)                             |
| Qualquer jogador | comprar de baralhos liberados, jogar/virar/pegar cartas, criar anotações, mexer em marcadores liberados |

O servidor confere todas as permissões. Não adianta mexer no navegador para burlar. As rolagens também são feitas
no servidor.

## Arquivos

```
mesa/
  server.js            servidor (HTTP + WebSocket, salas, permissões, envio de imagens)
  public/index.html    página
  public/style.css     visual
  public/js/app.js     tela inicial, chat, dados, jogadores, mapas
  public/js/map.js     mapa 2D, zoom, arrastar tokens
  public/js/table3d.js mesa 3D (mesmos dados e permissões do mapa 2D), lugares e mãos
  public/js/seats.js   posições e nomes dos lugares ao redor da mesa
  public/js/sheets.js  lista e janela das fichas
  public/js/systems.js modelos de ficha dos sistemas
  public/js/dice.js    motor de dados (usado pelo servidor e pela página)
  public/js/dice3d.js  dados 3D com física
  public/js/wood.js    textura da mesa de madeira (gerada no navegador)
  public/js/vendor/    three.js e cannon-es (licença MIT, ver LICENSE-*.txt)
  public/js/objects.js cartas, mão, biblioteca e objetos (tela 2D e janelas)
  public/js/objects3d.js cartas, baralhos, marcadores e anotações na mesa 3D
  public/js/objects-rules.js regras e privacidade das cartas e objetos (servidor e versão de teste)
  public/js/room3d.js  a sala em volta da mesa 3D (móveis, paredes, lustre, cadeiras) e a troca de cenário
  public/js/themes3d.js os cenários taverna, navio pirata e floresta
  public/js/themes.js  a lista de cenários (usada no servidor e no navegador)
  public/js/games.js   os jogos prontos: o que cada um coloca na mesa (servidor e navegador)
  public/js/gameart.js desenho dos tabuleiros, das cartas e das peças dos jogos prontos
  public/js/props3d.js folhas de ficha e escudo do mestre na mesa 3D
  public/js/gmscreen.js painel do escudo do mestre
  public/js/sounds.js  sons gerados no navegador
  public/js/settings.js configurações do aparelho (qualidade gráfica e sons)
  public/js/minispec.js a receita do boneco 3D e a conferência dela
  public/js/minifree.js lê a foto da ficha no navegador e monta a receita do boneco
  public/js/mini3d.js  monta o boneco 3D a partir da receita
  public/js/explore3d.js mapa 3D explorável: monta o mundo, controles e ataque
  public/js/mapmodel.js o que é cada parte do mapa (cores + IA + pincel), usado no servidor e no navegador
  public/js/mapprops.js modelos 3D dos objetos reconhecidos (mesa, barril, poço, fogueira…)
  public/js/mapeditor.js o "🧱 Montar o 3D" do mestre (IA, pincel e caixas)
  mapai.js             a IA de visão que lê o mapa (só no servidor, chave GEMINI_API_KEY)
  miniai.js            a IA de visão que lê a foto da ficha para o boneco 3D (mesma chave)
  public/js/modelmap.js mapa a partir de um modelo 3D .glb (abrir, encaixar e foto de cima)
  public/js/modelwalk.js por onde dá para andar dentro do modelo 3D (chãos, escadas, paredes)
  public/js/vendor/GLTFLoader.min.js leitor de .glb do three.js (licença MIT)
  public/js/engine.js  regras da sala e permissões (usado pelo servidor e pela versão de teste)
  public/js/local.js   versão de teste: a mesa rodando só no navegador
  tools/build-artifact.mjs  gera o arquivo único da versão de teste
  test/dice.test.js    testes dos dados (npm test)
```
