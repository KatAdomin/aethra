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
| Andar / defender (para trás) | ◀ ▶ | A/D ou ← → |
| Correr | dois toques rápidos para frente e segure; soltou, para | idem |
| Combo: jab esquerdo → direto de direita → gancho para cima | SOCO 3× | J, K ou Espaço |
| Pausa | botão II | Esc |

## Modos
- **Contra bot**: melhor de 3 rounds, 60 s cada.
- **Treino**: vida volta sozinha, contador de combo e dano; o boneco pode ficar PARADO, DEFENDER ou LUTAR.

## Elenco
Midnight + duas cores alternativas (Brasa e Gelo). As três vagas "EM BREVE" estão prontas para novos
modelos: basta adicionar uma entrada em `ELENCO` (`js/game.js`). O modelo precisa ter as mesmas animações
(`Idle_10`, `Walking`, `Walk_Backward_inplace`, `Running`, `Left_Jab_from_Guard`, `Right_Jab_from_Guard`,
`Right_Uppercut_from_Guard`, `Hit_Reaction_1`).
