// Todo gasto vira recibo, e todo recibo pode voltar a ser a coisa comprada. De preferência, em cima do inimigo.
export default {
  id: 'character38', model: 'character38', role: 'strategist', tag: 'Recibos e surpresas',
  health: 600, speed: 6.5, jump: 9,
  colors: { main: '#ffcf8a', alt: '#8fe0ff', deep: '#5a4a3a' },
  difficulty: 3,
  ai: { range: [6, 14] },
  primary: { id: 'c38_primary', name: 'Notas Cortantes', desc: 'Três recibos afiados de uma vez. De perto, acertam todos.', icon: 'receipts', behavior: 'volley', interval: 0.52, count: 3, spread: 3.4, damage: 19.5, speed: 46, radius: 0.24, life: 0.5, fx: 'receipts' },
  abilities: [
    { id: 'c38_refund', name: 'Reembolso', desc: 'Troca um recibo por um salto alto para trás ou para onde estiver andando.', icon: 'refund', behavior: 'leap', cooldown: 9, distance: 8, duration: 0.42, lift: 8.5, mend: 40, ai: 'escape' },
    { id: 'c38_delivery', name: 'Entrega Expressa', desc: 'Uma encomenda pesada cai no ponto mirado.', icon: 'delivery', behavior: 'crate', cooldown: 8, cast: 0.2, range: 22, delay: 0.6, radius: 3.6, damage: 82, knock: 6, lift: 6, ai: { range: [2, 20] } },
    { id: 'c38_spring', name: 'Fonte Termal', desc: 'Abre uma fonte de água quente: cura aliados e atrasa inimigos que entrarem.', icon: 'hotspring', behavior: 'field', cooldown: 14, cast: 0.3, range: 12, radius: 4.6, duration: 6, every: 0.5, damage: 6, heal: 24, slow: 0.35, ai: { support: 14 } },
    { id: 'c38_ultimate', name: 'Liquidação Total', desc: 'Tudo o que já comprou cai do céu. Por último, a casa.', icon: 'clearance', behavior: 'downpour', ultimate: true, cast: 0.6, range: 26, spread: 6.5, count: 9, every: 0.24, delay: 0.55, radius: 2.9, damage: 58, knock: 4, lift: 4, last: { delay: 0.8, radius: 7, damage: 210, knock: 9, lift: 8, stun: 0.5 }, ai: { range: [2, 24] } },
  ],
};
