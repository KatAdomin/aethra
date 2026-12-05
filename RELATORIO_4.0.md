# Aethra 4.0 — Além do Arquipélago · relatório de andamento

Este arquivo é atualizado ao fim de cada fase e diz com franqueza o que está pronto, o que foi testado,
o que está parcial e o que ainda não existe. Nada aqui é uma promessa: só aparece como pronto o que roda e foi testado.

Legenda: ✅ pronto e testado · 🟡 parcial (o que falta está descrito) · ⬜ ainda não feito

## Fase 1 — Auditoria e autoridade do servidor ✅

| Item | Estado | Como foi testado |
|---|---|---|
| Energia guardada pelo servidor (habilidades, golpe pesado, esquiva, bloqueio) | ✅ | t1 (23/23), t3 |
| Vida: queda aceita, subida só até regeneração + curas conhecidas | ✅ | t1, t3 (cura forjada é corrigida) |
| Golpes inimigos: dano mínimo cobrado se o navegador "esquecer" | ✅ | t2 (5 execuções seguidas): navegador que ignora dano é cobrado; luta honesta tem 0 correções |
| Geometria do golpe no servidor igual à do navegador (alcance + ângulo), golpe cancelado se a criatura cambaleia, invulnerabilidade das habilidades de avanço | ✅ | diagnóstico com `AETHRA_DEBUG_VITALS=1` (só testes) |
| Golpes à distância (flechas, pedras), investidas e feixes ignorados pelo navegador | 🟡 | Não são cobrados automaticamente: eles podem errar de verdade e o servidor não simula projéteis. Golpes informados continuam com dano mínimo obrigatório. |
| Morte e ressurgimento conferidos (mín. 2 s morto) | ✅ | t1 |
| Missões: aceitar (`qaccept`), conversar (`talk`) e abates contados no servidor | ✅ | t1, t2 (pelo jogo real online) |
| Recompensa para quem cai da conexão durante a luta (até 3 min) | ✅ | t1 |
| Testes contra repetição de operações (opId), operações internas, venda dupla etc. | ✅ | t3 (15/15) |
| IA dos inimigos | 🟡 | Continua rodando no navegador "controlador" de cada região; o servidor valida velocidade, distância da área e os ataques (`eupd`/`eatk`), mantém a vida dos inimigos e calcula o dano dos jogadores. Não é uma IA 100% no servidor. |
| Movimento dos jogadores | 🟡 | O servidor limita velocidade e teleporte (já existia); não simula física completa. |

## Fase 2 — Continente de Eldoria e campanha ✅ (com limites descritos)

| Item | Estado | Observações / testes |
|---|---|---|
| Continente de 760 m (as ilhas têm 440 m), níveis 40–50 | ✅ | t4: carrega em ~2 s (Chromium, sem GPU) |
| 14 áreas + 4 segredos (Porto, Valedouro, Campos Dourados, Floresta dos Gigantes, Lago Sereno, Montanhas de Gelo, Fortaleza de Arvend, Ruínas de Calther, Estrada dos Mercadores, Mina dos Anões, Vale das Flores, Bosque das Fadas, Torre do Horizonte, Trono da Coroa Antiga) | ✅ | Fotos em todas as áreas conferidas |
| 8 NPCs com falas, funções e falas que mudam com escolhas (Aldren, Elara, Borin, Selene, Tavin, Aria, Kael, Veyra) | ✅ | t4, t6 |
| 8 criaturas novas com modelos próprios | ✅ | t4, t5 |
| Chefes regionais: Rei das Raízes e Sentinela da Coroa (fases, invocações) | ✅ dados e modelos | 🟡 a luta completa contra os chefes ainda não foi jogada do início ao fim em teste automático |
| 16 missões regionais | ✅ | t5: todas concluídas pelas regras do servidor |
| Campanha "O Despertar dos Antigos": 20 missões, 6 capítulos | ✅ | t5 (20/20), t6 (online) |
| Escolhas de diálogo gravadas no servidor (7 perguntas; algumas mudam recompensa e falas) | ✅ | t5, t6 (persistida no banco) |
| Cenas curtas (≤ 7 s, podem ser puladas, "Pular cenas" nas configurações, "Rever cena") | ✅ | t6 |
| Diário narrativo (Diário › História) | ✅ | t6 |
| Nível máximo 50 (curva até o 40 inalterada; 40→50 custa 4× por nível) | ✅ | t5 |
| Itens, receitas, recursos de coleta, 10 baús e 12 descobertas de Eldoria | ✅ | t4 |
| Conquistas "Lenda de Eldoria" (nível 50) e "O Despertar dos Antigos" | ✅ | — |
| Conversa com NPC e coleta de objeto de missão | 🟡 | O servidor confere que a missão está ativa, mas não a posição do NPC/objeto (limitação antiga, registrada). |

## Extra (pedido à parte) — Armaduras de Assinatura ✅

| Item | Estado | Como foi testado |
|---|---|---|
| 150 peças novas: 30 capacetes, 30 peitorais, 30 luvas, 30 perneiras, 30 botas; nomes e efeitos todos diferentes | ✅ | t8 |
| Novos espaços Luvas, Perneiras, Botas (saves antigos ganham os espaços vazios, nada é apagado) | ✅ | t8 (servidor real), t1/t3/t5 sem regressão |
| Efeito + contrapartida em toda peça; texto gerado dos próprios números | ✅ | t8 |
| Valores acompanham o nível de quem veste (sem "melhor armadura" por nível) | ✅ | t8 |
| 10 afinidades com sinergias (mesma afinidade / afinidades diferentes) | ✅ | t8 |
| Limites dos atributos secundários (PERK_CAPS) | ✅ | t8: 3000 combinações aleatórias |
| Efeitos de golpe, dano recebido e gatilhos (esquiva/bloqueio perfeitos, abate, crítico) decididos pelo servidor online | ✅ | t8: roubo de vida e energia por abate vindos do servidor; dano mínimo do servidor nunca maior que o honesto |
| Nível exigido conferido pelo servidor ao equipar (peça volta para a bolsa, não some) | ✅ | t8 |
| Visual de todas as peças no personagem e para os outros jogadores (9 espaços no visual) | ✅ | t9 (provador com as 150 peças), t8 |
| Loja com filtro por tipo; ficha com afinidade e efeitos ▲/▼; resumo de afinidades no personagem | ✅ | t9 (fotos) |
| Equilíbrio fino em partidas reais | 🟡 | Os números foram pensados para ter vantagem e contrapartida parecidas, mas ninguém jogou com eles por horas; ajustes podem ser necessários. As peças acrescentam defesa nos 3 espaços novos (o jogo fica um pouco mais fácil). |

## Fases seguintes

| Seção do pedido | Estado |
|---|---|
| 3 Moradia | ⬜ |
| 4 Mascotes | ⬜ |
| 5 Exploração (40+ descobertas, categoria ultra-rara) | 🟡 Eldoria já tem 12 descobertas + 4 segredos; faltam a categoria ultra-rara e o total de 40+ novas |
| 6 Barcos e atividades no mar | ⬜ |
| 7 Raides (Cidadela da Coroa, Abismo do Primeiro Mundo) | ⬜ |
| 8 Fim de jogo (desafios semanais, missões lendárias, dificuldades) | ⬜ |
| 9 Arena JxJ opcional | ⬜ |
| 10 Temporadas gratuitas | ⬜ |
| 11 Emotes e roda de emotes | ⬜ |
| 12 Modo foto | ⬜ |
| 13 Chefes mundiais novos | ⬜ |
| 14 Eventos globais | 🟡 4 eventos regionais de Eldoria (Defesa de Valedouro, Urso Alfa, Carroça Tombada, Florada Dourada); os eventos globais pedidos ainda não |
| 15 Clima avançado | ⬜ |
| 16 Profissões avançadas e quadro de encomendas | ⬜ |
| 17 Salão da guilda | ⬜ |
| 18 Atributos secundários | 🟡 limites (PERK_CAPS) e sinergias das Armaduras de Assinatura; o sistema completo da seção 18 ainda não |
| 19 Melhorias de grupo | ⬜ |
| 20 Shards reais | ⬜ |
| 22 Documentação de hospedagem | 🟡 README atual da 3.0; será revista |
| 23 Testes de carga (2, 5, 10 jogadores simulados só no ambiente de teste) | ⬜ |
| 24 Revisão iPhone/Safari | ⬜ Sem iPhone físico disponível: só emulação de Chromium, que NÃO é Safari |
| 25 Predefinições de qualidade | ⬜ |
| 26–30 Atividades, menus, coleções, perfil, títulos | ⬜ |
| 31 Testes de regressão | 🟡 suíte da 3.0 + t1–t7 da 4.0 |
| 32 Migração não destrutiva | 🟡 migrações de save da 4.0 (missões v4, história) são aditivas; cópia de segurança automática do banco já existia |

## Testes da 4.0 (Chromium/Playwright e Node; nenhum em aparelho físico)

- t1 — energia, vida, golpes, morte, recompensa na queda: 23/23
- t2 — jogo real online no navegador: luta honesta sem correções; navegador trapaceiro cobrado
- t3 — segurança (operações repetidas, internas, venda dupla, dano/cura forjados): 15/15
- t4 — Eldoria offline: continente, NPCs, criaturas, baús, descobertas, fotos
- t5 — campanha e missões regionais pelas regras do servidor: 56/56
- t6 — Eldoria online: inimigos compartilhados, servidor recusa nível baixo, escolha gravada e persistida: 9/9
- t8 — Armaduras de Assinatura (dados, regras e servidor real): 18/18
- t9 — provador visual das 150 peças e interface (Chromium, sem erros no console)
