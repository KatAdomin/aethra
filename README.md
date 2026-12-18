# Aethra — Crônicas do Arquipélago (versão 4.1 — Armas Elementais e Pincel dos Sonhos)

MMORPG de fantasia low poly em 3D para navegador (Three.js r160, HTML5, CSS3, JavaScript em módulos ES).
Roda em PC (teclado/mouse) e iPhone/celular (toque, paisagem recomendada). Joga-se **offline** (save no navegador)
ou **online** em um servidor real (pasta `server/`). Nenhum jogador é simulado.

## Como rodar localmente
Módulos ES não funcionam abrindo o arquivo direto (`file://`). Use um servidor estático na pasta:
```
python3 -m http.server 8000        # ou: npx serve .
```
Abra http://localhost:8000

## Servidor online (multiplayer real)
```
cd server
npm install
npm start                    # ws://localhost:8080   (PORT=xxxx para mudar, DATA_DIR=... para a pasta de dados)
```
No jogo: título → **Jogar online** → endereço `ws://IP-do-PC:8080` → criar conta → criar personagem (até 3 por conta).
- Na mesma rede Wi-Fi: use o IP do computador que roda o servidor (ex.: `ws://192.168.0.10:8080`) e abra o jogo
  por `http://` (página https não pode abrir `ws://`).
- Pela internet: o servidor precisa de **wss://** (ex.: Render — veja abaixo). O link do artefato no Claude **não**
  consegue conectar a servidores externos (bloqueio do próprio Claude); abra o jogo pelo endereço do servidor.
- Os dados ficam em `server/data/db.json` (gravação atômica: arquivo temporário + renomear). Guildas, contas,
  personagens e mercado sobrevivem a reinícios do servidor.

## Servidor pago no Pix (Square Cloud + Neon)
Sempre ligado, a partir de R$ 44,99/mês (plano Standard). Passo a passo completo em **[SQUARECLOUD.md](SQUARECLOUD.md)**;
o pacote é gerado por `bash tools/pacote-squarecloud.sh`.

## Servidor oficial grátis (Render + Neon) — ninguém precisa abrir arquivo
O servidor também entrega o jogo: quem abre o endereço dele (ex.: `https://aethra-xyz.onrender.com`) toca em
**Jogar online** e já entra conectado. Dentro do Claude (link do artefato) o navegador bloqueia conexões externas,
então lá o jogo funciona só offline e o botão leva ao endereço do servidor (configurado em `js/config.js`).

Configuração (uma vez, pelo dono):
1. **Neon** (neon.tech): crie um projeto → copie a *connection string* (`postgresql://…?sslmode=require`).
   É um segredo: cole apenas no Render, nunca em chats ou no repositório.
2. **GitHub**: crie um repositório e envie esta pasta (o `.gitignore` já exclui `node_modules` e dados).
3. **Render** (render.com): **New + → Blueprint** → escolha o repositório → o `render.yaml` cria o serviço grátis →
   cole a connection string do Neon em `DATABASE_URL` → **Apply**. Ao terminar, o Render mostra o endereço.
4. Coloque o endereço em `OFFICIAL_SITE` (`js/config.js`) para o artefato mostrar o botão "Abrir o Aethra online".

Como funciona por dentro:
- `DATABASE_URL` presente → o banco inteiro fica na tabela `aethra_store` (cada gravação é um UPSERT atômico; 6 cópias
  horárias). Sem ela → `server/data/db.json` como antes. Se o banco não responder ao ligar, o servidor **não sobe**
  (nunca começa vazio por cima dos dados).
- `TRUST_PROXY=1` (já no `render.yaml`) usa o IP do jogador informado pelo proxy do Render nos limites por IP.
- O servidor só entrega `index.html`, `style.css`, `js/` e `assets/` (nunca `server/`, arquivos ocultos ou `..`).
- **Salas com código**: Social → Grupo → **Criar sala** gera um código (ex.: `LOBO-4821`); o amigo usa **Entrar com
  código**. Máx. 5 por sala; o código some quando o grupo acaba; tentativas em massa são limitadas.
- Plano grátis: o servidor dorme após ~15 min sem acesso (o primeiro acesso espera cerca de 1 minuto); enquanto alguém
  joga, o jogo envia um sinal leve a cada 4 min. Limites e regras dos planos grátis podem mudar.

## Hospedagem gratuita do cliente
Qualquer host estático (sem build): GitHub Pages, Netlify, Cloudflare Pages, itch.io (zip com index.html na raiz).

## Controles
PC: WASD mover · Shift correr · Espaço pular · Q/Ctrl esquivar · clique/J atacar (segure = carregado) · botão direito/F
defender · 1–4 habilidades · R/T poções · E interagir/puxar a linha na pesca · I inventário · C personagem ·
K habilidades · U especializações · P profissões · L missões · J diário · Y coleção · V montar · M mapa · G social · O online/chat · Esc menu · H ocultar interface · Enter chat.
Toque: joystick à esquerda (pode ser travado em Configurações → Controles → "Travar joystick"), arraste à direita para a câmera, pinça para zoom.

**Menu**: todos os menus ficam no botão ☰ (três traços) no canto superior direito; o ponto vermelho nele avisa pontos para
distribuir ou correspondência nova.

**Trava de câmera** (Tab no PC; botão de alvo acima do “Pulo” no toque): cada toque avança um modo.
1. **Alvo**: trava no inimigo mais próximo (até ~26 m), com uma seta vermelha sobre ele. A câmera o acompanha e o
   personagem o encara, andando de lado. Ao eliminá-lo (ou se ele se afastar demais), trava sozinha no próximo mais próximo.
2. **Mira**: câmera sobre o ombro com retícula no centro (fica vermelha sobre um inimigo); o personagem olha para onde a
   câmera aponta e golpes e projéteis vão para a mira. No PC, o cursor é capturado (Esc libera).
3. **Normal**: volta à câmera livre.

**Atacar andando**: golpes básicos e pesados não prendem mais o personagem; dá para se mover durante o ataque, a 62% da
velocidade. Habilidades continuam com a animação própria.

## Modo Sandbox (offline)
Título → **Modo Sandbox**: um personagem à parte, com tudo liberado — nível 40, todas as habilidades no máximo, pontos de
especialização de sobra, as 4 ilhas visitadas, todos os lugares descobertos, todas as montarias, cosméticos e títulos,
profissões no máximo e 1.000.000 de ouro. Ferramentas no menu ☰ → **Sandbox**:
- **Arsenal**: qualquer item do jogo por categoria ou busca — *Equipar* na hora ou *Pegar* para a mochila; esvaziar mochila.
- **Personagem**: escolher o nível (1–40), ouro, curar, +50 pontos de atributo; opções **Imortal**, **Energia infinita**,
  **Sem recarga** e **Derrota com um golpe**; recriar o Sandbox do zero.
- **Mundo**: ir para qualquer ilha, masmorra ou lugar da ilha atual; travar a hora do dia e o clima.
- **Criaturas**: criar qualquer criatura ou chefe (1 ou 5) no nível escolhido; derrotar todas; remover as criadas.
O Sandbox fica salvo separado dos 3 personagens e **nunca** é usado no modo online (o online só usa o personagem do servidor).

## Laboratório de movimentação (personagens novos e capa com física)

Página à parte, fora do jogo, para testar movimentação e física: abra **`/lab`** no servidor (ou `laboratorio.html` direto).
- **Personagens:** "Atleta" e "Sem rosto" (`assets/models/lab/`). Os dois usam o mesmo esqueleto, então o **soco** (que veio só no Atleta) vale para os dois.
- **Cenário:** plataforma flutuante com escada, rampas, blocos de alturas diferentes, viga estreita, plataforma móvel, pilares, trampolim (azul) e borda para cair (renasce sozinho).
- **Celular:** arraste no lado esquerdo para andar (de leve = caminhar, até o fim = correr), segure **Correr** para disparar, **Pular**, **Soco**; arraste no lado direito para girar a câmera e use pinça para zoom. **PC:** WASD, Shift, Ctrl (caminhar), Espaço, F, mouse e roda.
- **Capa com física:** simulação de tecido leve (Verlet) em ~390 partículas que deformam a malha da capa na placa de vídeo. De propósito, não é 100% realista: a gola fica presa no pescoço, o alto da capa é puxado de leve para a forma original e cada parte tem uma distância máxima, então ela balança, voa ao correr/pular e não estica nem enrola. Para **não atravessar o corpo**, cápsulas medidas da própria malha do personagem (tronco, quadril, coxas, canelas, pés, braços, mãos, ombros, pescoço) empurram o tecido para fora, e a parte de trás não passa para a frente do tronco.
- Botões de cima: trocar personagem, ligar/desligar a capa, ver os **colisores**, **câmera lenta** e ⚙ (rigidez da capa e vento).

## Novidades da 4.8 — Animações feitas à mão para a personagem de teste

- **20 animações novas** feitas pose a pose para o esqueleto do modelo de teste (`js/content/heroClips.js`), com
  peso no corpo: o quadril e o tronco giram antes do braço, a cabeça e as mãos chegam um pouco depois, os pés ficam
  firmes no chão e o passo à frente acompanha o golpe.
  - **Espada**: corte em diagonal, revés, estocada, golpe pesado de cima e corte para cima.
  - **Machado e armas pesadas**: golpe lateral, golpe de cima e giro.
  - **Cajado**: disparo, magia forte e cravar no chão.
  - **Especiais**: magia (lançar com a mão), canalizar (braços ao céu), arremesso, salto de ataque e grito de guerra.
  - **Defesa** (guarda, enquanto segura defender) e **esquiva** (rolamento para a frente).
  - **Montada**: sentada na sela (parada) e **galopando**, no ritmo das patas do animal; quanto mais rápido, mais forte
    o galope.
- **Golpear andando ou correndo**: as pernas andam/correm de verdade (passos do arquivo) e o golpe fica da cintura
  para cima, com o giro do tronco mantido; o mesmo vale para defender andando. Parada, o golpe usa o corpo inteiro
  (com o passo à frente da própria animação). O avanço automático do golpe não conta como andar.
- **No tempo do dano**: cada golpe do jogo tem um momento em que o dano sai; a animação estica ou encolhe para a lâmina
  chegar nesse momento (golpes rápidos e lentos, velocidade de ataque e Fúria incluídos).
- **Qual animação toca**: pelo nome da animação do golpe (os 50 estilos de arma da 4.5 usam ~60 nomes) e pelo tipo de
  arma — espadas, adagas e lanças usam as de espada; machados e armas de duas mãos usam as de machado; cajados e orbes
  usam as de cajado. Habilidades (magias, arremessos, saltos, giros, gritos) usam as especiais.
- **Duas mãos**: com armas de duas mãos, lanças/hastes e cajados, a mão esquerda segura o cabo durante os golpes e a
  defesa (cálculo de braço automático).
- **Empunhadura corrigida**: com o braço solto a lâmina agora aponta para a frente (antes apontava para trás).
- **Outros jogadores** veem as mesmas animações (golpes, defesa, montaria).
- **Configurações → Modelo de teste**: além das 6 animações do arquivo, um botão para cada animação nova, separados
  por grupo. As de montaria, tocadas por ali estando a pé, aparecem sentadas no ar.
- **Limites conhecidos**: defender ou esquivar em cima do animal desmonta a personagem (regra do jogo que já existia),
  então a defesa e o rolamento são a pé. Golpes com duas armas (adagas duplas) usam as animações de espada; a arma da
  mão esquerda acompanha o braço, sem animação própria. Armaduras e cosméticos continuam sem aparecer no modelo de teste.

## Novidades da 4.17 — Conjunto da Diva e mais cores de cabelo
- **Conjunto da Diva** (5 peças, nível 1, vendido no mercador de **Alvorecer**; as 5 juntas custam 530 de ouro):
  - **Fones da Diva** (capacete): arco por cima da cabeça e conchas com luz azul-piscina. Não esconde o cabelo.
  - **Blusa e Saia da Diva** (peitoral): blusa cinza sem mangas com gola e gravata azul-piscina, saia preta pregueada com barra azul-piscina.
  - **Mangas Soltas da Diva** (luvas): mangas pretas longas, presas acima do cotovelo, com boca larga e faixas que brilham.
  - **Meias Longas da Diva** (perneiras): meias pretas até a coxa com faixa colorida.
  - **Botas Altas da Diva** (botas): pretas, acima do joelho, sola e faixa azul-piscina.
  - Bônus do conjunto: 2 peças +4% de velocidade; 4 peças +12% de regeneração de energia e +3% de crítico; 5 peças +10% de cura e +4% de dano físico e mágico.
  - Design próprio inspirado em roupa de cantora de palco (sem logotipos nem marcas de personagens reais).
- **20 cores de cabelo novas**, todas grátis: azul-piscina, água, turquesa, azul-petróleo, gelo, branco, prata, preto, vinho, vermelho, laranja, rosa-claro, pink, lilás, roxo, verde-limão, verde-escuro, loiro-trigo, castanho e azul-marinho.
- Na criação de personagem agora aparecem **todas** as cores livres (antes só apareciam as 10 primeiras).

**Limites conhecidos**
- O conjunto não tem mangas no ombro. Ali aparece a "Roupa de cima" do personagem; para ficar parecido com a blusa, escolha cinza em Visual → Roupa de cima.
- No boneco antigo ("Modelo de teste" desligado), as peças aparecem numa versão simples.
- Testado só no Chromium (Playwright, desenho por software), não em iPhone nem Safari de verdade. Compra testada no modo offline; o servidor usa a mesma regra de compra, mas não testei a compra online.

## 4.16.1 — Correção do cabelo "Rabos gigantes"
- **Bolas em volta da cabeça:** em personagens novos, as bolinhas do penteado do boneco antigo apareciam por cima do cabelo novo. Agora ficam escondidas. A correção vale para todos os penteados que tinham enfeites extras no boneco antigo.
- **Rabo apontando para cima:** no pulo e na corrida, os rabos podiam subir acima da cabeça. Agora cada parte do rabo tem um limite de quanto pode se afastar da posição natural, e para cima esse limite é menor. Eles ainda balançam e voam para trás e para os lados.
- Limites: testado só no Chromium (Playwright, desenho por software e quadros mais lentos que no celular), não em iPhone/Safari de verdade.

## Novidades da 4.16 — Rabos gigantes (cabelo com física)
- Novo estilo de cabelo **"Rabos gigantes"**: dois rabos de cavalo, um de cada lado da cabeça, bem grandões (descem até abaixo do quadril), com laço rosa e uma joia brilhante em cada um.
- **Física de verdade**: os rabos balançam com o movimento. Ao correr eles voam para trás e para os lados; ao parar, caem de volta e se acomodam. Eles batem na cabeça, nas costas e no quadril em vez de atravessar.
- Funciona no corpo feminino e no masculino. Os outros jogadores usam o mesmo código de desenho, então também devem ver a física no seu personagem.
- Escolha na Criação de personagem ou na aba Visual → Penteado (é grátis, como os outros estilos).
- Os outros estilos de cabelo não mudaram.

**Limites conhecidos**
- A física é uma versão simplificada (uma corrente de pontos com colisão em esferas no corpo). Os braços e as armas podem atravessar os rabos em alguns golpes.
- Testado só no Chromium (Playwright, com desenho por software), não em iPhone nem Safari de verdade.
- Com o "Modelo de teste" desligado (boneco antigo, em Configurações), o estilo aparece numa versão simples, sem física.
- Não testei com dois jogadores online ao mesmo tempo nesta versão.

## Novidades da 4.15 — Presságios, chefes e masmorras repaginados

- **Os eventos não começam mais sozinhos.** Primeiro aparece um **Presságio** no lugar do evento (com um feixe de luz
  e um aviso no canto da tela), e alguém precisa cumpri-lo em até 5 minutos:
  - **Tambores de Guerra** (invasão): derrote 8 criaturas da ilha perto dos tambores.
  - **Carroça Atolada** (escolta): derrote 6 criaturas perto da carroça.
  - **Rastros Frescos** (criatura rara) e **Mapa Rasgado** (tesouro): siga 3 pistas espalhadas pela ilha, **na ordem**.
  - **Sementes Adormecidas** (florada): desperte 4 sementes, em qualquer ordem.
  - **Altar Profanado** (chefe desperto): rompa o selo e derrote 3 guardiões de elite.
  - Cada presságio pede um **nível mínimo** (um pouco abaixo do nível do evento). Se ninguém cumprir, ele se desfaz e
    o próximo só surge depois de 6 a 10 minutos.
  - Quem ajudou a despertar o evento ganha **+20%** na recompensa, e todas as recompensas de evento subiram 30%.
  - Online, o servidor confere tudo: distância de cada pista, a ordem, o nível, o selo (só uma vez) e as criaturas
    derrotadas. Durante os eventos especiais do calendário, os presságios aparecem mais rápido e pedem metade dos abates.
- **Invasões em 3 ondas**: a segunda traz uma criatura de elite e a terceira um **capitão** com escolta.
- **Chefes**: na última fase, todos os 29 chefes com modelo próprio ganham a **Onda de Choque** — um anel na cor do
  chefe que cresce a partir dele. **Pule** (ou role) quando ele passar por você. Chefes do mundo e os de 3 fases soltam
  duas ondas seguidas. Na última fase o chefe também solta faíscas vermelhas de fúria. Quem tinha só uma fase ganhou
  uma segunda aos 25% de vida.
- **Masmorras**: ao entrar na sala do chefe, **o portão se fecha atrás de você** e só volta a abrir quando o chefe cai.
  Quem estiver do lado de fora (ou renascer na entrada) encontra o portão aberto para voltar à luta.
- **Correções**:
  - golpes de área e em cone de chefes grandes (Ignarok e outros) erravam quem estava num terreno inclinado; agora a
    altura é medida pelo chão debaixo do jogador (pular continua desviando);
  - a florada nas ilhas depois do Vulcão criava Ervas Lunares de nível 1; agora usa a erva mais forte da ilha;
  - criaturas criadas muito abaixo do nível de referência (Sandbox e desafios) podiam ficar com vida e dano negativos.
- **Como foi testado**: varredura de 25 chefes (ataques começados e executados, acertos, troca de fase, pose de
  ataque, sem travar e sem erros); Onda de Choque acerta quem está no chão e erra quem pula (7 chefes); arena selada em
  4 masmorras; os 6 tipos de presságio sem internet; e o protocolo online num servidor local com contas só desse teste
  (14 de 14 verificações). O teste antigo dos barcos com passageiros continua passando (32 de 32).
- **Limites conhecidos**: testado só no Chromium (Playwright, sem placa de vídeo), não num iPhone nem no Safari. No
  teste online não derrotei criaturas de verdade para contar os abates dos Tambores/Carroça e dos guardiões do altar
  (essa contagem foi testada sem internet, e no servidor usa o mesmo caminho das outras mortes). A capacidade do
  servidor não foi medida.

## Novidades da 4.14 — Navegar de uma ilha a outra sem sair do mundo

- **As outras ilhas aparecem no horizonte**: de qualquer ilha dá para ver as vizinhas no mar, com nome, nível e
  distância. Cada uma é uma versão simplificada do terreno de verdade (morros, praias e cores no lugar certo, numa
  grade de 8 m), gerada a partir da própria ilha (`tools/gerar-silhuetas.cjs`). Os Picos de Aeris flutuam lá no alto,
  sobre o Redemoinho. Com névoa, chuva forte e à noite, as ilhas distantes somem na bruma.
- **O seu barco fica amarrado ao lado do píer** de cada ilha (o barco pronto que você usa ou o personalizado). Chegue
  perto e toque em **"Embarcar no (nome do barco)"**, ou use **"⛵ Zarpar com meu barco"** no porto: você sobe no barco
  ali mesmo, sem mudar de tela.
- **Saia navegando na direção da ilha que quiser**: o mar agora é um só. Cada ilha tem as suas águas (até 500 m da
  costa) e entre elas fica o Mar Aberto, com o Redemoinho no meio. Enquanto você navega, a próxima ilha é montada
  escondida, um pouco por quadro; ao cruzar a linha das águas dela, a troca acontece num único quadro, **sem tela de
  carregamento**. Se o aparelho ainda não terminou de montar a ilha, o barco espera na linha; se a espera passar de
  8 segundos, o jogo usa a transição antiga.
- **Desembarcar**: no cais de cada ilha há um **anel dourado**. Chegue nele e toque em **"Desembarcar aqui"**.
- **Mar revolto**: as águas de uma ilha acima do seu nível não deixam o barco passar, e o aviso diz o nível que falta.
  Os Picos de Aeris continuam só pelo Redemoinho (nível 70 e a visita ao Deserto de Sahrim); em Aeris, "Descer até o
  mar com meu barco" leva você ao mar perto do Redemoinho.
- **Sair do jogo navegando**: ao voltar, você está de novo a bordo, no mesmo ponto do mar. Quem saiu navegando numa
  versão antiga (quando o Mar Aberto era um lugar separado) volta ao porto da ilha mais perto que já pode visitar;
  nada mais muda no save. Vale para o save do navegador e para o do servidor.
- **A viagem rápida continua** no porto, como antes.

### Outros jogadores no seu barco (online)

- **Lugares por casco** (contando o capitão). O painel do porto mostra os lugares de cada barco, e o Barco
  Personalizado tem os lugares do casco escolhido:

| Casco | Lugares | Barcos prontos |
|---|---|---|
| Bote | 2 | Bote do Pescador |
| Saveiro | 3 | Saveiro das Marés |
| Caravela | 5 | Caravela Dourada, Corsário Negro |
| Drakkar | 6 | Drakkar Rubro, Barca de Coral |
| Galeão | 8 | Galeão Real |

- **Quem pode subir**: a barra do barco, no alto da tela, mostra quantos estão a bordo e quem são, e tem o botão
  **"Quem sobe"**: **Grupo** (o padrão, só quem está no seu grupo), **Todos** ou **Ninguém**.
- **Subir no barco de alguém**: chegue perto do barco de outro jogador (até 12 m, com o barco quase parado) e toque em
  **"Subir no barco de (nome)"**. O passageiro vai em pé no convés e acompanha o capitão, inclusive até as águas de
  outra ilha, também sem tela de carregamento.
- **Descer**: o botão **"Descer do barco"** deixa você no cais, se o barco estiver no porto, ou no porto mais perto,
  se estiver no meio do mar. Quando o capitão atraca no anel dourado, todos descem no cais. Se o capitão sai do barco
  ou a conexão dele cai, os passageiros voltam ao porto mais perto. Um passageiro sem nível para as águas de uma ilha
  desce no porto mais perto ao chegar na linha, e o capitão é avisado.
- **Quem decide é o servidor**:
  - só embarca quem tem barco, e perto do porto;
  - para subir no barco de outro, o servidor confere o modo do capitão, o grupo, se há lugar livre, a distância e
    se o barco está parado; barco cheio é recusado, e trocar de barco com alguém a bordo também;
  - a passagem para as águas de outra ilha só vale navegando, com nível e visitas conferidos e chegada perto da linha
    (um pulo direto para longe é recusado);
  - a posição de um passageiro é sempre a do barco do capitão;
  - quando o servidor leva alguém para outro lugar (troca de ilha, volta ao porto), as posições antigas que o
    navegador ainda mandar são ignoradas, sem correção nem alerta;
  - há limite de frequência nos pedidos do barco (subir, descer, trocar o "Quem sobe").
- **Testado no navegador (Chromium, num computador, com desenho por software)**:
  - offline, de galeão, do Alvorecer até as Brumas: uma troca de ilha sem tela, nenhuma espera na linha e nenhuma
    transição antiga; a ilha seguinte ficou montada em 0,2 s e a troca levou 16 milésimos de segundo; desembarque no anel
    dourado;
  - offline (6 de 6): o Mar revolto no nível 5; do Alvorecer até o Mar Aberto sem tela; o Redemoinho levando até
    Aeris; descer de Aeris até o mar; salvar a bordo e abrir o save de novo;
  - online (32 de 32), num servidor local, com dois navegadores e um terceiro jogador feito pelo teste, todos com
    contas que só existiram nesse servidor de teste. Foram testados:
    - só o grupo sobe, depois "Ninguém" e "Todos";
    - subir no barco e o barco cheio;
    - trocar para o galeão;
    - a travessia até as Brumas com dois passageiros, sem nenhuma correção de posição;
    - atracar no anel dourado e descer no meio do mar;
    - a conexão do capitão caindo;
  - regras do servidor direto no protocolo (14 de 14): sem barco, sem nível, pulo para longe, limite de frequência,
    passageiro sem nível na linha e posição antiga ignorada depois da volta ao porto;
  - saves antigos feitos no mar (10 de 10), no navegador e no servidor: voltam ao porto da ilha mais perto que o
    personagem já pode visitar; saves da 4.14 continuam a bordo; os inventários ficam intactos;
  - fotos das ilhas no horizonte com o céu limpo, comparando a névoa antiga com a nova.
- **Limites conhecidos**:
  - Não testado em iPhone de verdade nem no Safari (só no Chromium).
  - Ao entrar nas águas de outra ilha pode haver um tranco curto: no teste, o quadro mais lento levou 0,25 s, com
    desenho por software.
  - De longe as ilhas não têm casas, árvores e pessoas em 3D; tudo isso aparece ao entrar nas águas da ilha.
  - O maior teste teve 3 pessoas no mesmo barco. O galeão cheio (8) e muitos barcos navegando juntos não foram
    testados, e a capacidade do servidor para isso não foi medida.

## Novidades da 4.13 — 7 raças novas e 22 penteados no modelo novo

- **7 raças novas** na criação do personagem (agora são **15**). Os efeitos são calculados pelo servidor, como nas
  outras raças (rules.js → computeStats):

| Raça | Bônus | Penalidades | Visual no modelo novo |
|---|---|---|---|
| 🧜 Tritão das Marés | +2 ESP, +2 AGI, +1 INT, +12% regen. de energia, +25% regen. de vida | −1 FOR, +4% dano recebido | barbatanas de cristal nas orelhas e nos antebraços, guelras, escamas no rosto |
| 🗿 Pétreo | +5 VIT, +1 FOR, +12% vida, −5% dano recebido | −2 AGI, −1 INT, −8% velocidade, esquiva 20% mais cara | pedras nos ombros e antebraços, cristais nas costas, rachaduras que brilham, olhos âmbar |
| 🌿 Silvano | +3 ESP, +2 VIT, +1 INT, +15% cura, +15% coleta | −1 AGI, −1 FOR, −6% dano físico | galhos na cabeça com folhas e flor, placas de casca nos braços e no rosto |
| 😇 Celestino | +2 INT, +2 ESP, +2 PRE, +8% dano mágico, +8% cura | −1 VIT, +5% dano recebido | auréola, asas de penas que batem devagar, olhos dourados |
| 😈 Infernal | +3 INT, +2 FOR, +10% dano mágico, +10% dano crítico | −2 ESP, −15% cura | chifres curvados para trás, olhos vermelhos, cauda fina com ponta de lança |
| 🐂 Taurino | +4 FOR, +3 VIT, +6% dano físico, +6% vida | −2 PRE, −1 AGI, esquiva 10% mais cara, −3% crítico | chifres de touro, orelhas, focinho com argola dourada, cauda com tufo |
| 🐦 Corvino | +4 PRE, +2 AGI, +3% crítico, +5% velocidade | −2 VIT, −8% vida | cabeça de penas, crista, bico, olhos amarelos, leque de penas na cauda |

- **As 15 raças aparecem no modelo novo** (feminino e masculino), no mesmo estilo low-poly das armaduras da 4.12:
  orelhas de elfo; barba trançada, bigode e sobrancelhas do anão; presas do orc; chifres, focinho, crista, espinhos
  e cauda grossa do dracônico; orelhas, focinho, bigodes e cauda de gato do felídeo; antenas e asas de cristal do
  feérico; olhos de alma, rachaduras e orbes que giram do errante; e os visuais das 7 novas. Antes o modelo novo era
  igual para todas as raças.
- **Caudas, asas e orbes se mexem**: ganham ossos próprios presos ao esqueleto — a cauda balança mais quando a
  personagem anda ou corre, as asas batem e os orbes giram em volta do corpo.
- **22 penteados moldados na cabeça do modelo novo**: os 10 antigos refeitos (Curto, Longo, Rabo, Ondulado, Raspado,
  Moicano, Coque, Tranças, Espetado e Real) e **12 novos e grátis**: Careca, Chanel, Longo com franja,
  Maria-chiquinha, Black power, Dreads, Samurai, Topete, Desgrenhado, Cacheado, Lateral raspada e Trança única.
  Espetado e Real continuam pedindo desbloqueio (aba **Visual**). O cabelo comprido cai por cima da armadura.
- **Cor do cabelo** pinta o penteado; no corvino ela pinta as penas e no taurino o tufo da cauda. O dracônico e o
  corvino não têm cabelo (a tela de criação avisa).
- **Com capacete**: capacete fechado esconde cabelo, orelhas, chifres, galhos e penas da borda do capacete para
  cima (o cabelo comprido que cai abaixo da borda continua aparecendo; a auréola do celestino fica por cima); viseira
  que cobre o rosto esconde focinho, bico, presas, barba e olhos brilhando; coroas, tiaras e faixas deixam o cabelo
  aparecer.
- **Tela de criação com o modelo novo** agora mostra também **raça, cor do cabelo e penteado** (antes ficavam
  escondidos e todo mundo começava humano). Penteados que pedem desbloqueio aparecem com cadeado. A aba **Visual**
  também troca o penteado e a cor.
- **Humanos criados antes da 4.13 escolhem a raça uma única vez** na aba **Visual** (com o modelo novo a tela de
  criação não mostrava as raças, então todos nasciam humanos). Dá para tocar numa raça e ver como fica, virar
  qualquer uma das 15 ou continuar humano; depois de confirmar não troca mais. Quem decide é o servidor: só vale
  para humanos que ainda não usaram a escolha (personagens criados a partir da 4.13 já nascem com a raça escolhida),
  e nomes de raça que não existem são recusados.
- **Prévia da criação ao lado do painel**: o personagem aparece no meio da parte livre da tela (no celular deitado
  ele ficava atrás do painel).
- **Os outros jogadores veem a sua raça e o seu cabelo**. O servidor confere na criação: a raça precisa ser uma das
  15, e penteado e cores só podem ser os grátis (qualquer outro valor volta ao padrão). Penteados bloqueados só são
  aceitos na aba Visual depois de liberados, como antes.
- **Leve para o celular**: em média cerca de 1,5 mil pontos por penteado (o mais pesado tem 3,1 mil) e 455 por raça
  (o mais pesado tem 1,4 mil). Cada um é montado uma vez para cada corpo e depois reaproveitado, um pouco por quadro,
  junto com as armaduras.
- Com o modelo de teste desligado, o boneco antigo também ganhou as 7 raças e os penteados novos, em versão simples
  como os antigos (no boneco antigo alguns penteados novos ficam parecidos com os antigos).
- **Testado no navegador (Chromium)**: as 15 raças nos dois corpos (de frente, de costas e de lado), os 22
  penteados nos dois corpos, com capacetes fechados, viseiras, coroas e peitorais; poses de andar, correr e golpear
  com cauda, asas e orbes se mexendo; no jogo: trocar de raça e de penteado várias vezes sem deixar sobras,
  capacetes, boneco antigo; tela de criação no tamanho de um iPhone deitado (escolher raça e penteado e começar);
  escolha única de raça (regra conferida com nomes válidos e inválidos; na aba Visual offline: prévia, fechar sem
  confirmar, confirmar, abrir o save de novo); online (servidor local, dois navegadores, personagens só do teste):
  cada um vê a raça e o penteado do outro e a troca de penteado, o servidor recusa penteado bloqueado, o humano
  antigo escolhe a raça uma vez (o outro jogador vê) e a segunda troca é recusada. As 404 peças de armadura
  continuam montando sem erro.
- **Limites conhecidos**: no modelo novo a raça não muda a altura nem a largura do corpo (o anão não fica mais baixo,
  por exemplo; isso continua só no boneco antigo). Em algumas poses, cauda, asas e cabelo comprido podem atravessar
  um pouco mantos, capas e ombreiras grandes. A primeira vez que um penteado ou raça aparece ele leva uma fração de
  segundo para ser montado (depois fica guardado). Não testado em iPhone de verdade nem no Safari (só no Chromium).

## Novidades da 4.12 — Armaduras novas, moldadas no corpo

- **Todas as 202 peças refeitas** (53 capacetes, 59 peitorais, 30 luvas, 30 perneiras e 30 botas) para os corpos
  novos, feminino e masculino. Cada peça é moldada na superfície do próprio corpo e presa ao mesmo esqueleto, então
  **acompanha todas as animações**: parada, andar, correr, pulo, golpes, defesa, rolamento, montaria e o jeito de
  segurar cada arma.
- **Mesmo estilo dos personagens**: low-poly, cores chapadas (sem degradê) e bordas bem definidas — placas com
  divisões e ombreiras, mantos com barra, faixa e mangas largas, couro com costuras e cadarços, cota de malha,
  escamas, conchas, casca de árvore, cristais, penas, capuzes, véus, elmos, coroas e chapéus. Cada peça mantém as
  cores e o brilho do item.
- **Nada atravessando debaixo de mantos e saias compridas**: a calça e o cano da bota que ficam por baixo são
  cortados na barra, e a perna do corpo fica escondida debaixo do tecido.
- **A peça de fora fica sempre por fora**: debaixo de um peitoral fechado, a calça termina na cintura (o cós não
  aparece através dele); debaixo de um casaco aberto na frente, o saiote e a calça bufante ficam mais justos, cada aba
  do casaco segue a perna do seu lado e a frente das abas fica um pouco mais solta no alto (com a perna levantada na
  frente, a coxa não fura a aba).
- **Leve para o celular**: em média cerca de 2 mil pontos por peça (a mais pesada tem 7,7 mil). Cada peça é montada
  uma vez para cada corpo e depois reaproveitada; peças novas são montadas aos poucos, um pouco por quadro, para o
  jogo não travar quando muitos jogadores aparecem juntos.
- **Os outros jogadores veem as suas peças** (quem decide o que cada um está vestindo continua sendo o servidor). Ao
  trocar uma peça online, o jogo salva logo, então os outros veem a troca em poucos segundos (no teste, de cerca de
  1 a 6,5 s; antes podia levar até 30 s). O servidor continua limitando quantos salvamentos aceita por segundo.
- Com o modelo de teste desligado, o boneco antigo continua com as armaduras antigas.
- **Testado no navegador (Chromium)**: as 404 combinações (202 peças × 2 corpos) montam sem erro; fotos de todas as
  peças nos dois corpos; poses (parada, andar, correr, golpes, defesa, giro, pulo, chute e montaria) com placas,
  manto, casaco, saiote e túnica; casaco comprido com quatro tipos de calça (placas, bermuda, listrada e grevas) nas
  poses de defesa e de tiro com arco; no jogo: vestir, trocar, tirar, trocas rápidas seguidas, trocar de corpo e
  desligar/ligar o modelo de teste; online (servidor local, dois navegadores, personagens só do teste): um jogador vê
  a túnica do outro e vê quando ela é tirada e vestida de novo.
- **Limites conhecidos**: em poses muito abertas, a barra de uma peça larga (manto, saia, casaco) pode encostar ou
  atravessar um pouco a perna (por exemplo, com casaco comprido no corpo masculino, na pose de defesa, ainda pode
  aparecer um risquinho da calça perto do quadril). A primeira vez que uma peça aparece ela leva uma fração de
  segundo para ser montada (depois fica guardada). Não testado em iPhone de verdade nem no Safari (só no Chromium).

## Novidades da 4.11.1 — Roupas definidas e abertura no PC

- **Roupas sem degradê:** cada parte do corpo (pele, parte de cima, parte de baixo, calçado) agora tem a cor bem separada, com uma bainha mais escura na divisa — parece roupa de verdade. Vale para o corpo feminino e o masculino (`js/heroBody.js` mede o corpo e decide a região de cada ponto).
- **PC que mostrava "não foi possível abrir o jogo":** o jogo agora tenta 4 jeitos diferentes de ligar o 3D (com e sem suavização, placa de vídeo forte ou econômica). Se o 3D (WebGL) estiver totalmente desligado no navegador, aparece uma explicação de como ligar a "aceleração de hardware" no Chrome, Edge e Firefox, com botão "Tentar de novo".
- **Limite honesto:** se o navegador do PC estiver com o 3D bloqueado, o jogo não tem como abrir até o jogador ligar a aceleração de hardware (ou trocar de navegador / atualizar o driver de vídeo). Testado só no Chromium (emulação de PC 1080p, 1366 com zoom 125%, extensões com erro e 3D desligado); Firefox, Edge e Safari reais não foram testados.
- Navegadores um pouco antigos ganharam um ajuste (`.at()`) para não travarem na abertura.

## Novidades da 4.11 — Corpo masculino e escolha de cores
- **Corpo masculino**: na criação do personagem e na aba **Visual** agora dá para escolher **Feminino** ou
  **Masculino**. O modelo masculino usa o mesmo tipo de esqueleto da heroína, então **todas as animações** valem
  para ele: parada, andar, correr, pulo, as 41 animações feitas à mão (golpes, defesa, rolamento, montaria,
  arco, besta, kusarigama, esperar a arma voltar) e o jeito de segurar de cada uma das 78 armas. O arquivo enviado
  tinha 16 MB e 157 mil pontos; foi reduzido para 1,4 MB (23 mil triângulos) para rodar leve no celular.
  Ele só é baixado quando alguém usa o corpo masculino.
- **Escolha de cores**: pele (os tons da raça), **roupa de cima**, **roupa de baixo** e **calçado**, cada uma com
  20 cores. As cores pintam o modelo (cabeça, pescoço e mãos ficam com a pele; tronco e braços com a roupa de
  cima; quadril e pernas com a de baixo; pés com o calçado), com passagem suave entre as partes.
- Os outros jogadores veem o seu corpo e as suas cores. O servidor confere: corpo e cores só podem ser os da lista
  (qualquer outro valor volta ao padrão).
- Com o modelo de teste ligado, a criação agora mostra também corpo, pele e cores (antes pedia só o nome).
- Testado no navegador (Chromium): criação com corpo masculino e cores (prévia e depois no jogo, salvo),
  as 78 armas com o jeito de segurar no masculino, golpes de 15 tipos de arma, troca na aba Visual; online
  (servidor local, dois navegadores, personagens só do teste): o outro jogador vê o corpo e as cores, vê a troca e
  valores inválidos são recusados. Medição automática de "arma dentro do corpo" também no corpo masculino.
- **Limites conhecidos**: o boneco antigo (modelo de teste desligado) não muda com o corpo nem com as novas cores.
  O masculino não tem a segunda caminhada nem a investida do arquivo da heroína (o jogo usa as outras). Não testado
  em iPhone de verdade (só no Chromium).

## Novidades da 4.10 — Cada arma com seu jeito de segurar e seus golpes
- **Jeito de segurar único para cada uma das 77 armas** (mais as 3 antigas): parada, andando e correndo, a
  personagem de teste segura cada arma de um jeito próprio — o montante apoiado com as duas mãos, o florete em
  guarda de esgrima, a katana pronta para sacar, as manoplas em guarda de boxe, a harpa no colo do braço, o
  escudo à frente do corpo, o bastão atravessado com as duas mãos, e assim por diante. Só os braços mudam; as
  pernas continuam andando/correndo normalmente.
- **Novos golpes por tipo de arma** (eram 26 animações, agora são 41): socos (direto, esquerdo, gancho e de baixo
  para cima) para manoplas; cortes com as duas lâminas (direita, esquerda e em X) para adagas, garras, leques,
  sai, tonfas e chakrams; estocada com as duas mãos para lanças e tridentes; ceifada para foices; estocada de
  esgrima para florete e guarda-chuva; saque rápido para a katana; estalo para chicote e incensário; tocar para
  harpa, flauta, sino, tambores e concha; empurrão de escudo; chute.
- **Arco sem passar pela cabeça**: a pose de puxar a corda foi refeita — a mão do arco acompanha a flecha e as
  mãos ficam afastadas do rosto (medido: mãos a pelo menos 20 cm da cabeça e flecha a pelo menos 10 cm do corpo).
- **Corrente que não atravessa o corpo**: a corrente da kusarigama (e da âncora) agora bate no corpo da personagem
  (tronco, cabeça, coxas, canelas, braços) e passa por fora. Medido em 156 quadros no jogo: nenhuma vez dentro.
- **Arma não entra no corpo**: durante os golpes, se a lâmina ou a haste for entrar no corpo, o pulso gira o
  mínimo para ela passar por fora. Vários golpes antigos também foram ajustados (arremesso, salto, rolamento,
  espada, foice, adagas).
- Configurações → Modelo de teste: novos grupos (Punhos, Par de lâminas, Hastes e foices, Esgrima, Katana, Chicote,
  Instrumentos, Escudo).
- Testado no navegador (Chromium), offline: as 78 armas com seu jeito de segurar (parada, andando, correndo, ao
  atacar sai e depois volta), mão esquerda no cabo nas armas de duas mãos, kusarigama, arco, besta, bumerangue e
  âncora; online (servidor local, dois navegadores, personagens só do teste) o outro jogador vê o modelo, os golpes
  e a corrente. Medição automática de "arma dentro do corpo" em todos os 41 golpes.
- **Limites conhecidos**: em alguns quadros rápidos ainda pode haver um raspão de poucos centímetros (por exemplo:
  a borda do escudo perto do queixo, a flecha encostando na perna no começo do tiro, a lâmina no meio do
  rolamento). Algumas armas ainda dividem o mesmo golpe com outras da mesma família. Não testado em iPhone de
  verdade (só no Chromium).

## Novidades da 4.9 — Física e lógica nas armas (arco, besta, kusarigama e armas arremessadas)
- **Arco** (Arco do Caçador, Arco Longo Élfico, do Sol Poente, do Vendaval): animação própria no modelo de teste.
  Ela fica de lado para o alvo, levanta o arco na mão esquerda, encaixa a flecha, puxa a corda até o rosto, segura
  a mira e solta (a mão escapa para trás). A **corda estica de verdade até a mão** enquanto ela puxa, e a flecha
  **sai da mão** ao soltar e só volta quando ela pega outra. O tiro para o alto (chuva de flechas) inclina o corpo
  para trás. Antes o arco usava a animação de arremesso — parecia jogar uma pedra.
- **Besta**: encostada no ombro, a mão esquerda apoia a frente da arma, mira e dá o **coice** no disparo. O desenho
  da besta foi corrigido (os braços do arco ficavam de pé, como um arco-íris; agora ficam deitados, presos à coronha).
- **Flechas e virotes** caem um pouco com a distância (a ponta acompanha a curva) e **ficam cravados** no chão ou
  na criatura por alguns segundos.
- **Kusarigama**: **corrente com física** entre o cabo da foice e o peso — pendurada entre as mãos, balança quando
  ela anda e cai com a gravidade. O peso **sai da mão esquerda** no arremesso, a corrente estica até ele, ele dá
  um tranco no fim e volta para a mão. No golpe pesado, o peso gira em volta dela preso na corrente.
- **Esperar a arma voltar**: com o peso da kusarigama, o bumerangue, a âncora ou o machado arremessado ainda no ar,
  **não dá mais para golpear** — ela fica puxando a corrente (kusarigama) ou com a mão pronta para pegar. Se você
  apertar atacar nesse meio tempo, o golpe fica guardado e sai assim que a arma volta, continuando o combo.
  A arma arremessada some da mão enquanto voa e volta para a mesma mão (antes voltava para o meio do corpo).
- **Corrente da Âncora**: a âncora arremessada também leva uma corrente com física até a mão.
- Configurações → Modelo de teste: novos grupos "Arco" e "Besta" e as poses de espera.
- Testado no navegador (Chromium), offline: kusarigama (corrente cai e estica, peso sai e volta, atacar com o peso
  no ar não golpeia, golpe guardado sai depois), bumerangue e âncora (mesma regra), arco (corda puxada, flecha sai
  da mão, flecha cravada no chão), besta; também com o boneco antigo (modelo de teste desligado). Online (servidor
  local, dois navegadores, personagens só do teste): o outro jogador vê o peso da kusarigama sair da mão, voar,
  a corrente esticar e ela puxando de volta; os testes de modelo/golpe/defesa/montaria continuam passando.
- **Limites conhecidos**: chakrams e leques de duas mãos (um em cada mão) continuam podendo atacar com a outra mão
  enquanto um voa. Outras armas de longe (cartas, bombas, funda) ainda usam a animação de arremesso.
  A regra de esperar a arma voltar é conferida no aparelho de cada jogador (o servidor continua conferindo o dano).
  Não testado em iPhone de verdade (só no Chromium).

### 4.8.2 — Troca de arma e jeito de segurar cada arma
- **Correção**: ao trocar de arma (ou tirar a arma), a arma antiga não fica mais na mão da personagem de teste.
- **Jeito de carregar** (parada e andando): cajados e lanças em pé, montantes e machados grandes inclinados para cima,
  espadas e machados de uma mão com a ponta um pouco para baixo, lanternas/sinos/incensários pendurados,
  harpa e guarda-chuva para cima. Ao golpear, a inclinação some suavemente e vale o golpe feito à mão.
- Testado no navegador (Chromium): 7 armas trocadas em sequência + sem arma, mãos só com a arma atual; fotos conferidas.
- Limite conhecido: nem todas as 84 armas especiais foram conferidas uma a uma nesta versão; as de modelo incomum
  usam o jeito do seu tipo (uma mão, duas mãos, haste, cajado).

## Novidades da 4.7 — Modelo de teste (personagem com animações)

- **Personagem novo**: o modelo `assets/models/heroina.glb` (esqueleto e 6 animações) substitui o boneco gerado por
  código em todos os personagens — o seu e o dos outros jogadores.
- **Criar personagem pede só o nome**: raça, pele, cabelo, estilo, roupa e arma inicial ficam no padrão (humano, espada).
  As opções não foram apagadas: ao desligar o modelo de teste elas voltam.
- **Animações automáticas**: parada (Idle_6), andando (Walking), correndo (Running, segurando correr), pulo
  (Jump_Over_Obstacle_2_inplace) e investida (Standard_Forward_Charge_inplace) nos ataques e na esquiva. Nadando, o
  modelo se inclina e anda devagar; derrotado, deita. No barco, na montaria e coletando fica parado.
- **Configurações → Modelo de teste**: liga/desliga o modelo e tem um botão para cada animação do arquivo (inclusive
  "Andando 2", que não é usada no automático). A animação escolhida repete até você andar, atacar ou esquivar.
- A arma vai na mão direita do modelo; a segunda arma (armas duplas) vai na mão esquerda — o ângulo dessa segunda
  arma ainda não foi conferido em imagem. Armaduras, capacetes, cosméticos e a raça
  não aparecem no modelo de teste (ele não tem essas peças). Os golpes continuam os mesmos: só o visual mudou.
- O arquivo traz a altura do quadril numa escala diferente nas animações; o jogo usa só as rotações dos ossos.
- **Página do Claude**: ela não aceita arquivos `.glb`, então o jogo usa uma cópia do modelo embutida em
  `js/content/heroina_glb.js` (gerada com `node tools/glb-para-js.cjs assets/models/heroina.glb js/content/heroina_glb.js`).
- **Outros modelos**: troque `assets/models/heroina.glb` (e gere de novo a cópia embutida) mantendo os nomes de ossos `mixamorig:*` e os nomes das
  animações (lista em `js/hero.js`, `HERO_CLIPS`).

## Novidades da 4.6 — Navegação (ilhas maiores, barcos e o Mar Aberto)

> **4.6.1**: se o jogo não conseguir abrir num navegador, a tela de carregamento agora mostra o erro e o arquivo
> (e um botão "Tentar de novo") em vez de ficar parada. Os arquivos novos da 4.6 foram reescritos para funcionar
> também em iPhones mais antigos.
- **Ilhas maiores:** todas as ilhas cresceram para fora (cerca de 15%). O litoral avançou sobre o mar raso; vilas, portos,
  missões, baús e criaturas continuam no mesmo lugar. Rios, lagos, pântanos e baías foram preservados. Nos Picos de Aeris
  cada platô flutuante ficou maior. As masmorras não mudaram.
- **Barcos no porto:** o barqueiro/pescador de cada ilha agora tem a opção **"Porto: barcos e viagens"**:
  - **Comprar barcos prontos** (7): Bote do Pescador, Saveiro das Marés, Caravela Dourada, Drakkar Rubro, Corsário Negro,
    Galeão Real e Barca de Coral — cada um com preço, nível e casco (velocidade e manobra) próprios.
  - **Barco Personalizado + Estaleiro:** troque o **casco** (Bote, Saveiro, Caravela, Drakkar ou Galeão), a cor do casco,
    a cor dos detalhes, a **vela**, o **emblema** da vela, a **carranca** da proa e a **bandeira**, com prévia na hora.
    O casco custa o preço dele; cada outra troca custa 150 de ouro.
  - **Meu barco:** escolha qual dos seus barcos usar. O seu barco fica amarrado ao lado do píer de cada ilha.
- **Mar Aberto:** "Zarpar com meu barco" leva ao mar que liga todas as ilhas. Use o direcional (ou WASD) para pilotar;
  correr (Shift) solta toda a vela. Cada ilha aparece no horizonte com nome, nível e distância; o cais tem um **anel dourado**:
  chegue nele e toque em **Atracar**. Navios de pescadores, gaivotas, rochas e a fumaça do Vulcão completam o mar.
  Outros jogadores no mar aparecem com o barco deles.
- **O Redemoinho e a Ilha do Céu:** no meio do mar gira o Redemoinho, embaixo dos Picos de Aeris. Entre nele com o barco:
  ele gira o barco, afunda e **arremessa você para o alto** — você cai lá de cima nos Picos de Aeris. Essa é a única forma
  de chegar à Ilha do Céu pela primeira vez. Depois da primeira chegada, a viagem rápida até ela fica liberada.
  Continuam valendo nível 70 e a visita ao Deserto de Sahrim (sem isso, o Redemoinho cospe o barco para longe).
  Em Aeris, a Guardiã Ione oferece "Descer até o mar com meu barco".
- **Viagem rápida continua:** no porto, "Viagem rápida" abre a mesma tela de viagem de antes (sem precisar de barco).
- **Servidor (online):** compra e reforma só perto do porto, preço e nível conferidos no servidor; configuração do barco
  validada; só se zarpa com barco e a partir do porto; só se atraca perto do cais; Aeris pela primeira vez só pelo
  Redemoinho; velocidade no mar limitada; o barco que os outros veem é o que o personagem realmente tem.

## Novidades da 4.5 — Arsenal Lendário (51 armas novas)
Cada arma nova tem **estilo de luta próprio** (combo + golpe pesado), **animações novas**, um **modelo 3D novo** e uma
**Especialidade** (bônus que depende da situação). Passe o dedo/mouse sobre a arma no inventário para ver o Estilo e a Especialidade.

- **Tipos novos de arma:** arcos (com flecha na mão e arco na outra), besta, funda, chicotes, manoplas, garras, sais, tonfas,
  kusarigama, chakrams, bumerangue, arpão, alabardas, glaives de duas lâminas, picareta de guerra, martelo da forja, âncora na corrente,
  espada e escudo, sabre, khopesh, sombrinha de duelo, cartas, sino, harpa, flauta, tambores, concha, lanterna, espelho, ampulheta,
  varinha, incensário, cetro, ankh e mais.
- **Animações novas:** puxar o arco, tiro para o céu, mirar a besta, chicotada, socos, gancho, chute, mortal para trás, dedilhar,
  badalar, arremessar por baixo, pancada de escudo, salto com o bastão, rezar, bater os tambores e o bote.
- **Golpes novos:** bombas em arco, chuva de flechas, bigorna e âncora caindo do céu, lança de luz, cartas que ricocheteiam,
  notas musicais que perseguem, bolhas que estouram, enxame de escaravelhos, círculo de fadas, redemoinho d'água, nuvem de brasas,
  areia que desacelera o tempo, chakrams que voltam para a mão e muito mais.
- **Especialidades (exemplos):** *Olho de Águia* (+dano a 9 m ou mais), *Mata-Gigantes* (+dano em chefes e elites), *Ceifar*
  (+dano em quem está com pouca vida), *Ritmo* (+dano a cada acerto seguido no mesmo alvo), *Primeiro Tiro* (+dano em alvo com vida cheia),
  *Sangue Quente* (+dano com pouca vida), *Melodia* (cura uma parte do dano), *Martelar* (recupera energia), venenos, queimaduras e lentidão.
  Tudo é calculado pelo servidor quando você joga online (distância, vida do alvo e acertos seguidos são conferidos lá).
- **Onde conseguir:** lojas de cada ilha (comum, incomum e raro), chefes (épico e lendário) e a troca de Emblemas do Herói no Nexus
  (Foice do Eclipse e Glaive dos Ecos). As armas vão do nível 2 ao 80.
- Nada antigo foi removido: as armas existentes continuam com os mesmos estilos.

## Novidades da 4.4 — Três ilhas novas e o Nexus dos Heróis
O nível máximo sobe de **50 para 80**. A viagem de barco (Viajar) leva às novas regiões depois de visitar Eldoria.

**Ilha das Marés Partidas (níveis 50–60)** — praias, recifes de coral, mangue, uma lagoa com a Fossa Abissal, o farol com feixe giratório,
a Enseada Pirata e o Cemitério de Navios. Vila **Porto Coralino** com doca, mercado e NPCs com missões.
- 8 criaturas novas (piratas afogados, sereias abissais, arpoadores fantasmas, golems de coral, medusas elétricas, caranguejos…).
- Chefes regionais **Capitão Tormenta** e **Kraken Rei**; masmorra **Leviatã Naufragado** (58–60) com o chefe **Leviatã Ancestral**.
- Eventos: Abordagem em Porto Coralino, Caranguejo Ancião, Baú à Deriva, Maré de Algas Douradas. Montaria nova: **tartaruga das Marés**.

**Deserto de Sahrim (níveis 60–70)** — dunas, mesas vermelhas, oásis, um mar de vidro, o Vale das Tumbas, o Templo do Sol com a esfinge,
os Colossos e uma cidade-miragem translúcida. A grande **pirâmide** com a avenida dos chacais guarda a masmorra
**Pirâmide do Sol Negro** (68–70, chefe **Sol Negro**). Chefes regionais **Esfinge Eterna** e **Faraó Akhenrah**.
- Eventos: Ataque ao Oásis, Verme Colossal, Caravana Soterrada, Chuva no Deserto. Montaria nova: **camelo de Sahrim**.

**Picos de Aeris (níveis 70–80)** — platôs flutuando sobre um mar de nuvens, pontes de pedra, a Cidadela com torres e agulha,
o ninho dos grifos, o Templo da Tempestade (com relâmpagos), a Forja Estelar, o Observatório, o Trono dos Ventos,
jardins suspensos com cachoeiras e uma ponte de arco-íris. Masmorra **Cidadela das Estrelas** (78–80, chefe **Astraea, a Estrela Caída**).
Chefes regionais **Aethon, o Grifo-Rei** e **Tempestarion**. Montaria nova: **grifo**.
- Eventos: Cerco a Porto Celeste, Grifo Ancião, Meteoro no Bosque, Primavera Suspensa.

**Nexus dos Heróis (a partir do nível 50)** — o ponto de encontro dos jogadores de nível alto: praça com a estátua do herói,
taverna, Salão dos Campeões, mercado, forja e mirante.
- **Coliseu dos Ecos**: gaste um *Selo de Desafio* e invoque um de 4 campeões nível 80 (Valdris, Quimera Primordial, Arconte do Vazio,
  Titã de Aethra). Ele fica 12 minutos na arena; um desafio por vez, e todos os jogadores do Nexus podem ajudar.
- **Provação dos Ecos** (masmorra personalizada): escolha o tema (Marés, Sahrim, Aeris ou tudo misturado), a dificuldade
  (1 a 5 estrelas, níveis 72–84) e regras extras (Horda, Fúria, Elites, Chefe Duplo, Armadilhas). Mais difícil = baú melhor e mais Emblemas.
  Em grupo, todos entram na mesma Provação. O servidor confere a configuração (não dá para inventar regras).
- **Chefes de evento da Fenda**: Vorthak, o Devorador de Mundos, e Morvenna, Rainha do Vazio, se revezam (a cada 2 horas, online).
- **Emblemas do Herói** e a **troca com Brom, o Intendente**: Selos, poções, o conjunto do Herói (elmo, diadema, couraça, gibão, manto,
  anel, amuleto) e a montaria grifo.
- **Mural de Grupos** (online): anuncie o que quer fazer (Coliseu, Provação, chefe, masmorra…) e encontre companheiros. Os anúncios somem em 15 minutos.
- **Gestos**: acenar, aplaudir, dançar, reverência, comemorar, sentar, rir e apontar — quem está perto vê.

Também na 4.4: missões e campanha das 4 regiões (capítulos novos), 30 textos de história, 48 locais para descobrir, baús, pontos de coleta
e de pesca próprios, músicas e sons de ambiente de cada ilha, e **22 conquistas novas** (visitas, chefes, Coliseu, Provação, nível 80).

## Novidades da 4.3 — Remodelagem visual
- **Montarias novas**: as 8 montarias foram refeitas — corpo arredondado, pescoço, cabeça com focinho, olhos e orelhas, pernas com joelho e casco, crina, cauda (felpuda no lobo e na raposa), galhada no cervo, presas no javali, espinhos no lagarto e uma **sela de verdade** (manta colorida com barra dourada, assento, estribos).
- **Galope animado**: pernas em pares com o joelho dobrando, corpo subindo e descendo, pescoço e cauda balançando; parada, a montaria respira devagar.
- **Luz do dia e da noite**: noites com luar azulado (dá para enxergar), entardecer mais alaranjado e a névoa noturna da Ilha das Almas mais leve (não deixa mais a tela cinza).
- **Rostos**: personagens e NPCs ganharam branco dos olhos com brilho, sobrancelhas da cor do cabelo e boca.
- **Interface**: janelas, abas, botões, espaços da barra e do inventário com relevo e brilho; título dourado no menu; ícone na aba do navegador.
- Menu inicial mostra a versão certa (4.3).
- **4.3.1**: corrigida a tremedeira das pernas da montaria e da cauda/asas das raças ao começar a andar ou mudar de direção (a animação agora acumula o passo em vez de recalcular pelo relógio).

## Novidades da 4.2 — Raças

Na criação do personagem escolha entre **8 raças**, cada uma com bônus, penalidades e um visual bem diferente:

| Raça | Bônus | Penalidades | Visual |
|---|---|---|---|
| Humano | +1 em todos os atributos, +15% XP de profissões | −15% de dano crítico | corpo padrão |
| Elfo da Bruma | +3 AGI, +2 INT, +2 PRE, +8% velocidade | −2 VIT, −5% vida | alto e esguio, orelhas longas, diadema |
| Anão das Rochas | +4 VIT, +2 FOR, −8% dano recebido, +20% coleta | −3 AGI, −10% velocidade | baixo e largo, barbona trançada, narigão |
| Orc | +5 FOR, +2 VIT, +10% dano físico | −4 INT, −2 ESP, −15% dano mágico | grande, pele verde, presas, ombreiras de osso |
| Dracônico | +3 FOR, +3 INT, +10% vida | −2 AGI, −20% regen. de energia, esquiva mais cara | escamas, chifres, focinho, crista, cauda |
| Felídeo | +4 AGI, +2 PRE, +5% crítico, esquiva mais barata | −2 VIT, −6% vida | orelhas e cauda de gato, bigodes, olhos felinos |
| Feérico | +4 ESP, +3 INT, +20% cura, +15% regen. de energia | −4 FOR, −15% vida | pequeno, asas luminosas que batem, antenas |
| Errante | +3 ESP, +1 VIT, +60% regen. de vida | −1 FOR, −25% cura, −4% velocidade | olhos de alma, mandíbula de osso, chamas espectrais |

- Os efeitos são calculados pelo **servidor** (rules.js → computeStats); o navegador não consegue trocar a raça.
- Personagens criados antes da 4.2 escolhem a raça **uma única vez** na aba **Visual**.
- Cada raça tem a sua paleta de 8 tons de pele/escamas/pelagem. Outros jogadores veem a sua raça.

## Novidades da 4.1 — Armas Elementais e Pincel dos Sonhos
- **5 armas elementais:** Adagas de Gelo, Escudo Trovoada, Luvas de Fogo, Tridente dos Mares e Maça da Terra.
  - Raridade aleatória; vendidas nas lojas e com chance de cair de criaturas.
  - Cerca de 3% delas escondem uma **Condição Oculta**: depois de 150 pontos de abates a arma desperta.
  - A maestria libera 3 **habilidades secretas** (Z, X, B) com 1.500, 5.000 e 12.000 pontos.
- **Pincel dos Sonhos:** kit fixo de três habilidades.
  - **Desenhar:** você pinta, descreve o ataque e a IA transforma tudo numa habilidade com o seu desenho. Desenhos e textos inapropriados custam 25% da vida e 1 minuto de bloqueio.
  - **Traço Vivo:** uma reta vira parede de chamas; um círculo cura.
  - **Tinta Branca:** cega jogadores por 3 s e paralisa criaturas por 1,5 s.
- Guia completo, custos da IA e testes em **[ARMAS-ELEMENTAIS.md](ARMAS-ELEMENTAIS.md)**.
- A IA é opcional e precisa de `ANTHROPIC_API_KEY` no painel do servidor. Recomendo `AETHRA_AI_MODEL=claude-haiku-5-5`.

## Novidades da 4.0 — Além do Arquipélago (em andamento)

O andamento completo, fase por fase, com o que está pronto, parcial e por fazer, está em **RELATORIO_4.0.md**.

- **Continente de Eldoria (níveis 40–50):** um continente de 760 m (as ilhas têm 440 m) com 14 áreas e 4 segredos: Porto de Eldoria, Vila de Valedouro (capital, castelo do Rei Aldren), Campos Dourados (moinho), Floresta dos Gigantes, Lago Sereno, Montanhas de Gelo, Fortaleza de Arvend, Ruínas de Calther, Estrada dos Mercadores, Mina dos Anões, Vale das Flores, Bosque das Fadas, Torre do Horizonte e Trono da Coroa Antiga. Chega-se pelo barco da Barqueira Sael (Ilha das Almas) a partir do nível 40.
- **8 NPCs:** Rei Aldren, Capitã Elara (viagens), Mestre Borin (forja), Selene (alquimia, Calther), Tavin (mercador que percorre a estrada), Aria (Bosque), Kael (desafios) e Veyra (aparece conforme a história).
- **8 criaturas e 2 chefes regionais:** Lobos de Prata, Ursos das Montanhas, Arqueiros de Eldoria, Guardiões da Floresta, Gárgulas Antigas, Fadas Corrompidas, Cavaleiros da Coroa e Dragões Jovens; Rei das Raízes e Sentinela da Coroa (fases e invocações).
- **Campanha “O Despertar dos Antigos”:** 20 missões em 6 capítulos (começa com Nym na Ilha das Almas), escolhas de diálogo gravadas pelo servidor (algumas mudam falas e recompensas), cenas curtas que podem ser puladas e o Diário › História. Mais 16 missões regionais.
- **Nível máximo 50:** a curva até o 40 não mudou; do 40 ao 50 cada nível custa 4×.
- **Servidor mais autoritativo:** energia, vida, golpes inimigos, missões (aceitar/conversar/abates) e recompensas de quem cai da conexão são conferidos pelo servidor.
- **Armaduras de Assinatura (150 peças):** três espaços novos no personagem (**Luvas, Perneiras e Botas**, além de Capacete e Peitoral) e 30 peças de cada. Cada peça tem um efeito próprio e uma contrapartida (ex.: *Couraça do Berserker de Cinzas* — +20% de dano abaixo de 50% de vida, mas +8% de dano recebido nessa faixa). Os números acompanham o nível de quem veste, então não existe "a melhor": é escolha de estilo. São 10 afinidades (Fera, Maré, Brasa, Sombra, Aurora, Engenho, Raiz, Tempestade, Alma e Festa); algumas peças crescem com peças da mesma afinidade, outras com afinidades diferentes. Cada ilha vende 30 peças (filtro por tipo na loja), e elas também caem de criaturas. Os efeitos são calculados pelas mesmas regras no navegador e no servidor (online, o servidor decide), e os atributos secundários têm limites. Catálogo completo em **ARMADURAS.md**.

## Arsenal Vivo — cada arma luta do seu jeito
Todas as 39 armas têm um **estilo próprio** (combo, golpe pesado, animações e efeitos). Exemplos:
- **Cajado de Aprendiz**: continua igual (orbes que perseguem o alvo).
- **Cajado da Geada — Nevasca**: sopro gélido em cone; o 3º golpe ergue o cajado e a neve explode em volta; o pesado cria uma nevasca que segue você e congela no fim.
- **Presa de Ignarok — Presas de Magma**: duas lâminas, cinco cortes muito rápidos, explosão de lava e um tornado de magma que atravessa os inimigos.
- Florete (Mil Estocadas), Montante (salto esmagador), Lâmina Rúnica (espadas espectrais), Espada de Obsidiana (trilha de lava), Espada de Eryndor (avanço-relâmpago), Lâmina Prismática (fragmentos em órbita + raio), Machado de Guerra e Sentinela (arremesso que volta), Rachador Titânico (salto até o alvo), Machado de Batalha (redemoinho), Cutelo (Execução), Machado de Magma (gêiser), Cajado de Cristal (lanças perfurantes), Cajado das Raízes (espinhos sob o alvo), Cetro do Vulcão (meteoros), Cajado de Lúmen (raio de luz e sol), Grimório (mísseis e páginas giratórias)...
- **9 armas novas**: Adagas Gêmeas, Mangual Estelar, Lança das Marés, Cajado da Tempestade, Martelo do Trovão, Leques do Vendaval, Foice Sombria, Katana da Lua e Orbe do Vazio (lojas das ilhas e Sandbox).
- O estilo aparece na descrição da arma ("Estilo: ...").
- **Empunhadura corrigida**: o ângulo da arma é calculado em relação ao mundo; espadas ficam em guarda, cajados de pé ao lado do corpo (sem atravessar o braço), armas de duas mãos com as duas mãos, adagas/leques uma em cada mão, o orbe flutua sobre a mão.

Segurança: os kits ficam em `js/content/kits.js`, usado pelo jogo e pelo servidor. Online o navegador só informa *qual evento de qual golpe* acertou; o servidor confere o ritmo da arma, a janela de tempo do golpe e o limite de acertos de cada evento por inimigo, e calcula o dano. Outros jogadores veem os efeitos dos seus golpes (só visual).

## Novidades da 3.0 — O Despertar do Mundo
- **Ilha das Almas Perdidas (níveis 30–40)**: 14 locais. Vila de Lúmen, Ruínas de Eryndor, Coração da Ilha, Floresta dos
  Antigos, Cemitério dos Reis, Lago das Almas (lagos luminosos), Biblioteca, Torre, Santuário de Aurelion, Jardim,
  Mirante, Abismo, gruta secreta e pedras flutuantes. A névoa sobe à noite.
  - Criaturas: Besta da Floresta, Espírito Errante, Guardião Rúnico, Arqueiro Esquecido, Criatura Cristalina e
    Sentinela Antiga; **Aurelion** (chefe da ilha) e **Seraphel** (chefe mundial).
  - NPCs: Lyra, Eron, Thoren (forja), Maelis (loja), Nym (especializações e altar), Barqueira Sael (viagem) e moradores
    com rotina de dia/noite. Viagem: nível 28+, depois de visitar o Vulcão.
  - 14 missões novas na ilha e 9 nas ilhas antigas (46 no total), divididas em categorias: principais, secundárias,
    exploração, profissões e especiais.
- **Masmorras 3.0**: Biblioteca Esquecida (30+) e Abismo Cristalino (35+), cada uma com tema próprio.
  - Biblioteca: quebra-cabeça de três runas com inscrição-dica e baú secreto revelado pelo quebra-cabeça.
  - Abismo: plataformas fixas e móveis sobre o vazio (cair devolve com dano) e pilares de cristal que selam a porta do chefe.
  - O progresso da instância é compartilhado pelo grupo e guardado pelo servidor; quem reconecta reencontra o estado.
  - Tela de conclusão ao derrotar o chefe.
- **Combate 3.0**: o navegador envia o golpe (sequência do combo, golpe carregado, habilidade); **o servidor calcula o
  dano**, incluindo críticos, elementos, resistências e estados (queimadura, congelamento, lentidão, sangramento…).
  Também há combos perfeitos, interrupção, esquiva e bloqueio perfeitos, recarga e custo validados.
- **Especializações** Combatente / Arcanista / Guardião: 18 talentos, 3 habilidades exclusivas e uma aura visível aos
  outros jogadores. Redefinição com Nym (ouro) ou com o Tomo do Recomeço.
- **8 montarias**: velocidade fora de combate, tecla V ou botão “Montar”, visíveis online.
  Bloqueadas em masmorras; você desmonta ao lutar, nadar ou receber dano.
- **Personalização**: penteados, cores, rostos, chapéus, capas, máscaras, acessórios e efeitos, liberados por conquistas,
  relíquias e eventos. **Transmutação Visual** (guarda-roupa) e **títulos**, vistos pelos outros jogadores.
  Tudo é só visual: nada dá vantagem.
- **71 conquistas** em 10 categorias, **Bestiário** por ilha com recompensa de página completa, coleção de equipamentos,
  **26 descobertas** (diários, inscrições, mapas, estátuas) e **relíquias** com recompensas.
- **Diárias e semanais** renovadas pela meia-noite UTC (relógio do servidor online).
- **Calendário** com Festival das Lanternas (NPC Aya, também offline), Caçada das Criaturas Raras e Invasão do Arquipélago.
- **Chefes mundiais** Ignarok, **Nyxara** e **Seraphel**: horários fixos, vida compartilhada, fases, recompensa por
  participação (≥1% do dano ou 8 acertos confirmados) e registro das derrotas.
- **Correio**: ouro e até 3 itens; funciona com o destinatário offline. Os anexos ficam em custódia no servidor e são
  recebidos uma única vez; anexos vencidos voltam ao remetente.
- **Guildas 3.0**: nível e XP, cofre de ouro e itens com registro, emblema, descrição, mural, histórico, 4 cargos com
  permissões configuráveis pelo líder, transferência de liderança, missões semanais e conquistas de guilda.
- **Mercado 3.0**: busca, filtros por categoria, ordenação, favoritos, histórico pessoal, gráfico de preços por item,
  aviso de venda e expiração (o item volta pelo correio). Não há compra com dinheiro real.
- **Encantamento** (Altar de Encantamento em Lúmen): 11 encantos em 3 níveis, limitados pelo nível da profissão.
  **Qualidade** de itens produzidos, de Comum a Obra-prima. **5 conjuntos** com bônus de 2, 4 e 5 peças.
  Armas **lendárias** com traços.
- **Rankings** de nível, conquistas, profissões, chefes, exploração, masmorras e guildas. Mostram só nome do personagem e
  pontuação.
- **Interface**: notificações discretas, indicador de latência, aviso “Aguardando o servidor…”, painéis Diário, Coleção,
  Especializações e Visual, e Social com abas.
- **Reconexão automática**: até 8 tentativas com espera crescente. A sessão é retomada, a região reentrada e as operações
  pendentes reenviadas com o mesmo identificador; o servidor nunca aplica a mesma operação duas vezes. Pacotes atrasados
  (revisão antiga) são ignorados. Nada é dado como concluído antes da confirmação do servidor.
- **Áudio**: ambiente por ilha (vento, mar, fogo, sussurros), trilha com escala própria de cada ilha, novos efeitos e
  4 volumes separados. O som só começa após o primeiro toque, como exige o iOS.
- **Configurações e acessibilidade** (salvas): **limite de FPS** (sem limite, 30, 45, 60, 90, 120 ou 144; um limite igual ou maior que o ritmo entregue pelo navegador não descarta quadros; o contador de FPS mostra também quantos Hz o navegador está entregando — no iPhone, o Modo Pouca Energia ou o próprio sistema pode travar em 30), distância de visão, quantidade de efeitos, escala da interface, tamanho do
  texto, alto contraste, menos tremor, menos efeitos, ocultar minimapa/registro/nomes/números de dano/notificações,
  tamanho e opacidade dos botões de toque, joystick travado.
- **Migração**: saves 2.0 são convertidos automaticamente. A cópia original fica em `aethra_save_v1_backup_v2` no
  navegador e o servidor mantém backups em `server/data/backups/`. Aparências antigas são convertidas para a nova
  paleta, segredos já usados viram bônus registrados e conquistas já merecidas são concedidas.

## Recursos da 2.0 (mantidos)
- **Ilha das Brumas (níveis 10–20)**: Posto dos Exploradores, Floresta Ancestral, Pântano Sombrio, Lago Profundo,
  Ruínas de Aeloria, Caverna dos Ecos, Montanha Nebulosa, Templo Submerso, cachoeira e altar secretos (10 locais).
  Aranhas, sapos, cavaleiros afogados, espectros (só à noite), Hidra (chefe).
- **Ilha do Vulcão Rubro (níveis 20–30)**: Vila Cinzaforte, Cratera, Rio de Lava (dano ao pisar), Minas Abandonadas,
  Ruínas de Pyros, Grande Forja, Cavernas Minerais, Portões do Coração, fontes termais e obelisco secretos (10 locais).
  Salamandras, diabretes, golens de magma, mineradores corrompidos, Colosso de Obsidiana e **Ignarok** (chefe mundial).
- **Viagem**: barqueiros Ivo, Maren e Brask; bloqueio por nível (Brumas 9+, Vulcão 18+ e ter visitado as Brumas);
  tela de transição; a região atual é salva.
- **Masmorras cooperativas**: Templo Submerso (14+) e Coração do Vulcão (24+): salas com portões, armadilhas,
  baús, chefes (Oráculo Afogado, Forjador Ancestral). Online, cada grupo recebe sua própria instância.
- **Profissões (1–30)**: mineração, corte de madeira, ervas, pesca (minijogo de tempo), ferraria, alquimia, carpintaria
  e culinária, com 30 receitas e estações (bigorna, alambique, bancada, fogueira) nas três ilhas.
- **Equipamentos**: amuleto e relíquia (novos espaços), raridade **Lendária**, armas leves/pesadas e elementais,
  armaduras com peso (velocidade/esquiva), comidas e elixires com efeitos temporários. **13 novas habilidades** (25 no total).
- **Eventos dinâmicos**: invasões, criaturas raras, tesouros, escolta de carroça, floradas e chefes despertos.
- **Clima e dia/noite** (relógio compartilhado): chuva, tempestade com relâmpagos, neblina, estrelas, criaturas noturnas.
- **Mapa por ilha** com progresso de descoberta e **recompensa de exploração**; inventário com **filtros e busca**.
- **Online**: contas, 3 personagens por conta salvos no servidor, avatares completos dos outros jogadores (aparência,
  equipamento, animações de ataque/esquiva/coleta, projéteis, vida e nome), inimigos compartilhados com vida no
  servidor e recompensa por participação, grupo (até 5, XP dividida, HUD), guildas persistentes (líder/oficial/membro),
  chat geral/grupo/guilda/privado, troca com dupla confirmação e mercado com custódia.

## Segurança do servidor
- Senhas com **scrypt** e sal aleatório (nunca em texto puro). Sessões usam token aleatório de 256 bits, do qual só o hash
  é guardado. Bloqueio após tentativas erradas.
- **Economia autoritativa (3.0)**: ouro, XP, itens, profissões, conquistas, coleções, missões concluídas e baús são
  alterados **apenas pelo servidor** (`js/eco.js`, as mesmas regras usadas offline).
  - Cada operação tem um id único; repetições são ignoradas.
  - O servidor confere distância a baús, descobertas, segredos e estações, além de requisitos e custos.
- **Dano calculado no servidor**; valores de dano enviados pelo navegador são ignorados.
- Movimento com limite de velocidade e correção de posição.
- Limites de frequência para chat, golpes, economia, coleta, pesca, mercado, correio e consultas.
- Troca, mercado, correio e cofre da guilda funcionam em custódia, **tudo ou nada**.
- Registro de auditoria em `server/data/audit.log`, sem senhas nem tokens.

## Testes realizados (Chromium/Playwright, automatizados)
- **2 navegadores + servidor real**: jogadores se veem e a aparência é sincronizada.
  - Dano calculado pelo servidor: um golpe forjado com 999999 causou 10.
  - Compra repetida 3× com o mesmo id foi cobrada 1×.
  - Operação inexistente foi ignorada; baú distante foi recusado.
  - Correio: 3 pedidos de retirada entregaram o anexo 1×; uma carta enviada a destinatário offline foi encontrada ao voltar.
  - Mercado: duas tentativas de compra cobraram 1×.
  - Ranking só com nome e pontuação; chat limitado (5 de 30 mensagens).
  - Queda do servidor com reconexão automática, e a operação feita durante a queda concluída uma única vez.
  - Auditoria sem senha ou token; senha fora do banco em texto puro.
- **Ilha das Almas**: carrega em cerca de 5 s com 36 criaturas, 10 NPCs e 8 descobertas; a descoberta é registrada.
- **Masmorras**: a ordem errada das runas reinicia o quebra-cabeça; a ordem certa abre a porta e revela o baú secreto, que
  foi aberto. Queda no abismo devolve com dano; os pilares abrem a porta do chefe.
- **Migração 2.0 → 3.0**: backup criado, ouro, nível e itens preservados, aparência convertida, segredo registrado e
  configurações mantidas.
- **Arsenal Lendário (4.5)**: as 51 armas novas foram equipadas uma a uma no modo de testes; todas mostraram o modelo,
  fizeram o combo completo e o golpe pesado e causaram dano, sem erros no console. Online (servidor real local), 8 armas
  de tipos diferentes (arco, bombas, chakrams, sino, tambores, âncora, glaive e escaravelhos) tiveram os acertos aceitos
  e o dano calculado pelo servidor. As Especialidades foram conferidas com números (longe/perto, vida do alvo, acertos
  seguidos, chefes, cura e energia). Projéteis rápidos não atravessam mais o alvo nem erram à queima-roupa.
- **Navegação (4.6)**: todas as ilhas carregaram maiores, com início, renascimento, cais e barqueiro em terra firme.
  Offline: comprar barco, reformar no estaleiro, zarpar, navegar, atracar, Redemoinho (girar, afundar, ser lançado e cair
  em Aeris) e a recusa abaixo do nível 70. Online (servidor real local): o servidor recusou zarpar sem barco, ir direto a
  Aeris, atracar longe do cais, comprar longe do porto e configurações de barco inválidas; aceitou a compra, a navegação,
  a atracação nas Brumas e o Redemoinho até Aeris; outro jogador viu o barco personalizado; a viagem rápida continuou
  funcionando. No celular, comprar, navegar com o joystick e atracar foram testados em **emulação** de Pixel 7 (paisagem)
  no Chromium, não em aparelho físico.
- **Animações feitas à mão (4.8)**: offline, no jogo: espada (golpe 1, golpe 2 encadeado, pesado), machado (golpe e
  giro), arma de duas mãos (mão esquerda no cabo), cajado (disparo), defesa, rolamento, montada parada e galopando e
  parar de galopar — em todos o dano saiu a até ~0,1 s do impacto da animação (o navegador de teste roda a poucos
  quadros por segundo). O painel mostra as 20 animações e toca cada uma. Online (servidor real local): um jogador vê o
  golpe, a defesa e a montaria do outro com as animações novas (a montaria foi colocada direto na tela de quem via,
  porque o servidor só aceita animal que o jogador possui). Cada animação também foi conferida quadro a quadro em
  imagens; a montaria em 7 animais diferentes.
- **Modelo de teste (4.7)**: criação só com o nome, o modelo aparece na prévia e no jogo com a espada na mão e o boneco
  antigo escondido; parada, andando, correndo, pulo e investida trocam sozinhas; o painel toca cada animação e volta ao
  automático ao andar; desligar e religar o modelo funciona. Online (servidor real local): o servidor entrega o arquivo
  `.glb` e um jogador vê o outro com o modelo, andando e parando. Celular em **emulação** de Pixel 7 (paisagem): criação,
  joystick e painel de animações.
- **Celular**: interface testada em **emulação** de iPhone 13 (paisagem) no Chromium. **Não houve teste em iPhone
  físico** nem no Safari real.

## Estado das funcionalidades e limitações (honesto)
- **Parcial**: o movimento dos inimigos e o dano que o jogador recebe ainda são simulados no navegador, com limites no
  servidor. O progresso de missões de “derrotar/conversar” é acompanhado pelo navegador e validado ao entregar.
- **Parcial**: a energia das habilidades não é validada pelo servidor (custo e recarga são).
- **Parcial**: inimigos derrotados durante uma queda de conexão não dão recompensa.
- **Parcial**: na sala do abismo os inimigos não caem; só o jogador.
- **Não testado com vários jogadores ao mesmo tempo**: chefes mundiais, missões e cofre de guilda, instâncias de masmorra
  em grupo.
- **Trava de câmera**: só ajusta câmera, direção e mira assistida no navegador; o dano continua calculado pelas mesmas
  regras (no servidor quando online). Jogadores não são alvos da trava (não há PvP).
- **Não implementado**: shards/várias instâncias do mundo aberto, criptografia própria (use **wss://** via proxy TLS).
- **Armaduras moldadas (4.12)**: em poses muito abertas a barra de mantos/saias pode atravessar um pouco a perna; testadas
  só no Chromium (não em iPhone nem Safari de verdade).

## Estrutura
```
index.html, style.css
js/main.js          laço do jogo, regiões, viagem, masmorras
js/world.js         Ilha do Alvorecer + base comum das regiões
js/islands.js       Brumas, Vulcão, Ilha das Almas e masmorras (quebra-cabeças, abismo, pilares)
js/eco.js           regras da economia/progresso (mesmo código no navegador e no servidor)
js/ecoClient.js     envia operações ao servidor e aplica o resultado confirmado
js/rules.js         atributos, dano, estados, especializações (compartilhado com o servidor)
js/ui3.js           painéis e HUD da 3.0
js/look3.js         cosméticos, auras e montarias
js/models3.js       modelos das criaturas da 3.0
js/environment.js   dia/noite e clima
js/professions.js   profissões, pesca e produção
js/events.js        eventos dinâmicos
js/multiplayer.js   cliente de rede, avatares remotos, inimigos compartilhados, social
js/hero.js, heroBody.js   modelo de teste (corpos feminino e masculino), animações e cores da roupa
js/heroArmor.js     4.12: armaduras moldadas no corpo (monta, guarda e veste as peças; fila sem travar)
js/heroMesh.js      4.12: ferramentas de malha (corte, faixas, pintura, pesos de pele, simplificação)
js/content/heroArmorStyles.js  4.12: o desenho de cada estilo de peça (capacetes, peitorais, luvas, perneiras, botas)
js/enemies.js, combat.js, player.js, inventory.js, progression.js, quests.js, npcs.js, interface.js, save.js…
js/content/         dados da expansão (regiões, inimigos, itens, habilidades, profissões)
server/server.js    servidor autoritativo (Node + ws)
```
