# Atualização 4.1 — Armas Elementais e Pincel dos Sonhos

## 1. As cinco armas elementais

| Arma | Estilo (golpes normais) | Elemento | Nível | Preço |
|---|---|---|---|---|
| **Adagas de Gelo** | Geada Gêmea: cortes alternados que deixam o alvo lento. Pesado: salto para trás e leque de facas de gelo que congelam | gelo | 5 | 1800 |
| **Escudo Trovoada** | Bastião da Trovoada: pancadas de escudo que empurram e soltam faíscas em cadeia. Pesado: trovão em volta que atordoa | arcano | 5 | 1800 |
| **Luvas de Fogo** | Punhos da Fornalha: rajadas de socos em chamas e um gancho que queima. Pesado: Soco-Cometa | fogo | 5 | 1800 |
| **Tridente dos Mares** | Arpão das Marés: estocadas longas que encharcam (lentidão) e giro da haste. Pesado: arremessa o tridente, que volta | água (físico) | 5 | 1800 |
| **Maça da Terra** | Martelo da Montanha: pancadas lentas que fazem o chão tremer. Pesado: fileira de rochas à frente | terra | 5 | 1800 |

Onde conseguir:
- **Lojas:** Alvorecer, Brumas, Vulcão, Ilha das Almas e Eldoria.
- **Criaturas:** chance de 0,4% em criaturas comuns, 3% em elites e 6% em chefes.

Cada arma nasce com **raridade aleatória**:

| Raridade | Chance | Bônus |
|---|---|---|
| Lendária | 2% | atributos extras |
| Épica | 8% | atributos extras |
| Rara | 22% | atributos extras |
| Incomum | 50% | atributos extras |
| Comum | o restante | nenhum |

Quanto mais alta a raridade, mais atributos extras a arma traz. O dano e os atributos acompanham o seu nível.

### A Condição Oculta
- **Quem tem:** cerca de **3% das armas elementais** nascem com uma condição escondida. Nem a arma nem o jogo mostram quais.
- **Quem decide:** online, o servidor decide com um segredo que só ele conhece (HMAC do identificador da arma). O navegador não recebe essa informação, então ninguém consegue descobrir olhando os dados.
- **Pontos de maestria:** cada abate com a arma equipada dá pontos.

  | Criatura derrotada | Pontos |
  |---|---|
  | Comum | 1 |
  | Elite | 5 |
  | Chefe | 20 |
  | Chefe mundial | 40 |

  Criaturas 8 ou mais níveis abaixo de você não contam, exceto chefes.
- **Despertar:** quando uma arma com a condição chega a **150 pontos**, ela desperta. Aparece um aviso dourado e a arma passa a mostrar a maestria.
- **Arma comum:** com os mesmos 150 pontos, uma arma sem a condição continua normal.

### Habilidades secretas (teclas Z, X e B; botões azuis na barra)
| Maestria | Pontos |
|---|---|
| I | 1.500 |
| II | 5.000 |
| III | 12.000 |

Em ritmo normal de caça, a Maestria I leva várias horas. A III é coisa de semanas, mais rápida caçando elites e chefes.

| Arma | Maestria I (Z) | Maestria II (X) | Maestria III (B) |
|---|---|---|---|
| Adagas de Gelo | **Dança do Inverno**: gira com seis cortes; o último congela (30 energia, 12 s) | **Espelhos de Gelo**: dez lâminas em todas as direções (40, 16 s) | **Coração da Nevasca**: nevasca que segue você, puxa e congela no fim (60, 30 s) |
| Escudo Trovoada | **Investida do Bastião**: avança e atordoa (28, 11 s) | **Para-raios**: oito raios sobre os inimigos próximos (42, 17 s) | **Tempestade Cativa**: tempestade em volta com trovão final (60, 30 s) |
| Luvas de Fogo | **Cem Punhos Ardentes**: dez socos que queimam (30, 12 s) | **Cometa Humano**: atravessa tudo e explode (42, 16 s) | **Coração de Vulcão**: erupção e chuva de meteoros (62, 30 s) |
| Tridente dos Mares | **Maré Crescente**: onda que empurra tudo (28, 11 s) | **Redemoinho Abissal**: puxa e afoga (42, 18 s) | **Fúria do Leviatã**: gêiseres em linha (62, 30 s) |
| Maça da Terra | **Abalo Sísmico**: atordoa todos em volta (30, 12 s) | **Coluna de Rochas**: três fileiras de rochas em leque (42, 17 s) | **Coração da Montanha**: rochas gigantes caem do céu (64, 30 s) |

Online, o servidor confere se a arma despertou, a maestria, a energia, a recarga, a janela de tempo e o limite de acertos de cada golpe.

## 2. Pincel dos Sonhos

Vendido na loja do Alvorecer (nível 6, 2600 de ouro). Equipado, ele **substitui as habilidades 1, 2 e 3**. Essas três não podem ser trocadas, e a habilidade 4 continua a sua.

### Habilidade 1 — Desenhar
1. Abre uma tela de pintura com:
   - 13 cores e um seletor de cor livre;
   - 4 tamanhos de pincel;
   - borracha, balde, desfazer e limpar.
2. Antes de confirmar, você escolhe:
   - **Efeito**: nenhum, queimadura, veneno, congelamento, lentidão, choque ou sangramento;
   - **Atributo principal**;
   - **Dano por acerto**. O teto é `14 + 2,6 × atributo + 0,8 × nível`, e o servidor corta qualquer valor acima disso.
3. **Confirmar desenho:** online, o servidor analisa o desenho com a IA.
   - **Desenho inapropriado** (nudez, símbolos de ódio, xingamentos etc.): o jogador perde **25% da vida**, nunca morre por isso, e o Pincel fica **bloqueado por 1 minuto**.
4. Na segunda tela, você **escreve o que o ataque faz**. A IA lê o texto e o desenho e escolhe uma de 13 formas:
   - projétil, chuva, explosão, onda, raio, área, parede, órbita;
   - invocação (o desenho ganha vida e anda atacando), corrente, espinhos, bumerangue, avanço.

   Ela também ajusta quantidade, tamanho, velocidade, duração, se persegue, se atravessa e se puxa. Texto ofensivo recebe o mesmo castigo.
5. **A IA nunca decide números.**
   - O dano é o que você escolheu, com a variação normal de ±10% e críticos.
   - A recarga, de 4 a 30 s, e a energia, de 10 a 60, crescem com o tamanho do ataque.
   - Golpes de vários acertos dividem o dano.
6. **O desenho aparece no golpe**: na bola lançada, nos meteoros, na criatura que anda e assim por diante. Outros jogadores só veem o desenho se ele passou pela moderação da IA; sem ela, veem uma mancha de tinta.
7. **A habilidade fica até você trocar de arma.** Desequipar o Pincel apaga o desenho para você e para os outros.

### Habilidade 2 — Traço Vivo (25 energia, 9 s)
Por 3 s você deixa uma linha preta no chão ao andar. Online, quem reconhece o desenho é o servidor, a partir das posições que ele mesmo registrou:
- **Linha reta:** vira uma **parede de chamas** por 3 s. Ela queima, e só acerta quem está perto da linha.
- **Círculo fechado:** cai um **raio de luz** que cura **10% da sua vida**.
- **Outro formato:** não acontece nada.

### Habilidade 3 — Tinta Branca (18 energia, 7 s)
Atira tinta branca.
- **Criatura:** fica **paralisada por 1,5 s**.
- **Outro jogador:** fica com a **tela branca por 3 s**. Não causa dano, porque o jogo não tem PvP.
- **Proteções:** cada jogador fica imune por mais 8 s depois de ser cegado. Quem não quiser pode ligar **Configurações → "Recusar Tinta Branca"**.

## 3. Ligar a IA do Pincel (servidor)
A IA usa a API da Anthropic (Claude). Sem a chave, o Pincel funciona assim:
- **Desenho:** não passa por moderação de imagem. Por isso não é mostrado aos outros jogadores.
- **Descrição:** é lida por um intérprete simples por palavras-chave, por exemplo "chuva", "lobo", "parede" e "laser".
- **Palavrões:** são barrados por uma lista própria.

Para ligar a IA:
1. Crie uma conta em **console.anthropic.com**, adicione créditos (**cartão de crédito**; a Anthropic **não aceita Pix**) e gere uma **API key**.
2. No painel da hospedagem (Square Cloud → Settings → Environment variables), crie as variáveis abaixo. **Nunca** coloque a chave em arquivo, no chat ou no GitHub.

   | Variável | Valor |
   |---|---|
   | `ANTHROPIC_API_KEY` | a chave (é uma senha) |
   | `AETHRA_AI_MODEL` | `claude-haiku-5-5` (**recomendado**: bem mais barato; sem ela o padrão é `claude-opus-5-5`) |
   | `AETHRA_AI_DAILY` | máximo de chamadas por dia no servidor (padrão 400). Cada desenho usa 2 chamadas |

3. Reinicie. Nos logs do servidor nunca aparecem a chave, o desenho ou o texto.

**Custo:** estimativa minha, **não medida**, porque não tenho uma chave para testar. Pelos preços de tabela:

| Modelo | Preço (entrada / saída, por milhão de tokens) | Custo estimado por desenho |
|---|---|---|
| Haiku 5.5 | US$ 0,10 / US$ 0,50 | menos de US$ 0,001 |
| Opus 5.5 | US$ 4 / US$ 20 | cerca de US$ 0,02 |

Cada desenho usa milhares de tokens no total. Confira o gasto real no painel da Anthropic na primeira semana.

## 4. Testes feitos
Todos os testes usaram uma **IA simulada** num servidor local de teste. **Nenhuma chamada real ao Claude foi feita**, então a qualidade real da moderação e da interpretação **não foi testada**.

- **Servidor (30/30):**
  - Tinta Branca paralisa criaturas e cega jogadores, uma vez por arremesso.
  - Desenho e descrição aprovados viram habilidade, e o dano acima do teto é cortado.
  - O outro jogador recebe o desenho.
  - Limite de acertos e recarga são conferidos.
  - Desenho e texto inapropriados levam castigo e bloqueio.
  - Reta vira parede; acerto forjado longe da parede é recusado.
  - Círculo cura 10%.
  - Trocar de arma apaga o desenho para todos.
  - As habilidades secretas respeitam a arma e a maestria.
  - Uma arma com a condição desperta aos 150 pontos e uma sem a condição não desperta.
  - As chamadas à IA usam saída estruturada.
  - Os logs não têm chave nem conteúdo.
- **Regras puras (21/21):**
  - Reconhecimento de reta, círculo, zigue-zague e meio círculo.
  - As 13 formas com recarga, custo e dano dentro dos limites.
  - Resposta maliciosa da IA é saneada.
  - Intérprete local e filtro de palavrões sem falsos positivos ("macaco", "cubo", "computador", "piranha").
  - Raridade em 20.000 sorteios, faixas de maestria e as 15 habilidades secretas.
- **Navegador offline (14/14):**
  - Pintar com mouse, balde e cores.
  - Teclas bloqueadas com a tela aberta.
  - Descrição vira habilidade, e a chuva pintada causa dano.
  - Tinta paralisa; reta vira parede de chamas.
  - Trocar de arma apaga o desenho.
  - Z/X/B aparecem e funcionam, e o detalhe da arma mostra a maestria.
  - Nenhum erro no console.
- **Dois navegadores online (8/8):** o amigo vê a Pintora, o desenho dela e o traço, fica cego pela Tinta Branca, e a troca de arma apaga o desenho para os dois.
- **Carga com 5 jogadores de teste:** resultado em RELATORIO_4.0.md.
