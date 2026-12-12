# Resenha Fighters (teste)

Jogo de luta 2.5D em Three.js com o lutador **Midnight** (`assets/midnight.glb`). Independente do Aethra:
tudo fica nesta pasta.

## Rodar
```
cd resenha-fighters
python3 -m http.server 8000
```
Abra http://localhost:8000 (no celular, use o IP do PC na mesma rede; jogue com a tela deitada).

## Controles
| Ação | Celular | Teclado |
|---|---|---|
| Andar / defender (para trás) | direcional ◀ ▶ | A/D ou ← → |
| Pular / agachar | direcional ▲ / ▼ | W/↑ · S/↓ |
| Correr (corrida rápida) | dois toques rápidos para frente e segure; soltou, para | idem |
| Combo de socos: jab esquerdo → direto de direita → soco para cima | SOCO 3× | J ou Espaço |
| Chute giratório no avanço | SOCO, SOCO, CHUTE | J, J, K |
| Chute espartano (parado/andando) · varrido (agachado) · voador ascendente (correndo) | CHUTE | K |
| Lata de energético (cai onde o oponente estava) · laser (agachado) | MAGIA | L |
| Pausa | botão II | Esc |

Defender usa a animação de defesa; o chute varrido só é defendido agachado. A magia tem recarga (barra roxa
embaixo da vida). No nocaute o perdedor voa para trás e cai, e o vencedor esfrega as mãos.

O modelo não tem animação de pulo nem de agachado parado: o pulo é feito por física com a pose do andar agachado,
e o agachado parado é um quadro congelado dessa mesma animação.

## Modos
- **Contra bot**: melhor de 3 rounds, 60 s cada.
- **Treino**: vida volta sozinha, contador de combo e dano; o boneco pode ficar PARADO, DEFENDER ou LUTAR.

## Elenco
Midnight + duas cores alternativas (Brasa e Gelo). As três vagas "EM BREVE" estão prontas para novos
modelos: basta adicionar uma entrada em `ELENCO` (`js/game.js`). O modelo precisa ter as mesmas animações
(veja os nomes usados em `ATAQUES`, `MAGIAS` e na classe `Lutador` em `js/game.js`).
