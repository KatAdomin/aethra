// content/skills2.js — 13 habilidades novas (Atualização 2.0). Sem classes: qualquer
// personagem pode aprender, desde que cumpra os requisitos. school: fisico | magia | suporte | mobilidade.
// party: true = também afeta membros do grupo próximos quando online.
export const SKILLS2 = {
  corte_cruzado: { name: 'Corte Cruzado', kind: 'active', max: 3, cost: 22, cd: 5, req: { level: 6, for: 9, agi: 8 }, school: 'fisico', desc: 'Dois cortes em X à frente. O segundo corte causa sangramento.' },
  avanco_perfurante: { name: 'Avanço Perfurante', kind: 'active', max: 3, cost: 26, cd: 7, req: { level: 8, agi: 10 }, prereq: 'investida', school: 'fisico', desc: 'Estocada em linha reta que atravessa todos os inimigos.' },
  quebra_defesa: { name: 'Quebra-Defesa', kind: 'active', max: 3, cost: 24, cd: 9, req: { level: 10, for: 12 }, school: 'fisico', desc: 'Golpe que quebra a guarda: o alvo recebe +25% de dano por 8 s.' },
  danca_laminas: { name: 'Dança das Lâminas', kind: 'active', max: 3, cost: 40, cd: 16, req: { level: 16, agi: 16, pre: 12 }, prereq: 'corte_cruzado', school: 'fisico', desc: 'Sequência de 6 golpes giratórios em movimento.' },
  lanca_gelo: { name: 'Lança de Gelo', kind: 'active', max: 3, cost: 24, cd: 4, req: { level: 7, int: 10 }, school: 'magia', desc: 'Projétil perfurante que congela por alguns instantes.' },
  raio_arcano: { name: 'Raio Arcano', kind: 'active', max: 3, cost: 30, cd: 6, req: { level: 11, int: 13 }, school: 'magia', desc: 'Feixe instantâneo que salta para até 3 inimigos.' },
  chuva_meteoros: { name: 'Chuva de Meteoros', kind: 'active', max: 3, cost: 55, cd: 22, req: { level: 18, int: 18 }, prereq: 'bola_fogo', school: 'magia', desc: 'Meteoros caem em uma área marcada à frente.' },
  escudo_magico: { name: 'Escudo Mágico', kind: 'active', max: 3, cost: 30, cd: 18, req: { level: 9, int: 9, esp: 9 }, school: 'magia', desc: 'Barreira que absorve dano por 10 s.' },
  cura_area: { name: 'Cura em Área', kind: 'active', max: 3, cost: 45, cd: 16, req: { level: 12, esp: 14 }, prereq: 'cura', school: 'suporte', party: true, desc: 'Cura você e os membros do grupo próximos.' },
  protecao_espiritual: { name: 'Proteção Espiritual', kind: 'active', max: 3, cost: 35, cd: 24, req: { level: 10, esp: 12, vit: 9 }, school: 'suporte', party: true, desc: '-20% de dano recebido por 12 s (grupo próximo).' },
  bencao_velocidade: { name: 'Bênção de Velocidade', kind: 'active', max: 3, cost: 25, cd: 20, req: { level: 8, esp: 9, agi: 9 }, school: 'suporte', party: true, desc: '+20% de velocidade e de ataque por 10 s (grupo próximo).' },
  passo_fantasma: { name: 'Passo Fantasma', kind: 'active', max: 3, cost: 20, cd: 6, req: { level: 7, agi: 11 }, school: 'mobilidade', desc: 'Teleporta alguns metros à frente, intocável durante o trajeto.' },
  vigor_inabalavel: { name: 'Vigor Inabalável', kind: 'passive', max: 3, req: { level: 9, vit: 12 }, school: 'suporte', desc: '+10% de cura recebida e +1 vida/s por nível.' },
};
