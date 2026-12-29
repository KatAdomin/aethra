# Personagens 11 e 12, carregamento e rede

## Personagens
Feitos a partir das duas folhas enviadas, por `tools/build_cast.py`. Sem nome definido, aparecem como "Personagem 11" e "Personagem 12"; o nome entra em `shared/characters/names.js`.

| | Personagem 11, duelista | Personagem 12, vanguarda |
|---|---|---|
| Vida | 530 | 940 |
| Ataque | Dardos Rubros: fazem sangrar, até 4 vezes | Mãos Pesadas: direto, gancho e joelhada |
| 1 | Rastro Rubro: desliza e deixa poças que atrasam | Arrancada: carrega o primeiro inimigo; na parede, atordoa |
| 2 | Lança Perfurante: feixe que atravessa todos | Palma Trocada: troca de lugar com quem está na mira |
| 3 | Orbe Instável: explode; atravessado pela lança, explode maior | Fenda: racha o chão em linha e joga para o alto |
| Suprema | Fluxo Acelerado: dispara em leque e recupera vida | Bis: trocas quase sem espera, com estrondo nas duas pontas |

Entram bloqueados (15.000 moedas ou uma escolha do caminho da honra, que agora vai até 4.000) e podem ser testados no treino.

Equilíbrio em 40 partidas só de bots, antes do último ajuste (dardo de 18 para 17): o 11 venceu 69%, o 12 venceu 46%. São cerca de 25 partidas de cada um, então servem só de indicação.

## Carregamento
3 segundos a mais na abertura e ao entrar em qualquer partida; 1,2 s ao voltar para uma em andamento. Cancelar funciona o tempo todo. Quem entra durante a escolha de personagem garante pelo menos 16 segundos para escolher, com no máximo 20 segundos somados por partida.

## Rede: antes e depois
Medido aqui com 20 salas e 90 pessoas ligadas a um processo:

| | antes | depois |
|---|---|---|
| Dados por pessoa | 28,4 KB/s | 19,3 KB/s (cerca de metade disso na economia) |
| Processador | 38% de um núcleo | 36% |

- **Atraso da imagem**: era fixo em 100 ms. Agora fica perto de 80 ms em conexão firme e cresce só quando ela oscila.
- **Conexão ruim**: recebe menos atualizações, sempre recentes, em vez de uma fila de atualizações velhas. O que aconteceu no intervalo não se perde.
- **Golpes**: corpo a corpo, lança e troca de lugar contam onde o alvo estava na tela de quem atacou, até 250 ms atrás.
- **Falha curta**: os outros seguem no mesmo passo por até 0,1 s em vez de congelar.
- **Abertura**: o servidor lista todos os módulos na página, então eles vêm juntos em vez de um depois do outro. Código comprimido com Brotli; modelos e imagens valem uma hora no navegador.
- **Aparelho fraco**: contorno só nos inimigos, animação reduzida de quem está longe, limite de quadros e aviso com o modo leve quando o jogo fica lento.

`PROTOCOL` subiu para 9: página aberta antes da atualização pede para recarregar.

## Testado e não testado
Testes automáticos em `tests/`, rede com atraso, oscilação e banda estreita simulados, duas pessoas em dois navegadores e queda de conexão. **Falta**: celulares reais, Safari e o próprio Square Cloud.
