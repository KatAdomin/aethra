// Regras gerais da partida. Tudo que é ajuste de jogo fica aqui ou em shared/characters.
/** Versão da conversa entre navegador e servidor. Suba quando uma mudança exigir recarregar a página. */
export const PROTOCOL = 17;
export const CONFIG = {
  tick: 60,               // passos de simulação por segundo
  snapshotEvery: 3,       // envia estado a cada N passos (20 por segundo)
  teamSize: 4,
  fillWithBots: true,
  allowDuplicateHeroes: true,
  gravity: 23,
  killY: -14,
  respawnTime: 6,
  sprint: { time: 9, speed: 1.4 },                                 // corrida ao sair da base
  regenDelay: 6,          // segundos sem levar dano até começar a regenerar
  regenRate: 54,          // vida por segundo
  pack: { small: 310, big: 680 },                                  // cruzes de cura do mapa
  phase: { select: 20, ended: 22 },                               // o fim tem a cena de MVP e o placar
  // voo: quem está no ar leva mais dano. O teto conta a partir do chão que está embaixo; soltar cedo demais não vale (um toque duplo sem querer)
  flight: { frail: 1.5, ceiling: 11, grace: 0.35 },
  daze: { rest: 3, mult: 0.45 },                                   // quem acabou de ser atordoado resiste ao próximo atordoamento por um tempo
  ultimate: { passive: 0.6, perDamage: 0.045, perHeal: 0.06 },   // % por segundo e por ponto de dano/cura
  camera: { dist: 4.3, side: 0.85, height: 1.72 },
};
export const DT = 1 / CONFIG.tick;
export const PLAYER = { radius: 0.42, height: 1.8, step: 0.5, eye: 1.5 };

// Botões do comando do jogador
export const BTN = { JUMP: 1, PRIMARY: 2, A1: 4, A2: 8, A3: 16, A4: 32, RELOAD: 64 };
/** Quanto tempo sem atirar até o pente incompleto recarregar sozinho (s). */
export const IDLE_RELOAD = 2.5;
export const ABILITY_BTN = [BTN.A1, BTN.A2, BTN.A3, BTN.A4];

// Estados enviados como bits em cada foto do mundo
export const FLAG = { GROUND: 1, DASH: 2, ROOT: 4, SLOW: 8, INVULN: 16, EMPOWER: 32, DEAD: 64, STUN: 128, HIDDEN: 256, BOT: 512, CLOAK: 1024, ROLL: 2048, BRACE: 4096, BOOST: 8192, MUTE: 16384, CHARGED: 32768, FRAIL: 65536, WEAK: 131072, SHELTER: 262144, MIRROR: 524288, SOAR: 1048576, POISON: 2097152, RELOAD: 4194304 };
