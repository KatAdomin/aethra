// Quem desce para apagar técnicas: tira a proteção do inimigo, desliga as criaturas dele e cuida da própria equipe do alto.
export default {
  id: 'character41', model: 'character41', role: 'strategist', tag: 'Luz que apaga técnicas',
  health: 510, speed: 6.6, jump: 9,
  colors: { main: '#ffd76a', alt: '#f4f1ff', deep: '#4b3a63' },
  difficulty: 2,
  ai: { range: [8, 18] },
  primary: { id: 'c41_primary', name: 'Penas de Luz', desc: 'Penas que buscam o inimigo de leve e curam os aliados por onde passam. A quarta é maior: fere mais e atravessa.', icon: 'feather', behavior: 'projectile', interval: 0.4, damage: 23, speed: 42, radius: 0.28, life: 0.95, hand: 2, homing: 2, mend: 8, nth: { n: 4, mult: 1.6, gains: { radius: 0.45, pierce: true, mend: 15 } }, fx: 'feather' },
  abilities: [
    { id: 'c41_wings', name: 'Asas Abertas', desc: 'Abre as asas e voa, recuperando um pouco de vida. Dá para atacar e curar lá de cima; pular sobe mais. Voando você leva 1,5× de dano; use de novo para descer.', icon: 'wings', behavior: 'surge', cooldown: 3, duration: 8.4, speed: 1.35, soar: true, lift: 6.5, climb: 4.6, mend: 40, mendEvery: 20, ai: 'fly' },
    { id: 'c41_quench', name: 'Luz que Extingue', desc: 'Um feixe cai no ponto mirado: arranca escudos e reforços, atrasa as habilidades e desfaz invocações do inimigo. Aliados ali se curam.', icon: 'skybeam', behavior: 'groundBurst', cooldown: 11, cast: 0.24, range: 26, delay: 0.5, radius: 3.8, damage: 50, heal: 55, strip: true, setback: 2, quench: true, ai: { range: [3, 24] } },
    { id: 'c41_embrace', name: 'Abraço de Asas', desc: 'Asas de luz envolvem o aliado na mira: cura, escudo, velocidade e fim dos efeitos ruins. Sem ninguém na mira, vale para você.', icon: 'embrace', behavior: 'bless', cooldown: 9, cast: 0.2, range: 34, angle: 14, heal: 80, shield: 45, cleanse: true, boost: { t: 3, speed: 1.2 }, ai: { support: 30 } },
    { id: 'c41_ultimate', name: 'Escada de Jacó', desc: 'Um pilar de luz desce do céu. Dentro dele nenhuma técnica inimiga funciona: sem escudos, sem reforços e sem habilidades. A equipe se cura, e o pilar estoura no fim.', icon: 'ladder', behavior: 'field', ultimate: true, cast: 0.8, range: 28, radius: 7.5, tall: 9, duration: 4, every: 0.5, damage: 17, heal: 24, slow: 0.25, mute: 0.6, strip: true, quench: true, finale: { radius: 7.8, damage: 110, knock: 5, lift: 6 }, ai: { range: [2, 26] } },
  ],
};
