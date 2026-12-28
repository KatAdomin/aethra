# Atualização 02

Registro das fases. Cada uma só entra aqui depois de testada.

| Fase | Conteúdo | Situação |
|---|---|---|
| A | Lobby e navegação | pronta |
| B | Amizades, convites e equipes | a fazer |
| C | Novos modos | a fazer |
| D | Três arenas | a fazer |
| E | Loja, inventário e personalização | a fazer |
| F | Perfil e estatísticas | a fazer |
| G | Gráficos e controles no celular | a fazer |
| H | Integração, testes e otimização | a fazer |

## Fase A

**Funciona de verdade**
- Lobby 3D com o personagem escolhido, animação parada, câmera que se ajusta ao espaço livre, giro ao arrastar e troca por setas, teclado ou cartas.
- Oito seções: Jogar, Personagens, Loja, Personalização, Amigos, Equipe, Perfil e Configurações.
- Conta sem senha: identificador único, nome e personagem gravados no servidor. O navegador guarda um segredo e o servidor só o resumo dele.
- Indicador de conexão com tempo de resposta, pessoas conectadas e pessoas em partida, com reconexão automática.
- Convite por endereço (`?sala=123456`) para salas com código.
- Avisos, tela de conexão com cancelamento e textos para lista vazia e erro.

**Tem tela, mas depende de fases seguintes** (a própria tela avisa)
- Amigos: lista e pedidos (B). Equipe: grupo persistente (B).
- Loja e Personalização: só as quatro aparências originais. Itens novos dependem de modelos que ainda não foram fornecidos (E).
- Perfil: estatísticas e histórico (F).

**Decisões**
- A conexão do lobby é separada da conexão da partida e fica aberta por trás dela, para os convites da fase B chegarem em qualquer tela.
- O protocolo só ganhou mensagens. Um cliente antigo, sem conta, continua entrando em partidas.
- `server/store.js` grava em arquivo e tem uma interface pequena, para trocar por banco de dados sem mexer em quem usa.
