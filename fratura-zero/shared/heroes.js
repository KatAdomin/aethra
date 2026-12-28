// Dados dos heróis (sem nada visual). Para criar um herói: um item aqui + um desenho em
// client/src/heroes/designs/. `mobility.type` escolhe uma regra de shared/movement.js.
// `planned` descreve o kit da Fase 2 e NÃO aparece como pronto na interface.
export const HEROES = Object.freeze([
  {
    id: 'iris', name: 'Íris', title: 'Faroleira', role: 'Longo alcance', accent: '#f2b134',
    tagline: 'Guardiã do último farol da baía. Enxerga primeiro, escolhe a distância e nunca tem pressa de descer.',
    stats: { health: 200, speed: 5.4, jump: 8.4 },
    mobility: {
      type: 'glide', name: 'Capa ao vento', sprint: 1.42, glideFall: 2.2, glideSpeed: 1.25,
      text: 'Corre com o botão especial. Segure o pulo no ar para planar e atravessar vãos.',
    },
    planned: ['Feixe carregado', 'Sinalizador que revela área', 'Lente que empurra', 'Suprema: volta completa do farol'],
  },
  {
    id: 'tome', name: 'Tomé', title: 'Ferreiro de pontes', role: 'Linha de frente', accent: '#ff6b3d',
    tagline: 'Ergueu metade das pontes do distrito e agora as defende no soco. Lento para arrancar, difícil de parar.',
    stats: { health: 325, speed: 4.9, jump: 7.8 },
    mobility: {
      type: 'charge', name: 'Embalo', sprint: 1.3, chargeMax: 1.95, chargeTime: 1.6,
      text: 'Quanto mais tempo corre sem parar, mais rápido fica. Pular embalado leva mais longe.',
    },
    planned: ['Combo de manoplas', 'Rebite que prende', 'Chapa que bloqueia', 'Suprema: queda do pilar'],
  },
  {
    id: 'dandara', name: 'Dandara', title: 'Navegadora', role: 'Controle de área', accent: '#22c3b6',
    tagline: 'Lê a corrente das ruas alagadas como quem lê um mapa. Decide por onde os outros podem passar.',
    stats: { health: 225, speed: 5.3, jump: 8.2 },
    mobility: {
      type: 'dash', name: 'Correnteza', dashSpeed: 17, dashTime: 0.2, charges: 2, recharge: 3.2,
      text: 'Desliza na direção em que se move, no chão ou no ar. Guarda duas cargas.',
    },
    planned: ['Lança de água', 'Poça que retarda', 'Muro de maré', 'Suprema: maré alta'],
  },
  {
    id: 'caju', name: 'Caju', title: 'Mensageiro das pipas', role: 'Médio alcance', accent: '#a6d93a',
    tagline: 'Entrega qualquer coisa em qualquer telhado. As pipas são metade ferramenta, metade provocação.',
    stats: { health: 200, speed: 5.8, jump: 8.6 },
    mobility: {
      type: 'doubleJump', name: 'Rabiola', sprint: 1.4, airJumps: 1, airJumpPower: 8.8,
      text: 'Corre com o botão especial e pula uma segunda vez no ar para mudar de direção.',
    },
    planned: ['Linha cortante', 'Pipa isca', 'Puxão de linha', 'Suprema: revoada'],
  },
].map(Object.freeze));

export const HERO_BY_ID = Object.freeze(Object.fromEntries(HEROES.map(h => [h.id, h])));
export const getHero = id => HERO_BY_ID[id] || HEROES[0];
