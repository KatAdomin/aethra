// config.js — servidor oficial do jogo.
// OFFICIAL_SITE é preenchido depois que o servidor é criado no Render (ex.: 'https://aethra-xyz.onrender.com').
// O jogo aberto por esse endereço conecta sozinho ao servidor (mesmo endereço, via wss://).
export const OFFICIAL_SITE = '';

// O jogo foi aberto pelo próprio servidor do Aethra? (ele responde em /health)
export async function detectHomeServer() {
  if (!/^https?:$/.test(location.protocol)) return null;
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 70000); // o servidor grátis pode estar acordando
    const r = await fetch('/health', { cache: 'no-store', signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) return null;
    const j = await r.json();
    if (j?.game !== 'aethra') return null;
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  } catch { return null; }
}
