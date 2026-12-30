# Animações: motor de movimento e personalidade

O corpo de cada personagem passa por três camadas: o que ele está fazendo (parado, correndo, no ar, caído), o golpe por cima e, no fim, o motor que transforma poses em movimento.

## O motor (`client/src/motion/` e `client/src/animator.js`)

| Parte | O que faz |
| --- | --- |
| Molas | Cada osso persegue a pose com uma mola própria. Quadril primeiro, mãos por último, com sobra no fim. A conta é exata, então 30 e 144 quadros por segundo dão o mesmo movimento. |
| Golpes | As poses são ligadas por curvas suaves, com preparação antes e repouso que continua vivo depois. |
| Pés | O pé que apoia fica preso no chão e a perna se dobra para alcançá-lo. Se o passo ficaria maior que a perna, o apoio encurta e o ritmo sobe. |
| Base do golpe | Golpe desenhado só da cintura para cima ganha pernas: pés abertos, joelhos dobrados, peso indo com o braço. |
| Peso | Inclina ao acelerar, curva e freia com um pé travado na frente. |
| Ar | Sobe esticado, encolhe no alto, procura o chão na descida e amortece. |
| Voo | Pose própria, deitando com a velocidade e inclinando na curva. |
| Dano | O corpo dobra para onde foi empurrado. No corpo a corpo, quem bate e quem apanha param por um instante. |
| Queda | Cai para trás, para a frente ou do jeito dele, conforme de onde veio o último golpe. |
| Cabelo e pano | Balançam atrasados em relação ao corpo, na placa de vídeo (`motion/sway.js`). Ao carregar, cada ponto ganha um peso: crânio e pescoço ficam firmes, a ponta do cabelo fica solta. |
| Saia comprida | `drape` refaz os pesos da barra ao carregar: a passagem de uma perna para a outra é gradual e o pano pende do joelho, sem rasgar no passo largo. |

As cenas de MVP usam a pose exata que foi desenhada, sem molas (`raw`).

## Personalidade (`client/src/animations/characterNN.js`)

Todos os campos são opcionais. O padrão está em `GAIT` (`motion/legs.js`) e `TEMPER` (`animator.js`).

- `gait`: jeito de correr. `duty` é o tempo com o pé no chão, `kick` e `lift` a altura do pé, `width` a distância entre os pés, `sway`, `roll`, `twist` e `coil` o balanço de quadril e peito, `crouch` a altura, `heel` a pisada, `head` a firmeza da cabeça, `span` o maior passo (saia longa pede menos), `armL` e `armR` o balanço dos braços.
- `temper`: jeito de se mexer. `quick` é a pressa, `loose` a folga das molas, `drag` o atraso das mãos, `look` quanto olha em volta, `shift` quanto troca o peso de perna, `hips` quanto o quadril entra no golpe, `brace` quanto arma a base, `sink` quanto sente o peso ao cair, `dive` quanto deita no voo.
- `run`: braços e tronco enquanto corre. `fly`: pose de voo. `fall`: queda própria.
- `reload`: recarga, esticada para o tempo real da munição.
- `fidgets`: dois gestos de quem está à toa, tocados depois de alguns segundos parado.
- `sway`: força do cabelo e do pano. Zero para corpos que não devem balançar.
- `primary0` a `primary3`: disparos ou golpes que se alternam.

`client/src/animations/gestures.js` traz mãos em lugares conhecidos (bolso, queixo, nuca, cintura) e cinco jeitos de lançar.

## Conferir

```
node tools/reel.mjs saida.png "1:run 7:reload 20:fidget0@front 34:primary0:run"
```

Cada linha é uma tira de quadros: `personagem:o quê[:andando]@vista`. `general` é o colosso do ritual. `tests/motion.test.mjs` confere se tudo compila, se o pé não escorrega, se ninguém repete o jeito de outro e quanto custa por quadro.
