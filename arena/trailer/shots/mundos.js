// Os mundos de cada um: os melhores instantes das cenas de MVP, com lente, luz e revelação do filme.
const s = (n, from, dur, look = {}, x = {}) => ({ scene: 'character' + n, from, dur, n: 5, hand: 0.6, light: { soft: 0.7, i: 3, rim: 5.5 }, look: { exp: 0.52, con: 0.36, sat: 1.05, bloom: 0.3, focus: { bone: 'head' }, ap: 6, ...look }, ...x });
export default {
  'mundos.palma1': s('12', 0.62, 16, { ap: 4 }, { cam: [{ t: 0, on: 'root', p: [0.35, 1.2, 1.9], q: [0.25, 1.25, 1.6], l: [0, 1.3, 0], f: 36, r: -4 }] }), 'mundos.palma2': s('12', 0.62, 16, { ap: 4 }, { cam: [{ t: 0, on: 'root', p: [-0.7, 1.0, 1.5], q: [-0.55, 1.05, 1.2], l: [0, 1.32, 0], f: 36, r: 7 }] }),
  'mundos.maki': s('06', 2.36, 32, { exp: 0.6 }), 'mundos.yuuta': s('05', 1.75, 32, { exp: 0.42 }), 'mundos.kashimo': s('31', 3.2, 32, { exp: 0.6 }), 'mundos.inumaki': s('07', 2.72, 32, { exp: 0.33, bloom: 0.15 }),
  'mundos.geto': s('40', 3.55, 32, { exp: 0.62 }), 'mundos.nanami': s('35', 3.2, 32), 'mundos.higuruma': s('25', 3.55, 32, { exp: 0.62 }), 'mundos.ishigori': s('24', 3.28, 32, { exp: 0.45 }), 'mundos.dagon': s('18', 3.35, 32, { exp: 0.4 }),
  'mundos.toji': s('28', 2.75, 17, { exp: 0.7 }), 'mundos.momo': s('37', 1.15, 17), 'mundos.mai': s('33', 3.55, 17), 'mundos.gakuganji': s('14', 1.85, 17, { exp: 0.6 }), 'mundos.hakari': s('09', 2.6, 17, { exp: 0.4 }), 'mundos.panda': s('08', 2.65, 17, { exp: 0.42 }), 'mundos.yuki': s('26', 3.8, 17), 'mundos.junpei': s('29', 3.4, 17, { exp: 0.6 }),
  'mundos.hazenoki': s('39', 3.7, 17), 'mundos.uraume': s('22', 3.7, 17, { exp: 0.45 }), 'mundos.naoya': s('21', 2.9, 17, { exp: 0.42 }), 'mundos.meimei': s('19', 2.5, 17), 'mundos.choso': s('11', 3.6, 17, { exp: 0.6 }), 'mundos.hana': s('41', 2.7, 17, { exp: 0.4 }),
};
