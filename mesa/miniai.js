// IA de visão que lê a foto da ficha e monta a receita do boneco 3D (só no servidor, mesma chave do mapa:
// GEMINI_API_KEY). Diz o que a foto mostra: tipo de corpo, cabelo, barba, orelhas, chifres, asas, chapéu,
// roupa, armas, acessórios, capa e onde está o rosto. As cores exatas o navegador tira da própria foto.
import { MINI_ENUMS, MINI_COLORS } from './public/js/minispec.js';
import { geminiImage, FAKE } from './mapai.js';

const PROMPT = `This image is a portrait of a tabletop RPG character. Describe it so a small cartoon 3D miniature
can be built that looks like it. Return ONLY JSON, no code fences, with exactly these keys and one allowed value each:
${Object.entries(MINI_ENUMS).filter(([k]) => k !== 'rosto').map(([k, list]) => `"${k}": one of ${JSON.stringify(list)}`).join('\n')}
"capa": true or false (a cape or cloak on the back), "cauda": true or false (a tail),
${Object.keys(MINI_COLORS).map(k => `"${k}": hex color like "#a0522d"`).join(', ')},
"rostoBox": [ymin, xmin, ymax, xmax] of the character's face (from hairline to chin, ear to ear), normalized 0-1000, or null if no face,
"descricao": short description in Portuguese (max 80 chars).
Meanings: forma humanoide = stands on two legs, quadrupede = animal on four legs, flutuante = floating spirit/ghost/blob.
pele = skin (or fur/scales) color, corRoupa = main clothes/armor color, corRoupa2 = pants/boots color, corCapa = cape/hood color,
corDetalhe = trim/gems/magic color. arma = what is in the right hand (or the main weapon), maoEsquerda = the other hand.
roupa: armadura = metal armor, couro = leather, manto = long robe, vestido = dress, trapos = rags, tunica = ordinary clothes.
Pick the closest value when unsure.`;

const FAKE_ANSWER = { forma: 'humanoide', altura: 'media', porte: 'forte', cabelo: 'longo', barba: 'curta', orelhas: 'pontudas', chifres: 'nenhum',
  asas: 'nenhuma', chapeu: 'nenhum', roupa: 'armadura', arma: 'espada', maoEsquerda: 'escudo', acessorio: 'ombreiras', capa: true, cauda: false,
  corCapa: '#7a1f2b', corDetalhe: '#d8b04a', rostoBox: [120, 330, 480, 670], descricao: 'Guerreiro de armadura com espada e escudo' };

export async function describeCharacter(file, ext) {
  let data;
  if (FAKE) { await new Promise(r => setTimeout(r, 200)); data = FAKE_ANSWER; }
  else {
    const text = await geminiImage(PROMPT, file, ext, 2048);
    try { data = JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '')); } catch { throw new Error('A IA respondeu de um jeito que não entendi. Tente de novo.'); }
  }
  if (!data || typeof data !== 'object') throw new Error('A IA não descreveu o personagem. Tente de novo.');
  // só o que é válido passa; o resto o navegador completa com o que leu da foto
  const out = {};
  for (const [k, list] of Object.entries(MINI_ENUMS)) if (list.includes(data[k])) out[k] = data[k];
  for (const k of Object.keys(MINI_COLORS)) if (typeof data[k] === 'string' && /^#[0-9a-f]{6}$/i.test(data[k].trim())) out[k] = data[k].trim().toLowerCase();
  for (const k of ['capa', 'cauda']) if (typeof data[k] === 'boolean') out[k] = data[k];
  const b = data.rostoBox;
  if (Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) && b[2] > b[0] && b[3] > b[1]) {
    // [ymin, xmin, ymax, xmax] 0-1000 -> [x0, y0, x1, y1] 0-1
    out.rostoBox = [b[1], b[0], b[3], b[2]].map(v => Math.max(0, Math.min(1, v / 1000)));
  }
  if (typeof data.descricao === 'string') out.descricao = data.descricao.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 90);
  return out;
}
