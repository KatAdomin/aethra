// Pegadas: marcas pequenas e translúcidas que ficam no chão a cada passo e somem sozinhas. Nada sai do chão nem segue o corpo.
// Cada uma recebe update(dt, s), com s = { ch, p: posição, on: correndo e visível, ground: pisando }.
import * as THREE from '../../lib/three.module.min.js';
import { V, col, basic } from '../effects/parts.js';

const foot = V(0, 0, 0);
/** Chama `fn(s, pé, lado)` a cada passada, no mesmo ritmo da animação. */
const steps = fn => { let was = null; return s => { const k = Math.floor(s.ch.anim.phase / Math.PI); if (was !== null && k !== was && s.on && s.ground) fn(s, s.ch.boneWorld(k % 2 ? 'footL' : 'footR', foot), k % 2 ? 1 : -1); was = k; }; };

/** Formas deitadas no chão, com a ponta do pé para a frente. Medidas em metros. */
const oval = (x, y, rx, ry, a = 0) => { const s = new THREE.Shape(); s.absellipse(x, y, rx, ry, 0, Math.PI * 2, false, a); return s; };
const flat = (...shapes) => new THREE.ShapeGeometry(shapes, 7).rotateX(Math.PI / 2);
const SOLE = flat(oval(-0.004, 0.115, 0.056, 0.098, -0.1), oval(0, -0.07, 0.042, 0.056));
const PAW = flat(oval(0, 0, 0.066, 0.054), ...[[-0.078, 0.066, 0.4], [-0.029, 0.106, 0.12], [0.029, 0.106, -0.12], [0.078, 0.066, -0.4]].map(([x, y, a]) => oval(x, y, 0.021, 0.031, a)));
const FLOWER = flat(...Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2; return oval(-Math.sin(a) * 0.066, Math.cos(a) * 0.066, 0.031, 0.045, a); }));

// um olho aberto: contorno de amêndoa, pupila em fenda e três cílios
const EYE = (() => { const lid = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, -w); s.quadraticCurveTo(h * 2, 0, 0, w); s.quadraticCurveTo(-h * 2, 0, 0, -w); return s; }, rim = lid(0.15, 0.088); rim.holes.push(lid(0.118, 0.062)); const lash = [-0.07, 0, 0.07].map(y => { const s = new THREE.Shape(); s.moveTo(0.075, y - 0.014); s.lineTo(0.125, y * 1.35); s.lineTo(0.075, y + 0.014); return s; }); return flat(rim, oval(0, 0, 0.03, 0.05), ...lash); })();

const DARK = new THREE.Color('#1a1530'), PALE = new THREE.Color('#fff6e6');
/** o: opacidade no começo, já baixa de propósito. */
const print = (fx, geo, color, { o = 0.3, life = 2 } = {}) => {
  const step = steps((s, f, side) => {
    const yaw = s.ch.root.rotation.y, m = basic(color, o), e = fx.put(geo, m, V(f.x + Math.sin(yaw) * 0.05, s.p.y + 0.025, f.z + Math.cos(yaw) * 0.05), life, q => { m.opacity = o * Math.min(1, (1 - q) * 1.6); });
    e.o.renderOrder = 2; e.o.rotation.y = yaw + side * 0.1; e.o.scale.x = side;
  }); return { update: (dt, s) => step(s) };
};

export const TRAILS = {
  'trail.sole': fx => print(fx, SOLE, DARK, { o: 0.34, life: 2.2 }),
  'trail.light': (fx, C) => print(fx, SOLE, col(C.main).clone().lerp(PALE, 0.12), { o: 0.5, life: 1.8 }),
  'trail.paw': (fx, C) => print(fx, PAW, col(C.main).clone().lerp(DARK, 0.5), { o: 0.42 }),
  'trail.eye': (fx, C) => print(fx, EYE, col(C.main).clone().lerp(DARK, 0.3), { o: 0.62, life: 2.1 }),
  'trail.flower': (fx, C) => print(fx, FLOWER, col(C.main).clone().lerp(DARK, 0.12), { o: 0.5 }),
};
