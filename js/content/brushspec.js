// content/brushspec.js — Pincel dos Sonhos: regras PURAS compartilhadas (servidor e modo offline).
// Interpretação → golpe com eventos; filtro de palavras; interpretação local (quando não há IA).
import { BRUSH } from './elemental.js';
import { normMove } from './kits.js';

export const SHAPES = ['projetil', 'chuva', 'explosao', 'onda', 'raio', 'area', 'parede', 'orbita', 'invocacao', 'corrente', 'espinhos', 'bumerangue', 'avanco'];

// ---------------------------------------------------------------- sem IA: filtro e interpretação locais
// palavras (início da palavra, sem acento) recusadas mesmo sem IA; 'cu' e 'fdp' só como palavra inteira
const BAD = ['porra', 'caralh', 'buceta', 'boceta', 'piroca', 'foder', 'fode', 'foda', 'puta', 'viado', 'arrombad', 'nazi', 'hitler', 'estupr', 'vadia', 'cuzao', 'merda', 'penis', 'vagina', 'sexo', 'sexual', 'pelad', 'nude', 'idiota', 'otario', 'imbecil', 'retardad', 'babaca', 'vagabund', 'desgracad', 'bosta', 'safad'];
const BAD_EXACT = ['cu', 'fdp', 'pnc', 'vsf', 'tnc'];
export function localBadWords(text) {
  const words = String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  return words.some((w) => BAD_EXACT.includes(w) || BAD.some((b) => w.startsWith(b)));
}
const NUMS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, 'três': 3, quatro: 4, cinco: 5, muitos: 5, muitas: 5, varios: 4, 'vários': 4, varias: 4, 'várias': 4 };
export function localInterpret(text) {
  const t = String(text || '').toLowerCase();
  const has = (re) => re.test(t);
  const forma = has(/chuva|cai(r|m)? do c[eé]u|meteor/) ? 'chuva' : has(/explo|bomba|estoura/) ? 'explosao' : has(/onda|tsunami|mar[eé]/) ? 'onda'
    : has(/raio|laser|feixe/) ? 'raio' : has(/parede|muro|barreira|muralha/) ? 'parede' : has(/gira|[oó]rbita|em volta de mim|ao meu redor/) ? 'orbita'
    : has(/monstro|criatura|bicho|invoc|ganha vida|drag[aã]o|lobo|gato|cachorro|golem|pet|anda at[eé]|corre at[eé]/) ? 'invocacao'
    : has(/corrente|salta entre|pula entre|encadeia/) ? 'corrente' : has(/espinho|estaca|sobe do ch[aã]o|brota/) ? 'espinhos'
    : has(/bumerangue|vai e volta|volta pra mim/) ? 'bumerangue' : has(/avan[cç]o|investida|corro|dash|me jogo/) ? 'avanco'
    : has(/[aá]rea|campo|po[cç]a|nuvem|zona|ch[aã]o/) ? 'area' : 'projetil';
  let q = 1; const m = t.match(/\b([1-5])\b/); if (m) q = +m[1]; else for (const [w, n] of Object.entries(NUMS)) if (new RegExp(`\\b${w}\\b`).test(t)) { q = n; break; }
  return sanitizeSpec({
    nome: '', frase: '', forma, quantidade: q,
    tamanho: has(/gigante|enorme|grande|imens/) ? 'grande' : has(/pequen|mini|min[uú]scul/) ? 'pequeno' : 'medio',
    velocidade: has(/r[aá]pid|veloz|ligeir/) ? 'rapida' : has(/lent|devagar/) ? 'lenta' : 'normal',
    duracao: has(/muito tempo|longa|dura muito/) ? 'longa' : has(/r[aá]pida|instant/) ? 'curta' : 'media',
    persegue: has(/persegu|teleguiad|segue o|vai atr[aá]s/), perfura: has(/atravessa|perfura|fura/), puxa: has(/puxa|suga|atrai/),
    empurrao: has(/empurra|arremessa longe|joga longe/) ? 'forte' : 'leve',
  });
}
const pick = (v, list, d) => (list.includes(v) ? v : d);
export function sanitizeSpec(x = {}) {
  const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
  return {
    nome: clean(x.nome, 24), frase: clean(x.frase, 110),
    forma: pick(x.forma, SHAPES, 'projetil'), quantidade: Math.max(1, Math.min(5, Math.floor(+x.quantidade) || 1)),
    tamanho: pick(x.tamanho, ['pequeno', 'medio', 'grande'], 'medio'), velocidade: pick(x.velocidade, ['lenta', 'normal', 'rapida'], 'normal'),
    duracao: pick(x.duracao, ['curta', 'media', 'longa'], 'media'), persegue: !!x.persegue, perfura: !!x.perfura, puxa: !!x.puxa,
    empurrao: pick(x.empurrao, ['nenhum', 'leve', 'forte'], 'leve'),
  };
}

// ---------------------------------------------------------------- interpretação → golpe
const FIELD_FX = { burn: 'fire', poison: 'thorn', freeze: 'snow', slow: 'snow', stun: 'void', bleed: 'img', none: 'img' };
// spec (sanitizado) + { dmg, maxDmg, status: chave de BRUSH.statuses } → { mv, cd, cost }
export function buildBrushMove(spec, { dmg, maxDmg, status }) {
  const S = sanitizeSpec(spec), q = S.quantidade;
  const sz = { pequeno: 0.7, medio: 1, grande: 1.5 }[S.tamanho], speed = { lenta: 16, normal: 24, rapida: 34 }[S.velocidade];
  const dur = { curta: 2, media: 3, longa: 4.5 }[S.duracao], knock = { nenhum: 0.5, leve: 2.5, forte: 6 }[S.empurrao];
  const stKey = BRUSH.statuses[status] ?? null, el = BRUSH.statusEl[status] || 'fisico';
  const ffx = FIELD_FX[stKey || 'none'];
  let mv, area;
  switch (S.forma) {
    case 'chuva': mv = { anim: 'raise', dur: 0.9, fx: [{ t: 'meteor', at: 0.4, n: 2 + q * 2, r: 1.6 * sz, every: 0.12, delay: 0.3, fx: 'img', pick: 'enemies', range: 14, cap: 2, knock }] }; area = 1.5 + 0.1 * q; break;
    case 'explosao': mv = { anim: 'bigcast', dur: 0.7, fx: [{ t: 'nova', at: 0.5, center: 'target', r: 3 * sz, fx: 'img', range: 18, knock }] }; area = 0.6 + sz; break;
    case 'onda': mv = { anim: 'overhead', dur: 0.7, windup: 0.35, strike: 0.55, fx: [{ t: 'wave', at: 0.5, len: 10 + 6 * sz, size: 1.6 * sz, img: 1, knock, speed }] }; area = 1 + 0.3 * sz; break;
    case 'raio': mv = { anim: 'cast', dur: 0.6, fx: [{ t: 'beam', at: 0.45, len: 14 + 4 * sz, w: 0.9 * sz, img: 1 }] }; area = 0.8 + 0.2 * sz; break;
    case 'area': mv = { anim: 'bigcast', dur: 0.7, fx: [{ t: 'field', at: 0.5, center: 'target', range: 18, r: 3 * sz, dur, ticks: Math.round(dur * 1.5), fx: ffx, img: 1, pull: S.puxa ? 1 : 0 }] }; area = 1.2 * sz + dur / 4; break;
    case 'parede': mv = { anim: 'bigcast', dur: 0.7, fx: [{ t: 'field', at: 0.5, center: 'front', dist: 4, shape: 'wall', len: 7 * sz, r: 1, dur, ticks: Math.round(dur * 1.5), fx: ffx === 'img' ? 'fire' : ffx, img: 1 }] }; area = 1 + dur / 5; break;
    case 'orbita': mv = { anim: 'raise', dur: 0.6, fx: [{ t: 'field', at: 0.3, follow: 1, r: 2.6 * sz, dur, ticks: Math.round(dur * 2), fx: 'img', img: 'orbit', push: S.empurrao === 'forte' ? 1 : 0 }] }; area = 1.2 + dur / 4; break;
    case 'invocacao': mv = { anim: 'raise', dur: 0.7, fx: [{ t: 'field', at: 0.5, center: 'front', dist: 2.5, drift: speed * 0.25, r: 2 * sz, dur, ticks: Math.round(dur * 1.5), fx: 'img', img: 'walker', knock }] }; area = 1.1 + dur / 4; break;
    case 'corrente': mv = { anim: 'cast', dur: 0.6, fx: [{ t: 'chain', at: 0.5, n: 2 + q, range: 9, img: 1 }] }; area = 0.8 + 0.15 * q; break;
    case 'espinhos': mv = { anim: 'slam', dur: 0.8, windup: 0.4, strike: 0.6, fx: [{ t: 'spikes', at: 0.55, n: 3 + q, step: 1.9, start: 2, r: 1.3 * sz, every: 0.06, fx: 'img' }] }; area = 0.8 + 0.12 * q; break;
    case 'bumerangue': mv = { anim: 'throw', dur: 0.55, fx: [{ t: 'boom', at: 0.45, dist: 10 + 3 * sz, speed, shape: 'img' }] }; area = 0.7; break;
    case 'avanco': mv = { anim: 'dash', dur: 0.7, lunge: 14, lf: 0.05, lt: 0.8, force: 1, fx: [{ t: 'dash', at: 0.05, to: 0.8, r: 2 * sz, hits: 1, img: 1 }] }; area = 0.8; break;
    default: mv = { anim: 'cast', dur: 0.5, fx: [{ t: 'proj', at: 0.45, n: q, spread: 0.16, shape: 'img', speed, size: 1.2 * sz, pierce: S.perfura ? 1 : 0, homing: S.persegue ? 1 : 0, noHome: S.persegue ? 0 : 1, life: 1.4, knock }] }; area = 0.25 + 0.18 * q + (S.perfura ? 0.3 : 0);
  }
  normMove(mv);
  // dano por acerto ajustado para o total no mesmo alvo ficar perto do escolhido (golpes de vários acertos rendem um pouco mais)
  for (const ev of mv.fx) if (ev.eh) ev.m = +((1 + 0.15 * (ev.eh - 1)) / ev.eh).toFixed(3);
  dmg = Math.max(1, Math.min(maxDmg, Math.round(dmg)));
  mv.fixed = dmg; mv.el = el;
  if (stKey && stKey !== 'bleed') mv.st = { [stKey]: BRUSH.statusDur[stKey] };
  if (stKey === 'bleed') mv.bleed = true;
  const power = dmg / Math.max(1, maxDmg);
  const cd = Math.max(BRUSH.draw.cdMin, Math.min(BRUSH.draw.cdMax, Math.round((4 + 7 * power + 2.2 * area + (stKey ? 1.5 : 0)) * 2) / 2));
  const cost = Math.max(10, Math.min(60, Math.round(10 + 16 * power + 6 * area)));
  return { mv, cd, cost, spec: S };
}
