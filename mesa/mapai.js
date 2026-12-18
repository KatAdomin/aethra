// IA de visão que "lê" o mapa (só no servidor): a imagem vai para a API Gemini do Google, que devolve
// cada coisa do mapa com uma caixa ([ymin, xmin, ymax, xmax] de 0 a 1000) e o tipo (muro, casa, árvore,
// mesa…). A chave fica só no painel da hospedagem: GEMINI_API_KEY. Opcional: MESA_MAPA_MODELO.
// MESA_MAPA_FAKE=1 devolve objetos de exemplo sem chamar a IA (testes).
import fs from 'node:fs/promises';
import { KINDS, KIND_NAMES, parseAiObjects } from './public/js/mapmodel.js';

const FAKE = process.env.MESA_MAPA_FAKE === '1';
const MODEL = process.env.MESA_MAPA_MODELO || 'gemini-3.8-flash';
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

export const mapAiEnabled = () => FAKE || !!process.env.GEMINI_API_KEY;

const PROMPT = `This image is a top-down battle map for a tabletop RPG (seen from above).
Find what is drawn on it so it can be rebuilt in 3D. Return ONLY JSON, no code fences, in this exact form:
{"objetos":[{"tipo":"<type>","box_2d":[ymin,xmin,ymax,xmax],"rotulo":"<short description in Portuguese>"}]}
box_2d is the bounding box normalized to 0-1000 (y first, then x).
Allowed "tipo" values (use exactly these words):
${KINDS.map(k => `- ${k}: ${KIND_NAMES[k]}`).join('\n')}
Rules:
- parede: every wall as straight thin segments (one box per straight piece). Dark empty areas outside rooms/caves are "vazio".
- porta: doors, gates and openings in walls.
- construcao: each building/house/hut seen from above (its roof), one box per building.
- estrada, agua, floresta, grama, areia, lava, piso, ponte: areas; use several boxes to follow rivers and roads.
- arvore: each individual tree (up to 80). Furniture and objects (mesa, cadeira, cama, barril, caixa, bau, estante, etc.) one box each.
- Ignore the grid lines, tokens/characters, text and the map border.
- At most 300 items. Be precise with the boxes.`;

// objetos de exemplo para testes (não olham a imagem)
const SAMPLE = [
  { tipo: 'construcao', box_2d: [100, 100, 300, 300], rotulo: 'Casa de teste' },
  { tipo: 'estrada', box_2d: [600, 0, 700, 1000], rotulo: 'Estrada' },
  { tipo: 'arvore', box_2d: [400, 800, 470, 850], rotulo: 'Árvore' },
  { tipo: 'mesa', box_2d: [450, 450, 500, 550], rotulo: 'Mesa' },
  { tipo: 'barril', box_2d: [520, 420, 550, 445], rotulo: 'Barril' },
  { tipo: 'poco', box_2d: [400, 300, 460, 340], rotulo: 'Poço' },
];

export async function detectMapObjects(file, ext) {
  if (FAKE) { await new Promise(r => setTimeout(r, 300)); return parseAiObjects(JSON.stringify({ objetos: SAMPLE })); }
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('A IA do mapa não está ligada (falta GEMINI_API_KEY no painel)');
  const data = (await fs.readFile(file)).toString('base64');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent?key=${encodeURIComponent(key)}`;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 150_000);
  let res;
  try {
    res = await fetch(url, {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: MIME[ext] || 'image/jpeg', data } }] }],
        generationConfig: { response_mime_type: 'application/json', maxOutputTokens: 32768 },
      }),
    });
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'A IA demorou demais para responder. Tente de novo.' : 'Não consegui falar com a IA do mapa');
  } finally { clearTimeout(timer); }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = String(body?.error?.message || '');
    console.warn('IA do mapa respondeu', res.status, msg.slice(0, 300));
    if (res.status === 429) throw new Error('A cota grátis da IA acabou por enquanto. Tente mais tarde (ou amanhã).');
    if (res.status === 400 && /api key/i.test(msg)) throw new Error('A chave da IA (GEMINI_API_KEY) não é válida.');
    if (res.status === 403) throw new Error('A chave da IA não tem permissão. Confira a GEMINI_API_KEY no painel.');
    if (res.status === 404) throw new Error(`O modelo "${MODEL}" não existe mais. Troque MESA_MAPA_MODELO no painel.`);
    throw new Error('A IA do mapa deu erro. Tente de novo.');
  }
  const cand = body?.candidates?.[0];
  const text = (cand?.content?.parts || []).map(p => p.text || '').join('');
  if (!text) throw new Error(cand?.finishReason === 'SAFETY' ? 'A IA não quis analisar essa imagem.' : 'A IA não devolveu nada. Tente de novo.');
  const objs = parseAiObjects(text);
  if (!objs.length) throw new Error('A IA não achou nada reconhecível nesse mapa.');
  return objs;
}
