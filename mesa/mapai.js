// IA de visão que "lê" o mapa (só no servidor): a imagem vai para a API Gemini do Google, que devolve
// cada coisa do mapa com uma caixa ([ymin, xmin, ymax, xmax] de 0 a 1000) e o tipo (muro, casa, árvore,
// mesa…). A chave fica só no painel da hospedagem: GEMINI_API_KEY. Opcional: MESA_MAPA_MODELO.
// MESA_MAPA_FAKE=1 devolve objetos de exemplo sem chamar a IA (testes).
import fs from 'node:fs/promises';
import { KINDS, KIND_NAMES, ASK, parseAiObjects } from './public/js/mapmodel.js';

export const FAKE = process.env.MESA_MAPA_FAKE === '1';
const MODEL = process.env.MESA_MAPA_MODELO || 'gemini-3.8-flash';
const BASE = 'https://generativelanguage.googleapis.com/v1beta';
let workingModel = null;      // o modelo que funcionou (se o padrão não existir, a mesa procura outro)
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

export const mapAiEnabled = () => FAKE || !!process.env.GEMINI_API_KEY;

const PROMPT = `This image is a top-down battle map for a tabletop RPG (seen from above).
Find what is drawn on it so it can be rebuilt in 3D. Return ONLY JSON, no code fences, in this exact form:
{"objetos":[{"tipo":"<type>","box_2d":[ymin,xmin,ymax,xmax],"rotulo":"<short description in Portuguese>"}]}
box_2d is the bounding box normalized to 0-1000 (y first, then x).
Allowed "tipo" values (use exactly these words):
${KINDS.filter(k => k !== ASK).map(k => `- ${k}: ${KIND_NAMES[k]}`).join('\n')}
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

// Pergunta ao Google quais modelos "flash" a chave pode usar (quando o nome padrão não existe mais)
async function findFlashModel(key) {
  try {
    const res = await fetch(`${BASE}/models?pageSize=200&key=${encodeURIComponent(key)}`);
    const body = await res.json().catch(() => null);
    const names = (body?.models || [])
      .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
      .map(m => String(m.name || '').replace(/^models\//, ''))
      .filter(n => /flash/i.test(n) && !/image|tts|audio|live|thinking-exp|embedding/i.test(n));
    // prefere os mais novos e estáveis: sem "preview"/"exp", e "-lite" por último
    const score = (n) => (/(preview|exp)/i.test(n) ? 2 : 0) + (/lite/i.test(n) ? 1 : 0);
    const ver = (n) => Number((/(\d+(?:\.\d+)?)/.exec(n) || [0, 0])[1]);
    names.sort((x, y) => score(x) - score(y) || ver(y) - ver(x));
    return names[0] || null;
  } catch { return null; }
}

// Manda uma imagem + pergunta para a IA de visão e devolve o texto da resposta (JSON).
// Se o nome do modelo não existir, procura outro "flash" que a chave possa usar.
export async function geminiImage(prompt, file, ext, maxTokens = 8192) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('A IA não está ligada (falta GEMINI_API_KEY no painel)');
  const data = (await fs.readFile(file)).toString('base64');
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: MIME[ext] || 'image/jpeg', data } }] }],
    generationConfig: { response_mime_type: 'application/json', maxOutputTokens: maxTokens },
  });
  const call = async (model) => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 150_000);
    try {
      const res = await fetch(`${BASE}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' }, body });
      return { res, json: await res.json().catch(() => null) };
    } catch (e) {
      throw new Error(e.name === 'AbortError' ? 'A IA demorou demais para responder. Tente de novo.' : 'Não consegui falar com a IA (internet do servidor).');
    } finally { clearTimeout(timer); }
  };
  let model = workingModel || MODEL;
  let { res, json } = await call(model);
  if (res.status === 404) {
    const other = await findFlashModel(key);
    if (other && other !== model) { console.warn(`IA: modelo "${model}" não existe, usando "${other}"`); model = other; ({ res, json } = await call(model)); }
  }
  if (!res.ok) {
    const msg = String(json?.error?.message || '');
    console.warn('IA respondeu', res.status, msg.slice(0, 300));
    if (res.status === 429) throw new Error('A cota grátis da IA acabou por enquanto. Tente mais tarde (ou amanhã).');
    if (res.status === 400 && /api key/i.test(msg)) throw new Error('A chave da IA (GEMINI_API_KEY) não é válida. Confira no painel da Square Cloud.');
    if (res.status === 403) throw new Error('A chave da IA não tem permissão. Confira a GEMINI_API_KEY no painel.');
    if (res.status === 404) throw new Error('Não achei um modelo de IA para essa chave. Ponha um nome de modelo em MESA_MAPA_MODELO no painel.');
    if (res.status === 400 && /location|region|country/i.test(msg)) throw new Error('O Google não libera essa IA na região do servidor.');
    throw new Error(`A IA deu erro (${res.status}). Tente de novo.`);
  }
  workingModel = model;
  const cand = json?.candidates?.[0];
  const text = (cand?.content?.parts || []).map(p => p.text || '').join('');
  if (!text) throw new Error(cand?.finishReason === 'SAFETY' ? 'A IA não quis analisar essa imagem.' : 'A IA não devolveu nada. Tente de novo.');
  return text;
}

function fakeAnswer(opts) {
  if (opts.regions?.length) return opts.regions.map(r => ({ tipo: 'barril', box_2d: [r[0] + (r[2] - r[0]) * 0.3, r[1] + (r[3] - r[1]) * 0.3, r[0] + (r[2] - r[0]) * 0.7, r[1] + (r[3] - r[1]) * 0.7], rotulo: 'Barril achado' }));
  return SAMPLE;
}

// opts.regions: caixas [y0,x0,y1,x1] onde o mestre pediu "o que é isto?" (a IA só olha ali)
// opts.hints: o que o mestre já marcou ({k, b}), para a IA não repetir nem contradizer
export async function detectMapObjects(file, ext, opts = {}) {
  const inside = (o) => !opts.regions?.length || opts.regions.some(r => {
    const cy = (o.b[0] + o.b[2]) / 2, cx = (o.b[1] + o.b[3]) / 2;
    return cy >= r[0] - 5 && cy <= r[2] + 5 && cx >= r[1] - 5 && cx <= r[3] + 5;
  });
  if (FAKE) { await new Promise(r => setTimeout(r, 300)); return parseAiObjects(JSON.stringify({ objetos: fakeAnswer(opts) })).filter(inside); }
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('A IA do mapa não está ligada (falta GEMINI_API_KEY no painel)');
  let prompt = PROMPT;
  if (opts.hints?.length) prompt += `\nThe game master already marked these (do not repeat them): ${JSON.stringify(opts.hints.slice(0, 80).map(o => ({ tipo: o.k, box_2d: o.b })))}`;
  if (opts.regions?.length) prompt += `\nIMPORTANT: look ONLY inside these areas the game master selected (box_2d, 0-1000): ${JSON.stringify(opts.regions)}. Say what each thing inside them is, with box_2d in coordinates of the WHOLE image. If an area is one single thing (a house, a pond, a road…), return it with the area's box.`;
  const text = await geminiImage(prompt, file, ext, 32768);
  const objs = parseAiObjects(text).filter(inside);
  if (!objs.length) throw new Error(opts.regions?.length ? 'A IA não reconheceu nada nas áreas marcadas. Tente uma caixa maior ou marque à mão.' : 'A IA não achou nada reconhecível nesse mapa.');
  return objs;
}
