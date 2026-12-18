// IA da miniatura 3D: olha a foto do personagem e devolve a "receita" do boneco (minispec.js).
// Usa a API da Anthropic (Claude). Para ligar, coloque a chave ANTHROPIC_API_KEY nas variáveis de
// ambiente do painel da hospedagem (nunca no código). Sem a chave, a opção aparece desligada.
// MESA_IA_FAKE=1 liga um modo de teste que não chama a API (inventa a receita a partir da imagem).
import fsp from 'node:fs/promises';
import crypto from 'node:crypto';
import { MINI_SCHEMA, MINI_ENUMS, MINI_COLORS, cleanMini } from './public/js/minispec.js';

const MODEL = process.env.MESA_IA_MODELO || 'claude-opus-5-5';
const FAKE = process.env.MESA_IA_FAKE === '1';
const MEDIA = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

export const aiEnabled = () => FAKE || !!process.env.ANTHROPIC_API_KEY;

const SYSTEM = `Você ajuda uma mesa de RPG online a transformar o retrato de um personagem numa miniatura 3D simples, estilo boneco de mesa (cabeça grande, corpo pequeno).
Olhe a imagem e preencha cada campo com o que mais se parece. Não existe "não sei": escolha a opção mais próxima.
Cores sempre em #rrggbb, tiradas da imagem (pele, cabelo, roupa principal, calça/botas, capa e detalhes).
Se for um animal ou monstro de quatro patas, use forma "quadrupede"; fantasmas, espíritos e coisas que flutuam, "flutuante"; o resto, "humanoide".
Se a imagem não mostrar um personagem (paisagem, objeto, texto), descreva um aventureiro genérico com as cores da imagem.`;

let client = null;
async function anthropic() {
  if (client) return client;
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  client = new Anthropic({ timeout: 90_000, maxRetries: 1 });
  return client;
}

// file: caminho da imagem no disco; ext: png | jpg | webp | gif
export async function describeCharacter(file, ext) {
  const buf = await fsp.readFile(file);
  if (FAKE) return fakeSpec(buf);
  const sdk = await import('@anthropic-ai/sdk');
  const api = await anthropic();
  let resp;
  try {
    resp = await api.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',                 // se o modelo recusar, a API tenta outro modelo recomendado
      output_config: { effort: 'low', format: { type: 'json_schema', schema: MINI_SCHEMA } },
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: MEDIA[ext] || 'image/png', data: buf.toString('base64') } },
          { type: 'text', text: 'Monte a receita da miniatura deste personagem.' },
        ],
      }],
    });
  } catch (e) {
    const A = sdk.default;
    if (e instanceof A.AuthenticationError || e instanceof A.PermissionDeniedError) throw new Error('A chave da IA (ANTHROPIC_API_KEY) não foi aceita. Confira no painel da hospedagem.');
    if (e instanceof A.RateLimitError) throw new Error('A IA está ocupada agora. Tente de novo daqui a pouco.');
    if (e instanceof A.BadRequestError) { console.error('IA:', e.message); throw new Error('A IA não conseguiu ler essa imagem.'); }
    if (e instanceof A.APIError) { console.error('IA:', e.status, e.message); throw new Error('A IA não respondeu direito. Tente de novo.'); }
    console.error('IA:', e);
    throw new Error('Não consegui falar com a IA agora.');
  }
  if (resp.stop_reason === 'refusal') throw new Error('A IA não quis analisar essa imagem. Tente outra foto.');
  const text = resp.content.find(b => b.type === 'text')?.text || '';
  let spec;
  try { spec = JSON.parse(text); } catch { throw new Error('A IA respondeu algo que não deu para entender. Tente de novo.'); }
  return cleanMini(spec);
}

// Modo de teste: receita estável tirada dos bytes da imagem (a mesma imagem dá sempre o mesmo boneco)
function fakeSpec(buf) {
  const h = crypto.createHash('sha256').update(buf).digest();
  let i = 0;
  const pick = (list) => list[h[i++ % h.length] % list.length];
  const out = {};
  for (const [k, list] of Object.entries(MINI_ENUMS)) out[k] = k === 'forma' ? 'humanoide' : pick(list);
  for (const k of Object.keys(MINI_COLORS)) out[k] = '#' + [0, 1, 2].map(() => (h[i++ % h.length] % 200 + 40).toString(16).padStart(2, '0')).join('');
  out.capa = h[i++ % h.length] % 2 === 0;
  out.cauda = false;
  out.descricao = 'Personagem de teste (modo sem IA)';
  return cleanMini(out);
}
