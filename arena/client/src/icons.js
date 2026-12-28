// Ícones das habilidades (desenho próprio, em SVG). A cor vem do personagem.
const P = {
  orb: '<circle cx="32" cy="32" r="11" fill="currentColor"/><circle cx="32" cy="32" r="19" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="22 8"/><path d="M4 32h10M50 32h10" stroke="currentColor" stroke-width="4"/>',
  blink: '<path d="M10 44 30 12l-3 16h12L22 52l4-14z" fill="currentColor"/><path d="M42 20h14M46 32h12M40 44h12" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  pull: '<circle cx="32" cy="32" r="7" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M32 6v13M27 14l5 6 5-6M32 58V45M27 50l5-6 5 6M6 32h13M14 27l6 5-6 5M58 32H45M50 27l-6 5 6 5"/></g>',
  push: '<path d="M8 32l14-9v18z" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M30 20q8 12 0 24M40 13q13 19 0 38M50 7q17 25 0 50"/></g>',
  converge: '<circle cx="21" cy="32" r="13" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="43" cy="32" r="13" fill="none" stroke="currentColor" stroke-width="4"/><path d="M32 25q6 7 0 14-6-7 0-14z" fill="currentColor"/><path d="M32 4v10M32 50v10" stroke="currentColor" stroke-width="4"/>',
  fist: '<path d="M14 26q0-6 6-6h22q8 0 8 9v8q0 13-13 13H25q-11 0-11-11z" fill="currentColor"/><path d="M23 20v12M32 20v12M41 21v11M14 38h16" stroke="#0b0e1a" stroke-width="3"/>',
  dash: '<path d="M26 14 52 32 26 50l6-18z" fill="currentColor"/><path d="M6 20h14M4 32h18M6 44h14" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  slam: '<path d="M24 4h16v18h9L32 40 15 22h9z" fill="currentColor"/><path d="M6 46l10-3 6 6 10-6 10 6 6-6 10 3M14 58h36" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>',
  echo: '<path d="M6 28q0-5 5-5h13q7 0 7 7v6q0 9-9 9h-7q-9 0-9-8z" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M38 24q5 9 0 18M46 17q10 16 0 32M55 11q14 22 0 43"/></g>',
  rage: '<path d="M32 4q4 12 13 19 9 8 9 19 0 18-22 18T10 42q0-8 6-14 1 7 6 8-3-18 10-32z" fill="currentColor"/><path d="M32 34q8 7 8 13 0 7-8 7t-8-7q0-6 8-13z" fill="#0b0e1a"/>',
  blades: '<path d="M8 50 40 10l4 8-30 36zM24 56 54 22l3 8-27 28zM6 34 24 8l3 7L10 39z" fill="currentColor"/>',
  sink: '<path d="M32 6v24M23 22l9 10 9-10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="32" cy="45" rx="25" ry="9" fill="currentColor"/><ellipse cx="32" cy="45" rx="13" ry="4" fill="#0b0e1a"/>',
  hound: '<path d="M10 58 14 30 8 8l16 11h14L54 8l-5 22 5 28-14-9-8 9-8-9z" fill="currentColor"/><path d="M20 30l8 5M44 30l-8 5" stroke="#0b0e1a" stroke-width="4" stroke-linecap="round"/>',
  snare: '<path d="M12 58q-6-24 8-34 6 14-1 34zM30 58q-8-32 4-52 8 24 1 52zM45 58q-4-20 8-32 5 16-1 32z" fill="currentColor"/>',
  domain: '<circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" stroke-width="4"/><path d="M32 14 47 41H17z" fill="currentColor"/><path d="M32 50 17 24h30z" fill="none" stroke="currentColor" stroke-width="3"/>',
  nail: '<path d="M12 6 24 8 21 17 54 54l4 6-7-3L15 22l-8 4z" fill="currentColor"/>',
  leap: '<path d="M52 50Q46 14 18 24" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M26 10 6 26l22 12z" fill="currentColor"/><path d="M10 54h26" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  detonate: '<path d="m32 3 6 15 14-8-5 15 15 5-14 7 8 14-16-4-5 15-7-14-15 7 5-15-14-6 15-6-6-14 15 6z" fill="currentColor"/><circle cx="32" cy="32" r="6" fill="#0b0e1a"/>',
  hammer: '<path d="M12 12h26l10 9-4 8H12z" fill="currentColor"/><path d="M27 30v28" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><path d="M52 34l6 3M50 42l7 7" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  resonance: '<path d="M32 10v44" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M22 10h20" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"><path d="M20 22q-8 11 0 22M11 15q-13 17 0 34M44 22q8 11 0 22M53 15q13 17 0 34"/></g>',
  jump: '<path d="M32 8 52 32H40v12H24V32H12z" fill="currentColor"/><path d="M14 54h36" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
};
export const icon = n => `<svg viewBox="0 0 64 64" aria-hidden="true">${P[n] || P.orb}</svg>`;
export const ICONS = Object.keys(P);
