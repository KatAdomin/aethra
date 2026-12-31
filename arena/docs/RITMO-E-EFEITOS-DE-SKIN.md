# Ritmo da luta e efeitos das skins

## Ritmo

Tudo sai de `shared/characters/pace.js`. A ficha de cada personagem continua com os números dela, e o arquivo multiplica todas juntas quando o jogo carrega. A tela, a simulação e os bots já leem o resultado. As fichas em `docs/PERSONAGENS-*.md` mostram a vida de antes; a que vale aparece no jogo, em Personagens.

| O quê | Mudança |
|---|---|
| Vida | × 1,3, mais 110 (vanguarda), 190 (duelista) ou 150 (estrategista). A média foi de 709 para 1081 |
| Dano de tudo | × 1 (vanguarda), × 1,22 (duelista) ou × 1,04 (estrategista) |
| Curas e escudos | × 1,35, ou × 1,6 para estrategistas |
| Acerto individual | `TRIM`: alguns % a mais ou a menos em vida, dano e cura, medidos em partidas (`docs/PERSONAGEM-41-E-BALANCEAMENTO.md`) |
| Vida de invocações e barreiras | × 1,5 |
| Golpe básico de perto | intervalo × 1,65, com mais peso por golpe (× 1,3 a 1,5, conforme a função) |
| Básico de média e longa distância | pente de 6 a 14 tiros e recarga de 1,25 a 1,8 s |

**Recarga.** Começa sozinha quando o pente acaba, com R ou com o botão ao lado do ataque. Durante ela não dá para atirar, mas as habilidades saem normalmente. Parado por 2,5 s, o pente se completa. A suprema também o enche. Os bots recuam enquanto recarregam.

**Personagem novo que atira** precisa de uma linha em `MAGS`: `[tiros, segundos]`. `npm test` avisa se faltar.

## Efeitos das skins

Toda skin Rara, Épica ou Lendária tem um tema em `client/src/effects/skins.js`. Ele troca as cores de todos os golpes e acrescenta peças só dele. É só visual.

- **Rara**: cores novas, partículas no acerto e nas habilidades, e um desenho no chão na suprema.
- **Épica**: o mesmo, e o rastro dos tiros também muda.
- **Lendária**: uma cena maior na suprema e um rastro discreto ao correr.

| Skin | Raridade | Tema | O que aparece |
|---|---|---|---|
| Casual (`character09`) | Rara | Noite de aposta | Golpes em neon azul e rosa, com fichas que saltam a cada acerto. |
| Combatente (`character01`) | Rara | Mangas arregaçadas | O azul vira ouro branco, com estilhaços de luz em cada golpe. |
| Combatente (`character09`) | Rara | Sangue quente | Brasa e fagulhas de forja no lugar da energia rosa. |
| Combatente (`character21`) | Rara | Vento do bambuzal | Rajadas verdes e folhas de bambu que acompanham a velocidade. |
| Inverno (`character34`) | Rara | Primeira neve | Cortes cor de vinho que deixam flocos no ar. |
| Casual (`character05`) | Rara | Chuva na janela | Cortes em azul-chuva, com gotas de luz e círculos de poça no chão. |
| Rua (`character07`) | Rara | Sinal fechado | O som sai em verde-ácido e preto, com traços de grafite a cada acerto. |
| Casual (`character11`) | Rara | Café com leite | O sangue vira cobre queimado e creme, em fitas que se desfazem no ar. |
| Casual (`character41`) | Rara | Algodão-doce | A luz fica rosa e as penas vêm com laços de brilho e corações. |
| Rua (`character16`) | Rara | Corrente de ouro | O fogo sai branco e dourado, e cada explosão espalha moedas e brilho. |
| Combatente (`character12`) | Rara | Tatame | Pancadas brancas e azuis que levantam poeira de treino. |
| Roqueiro (`character14`) | Rara | Bis no porão | Acordes em vermelho de amplificador, com faíscas de palheta. |
| Carmesim (`character17`) | Rara | Rosa em brasa | As raízes ficam rubras, e as pétalas queimam antes de cair. |
| Pedra (`character18`) | Rara | Fundo do abismo | A água vira cinza-ardósia e carrega pedras. O chão racha na suprema. |
| Punk (`character22`) | Rara | Gelo no amplificador | O gelo sai ameixa e prata, com faíscas de guitarra e cacos de vinil. |
| Quimono (`character24`) | Rara | Bairro das lanternas | O feixe vira luz de lanterna. Folhas de bordo caem e lanternas sobem na suprema. |
| Juiz (`character25`) | Rara | Sessão aberta | Golpes em vinho e marfim. Papéis do processo voam a cada acerto forte. |
| Roqueiro (`character29`) | Rara | Garagem | As águas-vivas brilham em verde-ácido, com notas e palhetas pulando no ritmo. |
| Mordomo (`character30`) | Rara | Jantar servido | Tiros em azul-porcelana e prata, com talheres girando e a mesa posta na suprema. |
| Roça (`character31`) | Rara | Tempo de colheita | O raio fica cor de trigo. Folhas, palha e flores pulam a cada golpe. |
| Retalhos (`character32`) | Rara | Caixa de costura | Botões, retalhos e linha colorida saltam de cada pancada. |
| Terno (`character36`) | Rara | Clube de jazz | Marfim, ouro e azul de óculos escuro. O chão vira teclado de piano na suprema. |
| Escocês (`character38`) | Rara | Terras altas | Recibos em tartã verde e vermelho, vento de charneca e cardos ao acertar. |
| Exército (`character39`) | Rara | Trincheira | Explosões em verde-oliva e laranja, com terra e estilhaços voando. |
| Inverno (`character04`) | Épica | Tarde de tricô | Pregos de açúcar: tudo em rosa e creme, com corações e pompons. |
| Inverno (`character19`) | Épica | Outono nas montanhas | O machado levanta folhas secas em vinho e cobre. |
| Inverno (`character27`) | Épica | Música nos fones | O céu quebra em verde-água, com notas que saem de cada acerto. |
| Gala (`character33`) | Épica | Espuma do mar | Tiros de coral e água, com bolhas e flores na esteira. |
| Quimono (`character28`) | Épica | Dobradura | Lâminas de papel branco e tinta azul. Tsurus voam a cada golpe forte. |
| Punk (`character10`) | Épica | Volume no máximo | Rosa-choque e amarelo, com raios de guitarra e manchas de onça. |
| Inverno (`character05`) | Épica | Cachecol ao vento | Cortes em azul-royal que congelam o ar. Os flocos seguem cada lua lançada. |
| Natal (`character11`) | Épica | Noite de Natal | Dardos de fita vermelha e verde. Presentes e neve caem a cada golpe forte. |
| Traje Tang (`character07`) | Épica | Ano-novo lunar | O som estoura como rojão, em vermelho e ouro, com lanternas subindo. |
| Quimono (`character12`) | Épica | Glicínias | Socos em lilás e ouro velho. Cachos de glicínia caem e um leque se abre na suprema. |
| Punk (`character41`) | Épica | Anjo do porão | Penas pretas e vinho, com cruzes de prata. O halo pisca como neon. |
| Corpo de Água (`character29`) | Épica | Maré alta | Tudo vira água viva: respingos no tiro, bolhas na cura e um redemoinho na suprema. |
| Exército (`character36`) | Épica | Honras militares | Verde-oliva e ouro: fitas e estrelas de condecoração, com salva de tiros na suprema. |
| Gala (`character13`) | Lendária | Baile das estrelas | O canto vira noite: pérolas, constelações e um céu aberto no chão durante a suprema. |
| Gala (`character26`) | Lendária | Rosa escarlate | Cada soco solta pétalas vermelhas. Na suprema, uma rosa gigante se abre aos pés dela. |
| Quimono (`character20`) | Lendária | Lua sobre as cerejeiras | Cortes de luar e flores de cerejeira. A suprema acontece debaixo de uma lua cheia. |
| Estrela Virtual (`character10`) | Lendária | Turnê final | Luz de palco, estrelas e corações. Na suprema, os holofotes acendem e chove confete. |
| Monge (`character40`) | Lendária | Caminho do monge | As maldições saem em ouro e jade. Contas giram em volta dele e um lótus se abre na suprema. |
| Velho Oeste (`character11`) | Lendária | Duelo ao pôr do sol | Cada dardo vira tiro de duelo. Na suprema, o sol se põe no deserto e a poeira sobe. |
| Cavaleiro (`character30`) | Lendária | Juramento | Tiros viram lanças de luz esmeralda. Um brasão se abre e espadas sobem do chão na suprema. |
| Corpo de Raio (`character31`) | Lendária | Raio encarnado | O corpo é o próprio raio. Descargas douradas em cada passo e uma tempestade na suprema. |

Na Loja, abrir a skin já mostra ataque, habilidade e suprema com o efeito dela.

A troca de cor fica em `client/src/effects/ink.js`: enquanto um golpe é desenhado, cada cor pedida vira a que faz o mesmo papel no tema. Criaturas e objetos, como as maldições do Geto, ficam com as cores naturais.
