// Opções de conexão: o que existe, os nomes na tela e o que cada uma muda.
/** every: 1 = 20 fotos por segundo, 2 = 10. batch: comandos por mensagem (60 comandos por segundo ao todo). */
export const DATA = [{ label: 'Economia de dados', every: 2, batch: 4 }, { label: 'Normal', every: 1, batch: 2 }, { label: 'Resposta mais rápida', every: 1, batch: 1 }];
export const SMOOTH_NAMES = ['Automática', 'Menor atraso', 'Mais estável'];
/** Conserta o que veio do armazenamento. Na primeira vez respeita o modo de economia do aparelho. */
export function fixNet(n, link = globalThis.navigator?.connection) {
  const pick = (v, list, d) => Number.isInteger(v) && v >= 0 && v < list.length ? v : d; return { data: pick(n?.data, DATA, link?.saveData || /2g/.test(link?.effectiveType || '') ? 0 : 1), smooth: pick(n?.smooth, SMOOTH_NAMES, 0), show: !!n?.show };
}
/** 0 boa, 1 regular, 2 ruim. rtt e jitter em ms; quiet: segundos sem notícia do servidor. */
export const quality = (rtt, jitter, quiet) => quiet > 0.7 || rtt > 260 || jitter > 130 ? 2 : rtt > 130 || jitter > 55 || quiet > 0.35 ? 1 : 0;
