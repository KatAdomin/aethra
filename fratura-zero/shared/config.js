// Constantes da simulação. Cliente e servidor importam ESTE arquivo: mudar aqui muda os dois.
export const GAME_NAME = 'Fratura Zero';
export const PROTOCOL_VERSION = 1;

export const TICK_RATE = 60;          // passos de simulação por segundo
export const TICK_DT = 1 / TICK_RATE;
export const TEAM_SIZE = 6;           // 6v6 (usado a partir da Fase 3)

export const PHYSICS = Object.freeze({
  gravity: 24,
  terminalSpeed: 32,
  radius: 0.4,          // raio do corpo
  height: 1.8,          // altura do corpo
  stepHeight: 0.45,     // degrau que se sobe sem pular
  groundAccel: 60,
  groundFriction: 11,
  airAccel: 20,
  coyoteTime: 0.1,      // ainda pode pular logo após sair da borda
  jumpBuffer: 0.12,     // pulo apertado pouco antes de tocar o chão
  backpedal: 0.82,      // andar para trás é um pouco mais lento
  maxStep: 0.25,        // deslocamento máximo por subpasso (evita atravessar parede)
  killY: -12,           // abaixo disso, volta ao ponto de início
});

// Botões de um quadro de entrada, em bits: o mesmo formato vai pela rede na Fase 3.
export const BTN = Object.freeze({ JUMP: 1, MOBILITY: 2 });
