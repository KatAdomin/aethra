// Temporada do passe de batalha. FECHADA: tudo do passe já existe (regras, contas, itens e tela), mas nada aparece para quem joga.
// Para abrir: open: true. Para uma temporada nova: outro id; o progresso da anterior é zerado e o que foi recebido fica na conta.
export const SEASON = {
  open: false, id: 't1', name: 'Temporada 1', levels: 30,
  /** Experiência para subir um nível e quanto cada partida dá. */
  xp: { level: 500, w: 150, d: 110, l: 80, kill: 5, assist: 3, bonus: 60 },
  /** Preço da trilha extra, em diamantes. Diamantes só vêm de jogar: não há venda por dinheiro. */
  price: 150,
};
