// Temporada do passe de batalha. open: true mostra a seção Passe e faz as partidas somarem; open: false esconde tudo do passe.
// Para uma temporada nova: outro id, com as recompensas dela em PRIZES (shared/pass.js); o progresso da anterior é zerado e o que foi recebido fica na conta.
export const SEASON = {
  open: true, id: 'curses', name: 'Mestre das Maldições', desc: 'Um passe inteiro dele: jogue, suba de nível e feche o desfile com a roupa de monge.', levels: 30,
  /** Personagem do tema, exclusivo do passe enquanto a temporada estiver aberta: fora da Loja e do Caminho da honra. Ao fechar, ele passa a ser conseguido como os outros.
   *  look: a skin da última recompensa, mostrada no topo da tela. Sem personagem no tema, deixe os dois como null. */
  hero: 'character40', look: 'skin.character40.monk',
  /** Experiência para subir um nível e quanto cada partida dá. */
  xp: { level: 500, w: 150, d: 110, l: 80, kill: 5, assist: 3, bonus: 60 },
  /** Preço da trilha extra, em diamantes. Diamantes só vêm de jogar: não há venda por dinheiro. */
  price: 150,
};
