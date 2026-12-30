// Nome e senha da conta: as mesmas regras no navegador (aviso na hora) e no servidor (que decide).
export const NAME = { min: 3, max: 16 }, PASS = { min: 6, max: 72 };
/** Senhas que qualquer um tenta primeiro. */
const EASY = new Set(['123456', '1234567', '12345678', '123456789', '1234567890', '654321', '111111', '000000', '123123', '112233', 'abcdef', 'abc123', 'qwerty', 'qwerty123', 'senha', 'senha123', 'senha1', 'password', 'password1', 'jogador', 'kaisenx', 'kaisen', 'iloveyou', 'teamo', 'brasil', 'flamengo', 'corinthians']);
export const tidy = s => (typeof s === 'string' ? s : '').normalize('NFC').replace(/\s+/g, ' ').trim();
/** Nome sem acento nem maiúscula: "José" e "jose" são o mesmo nome. */
export const fold = s => tidy(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** O que há de errado com o nome, ou ''. */
export function nameProblem(s) { const n = tidy(s); return !n ? 'Escreva um nome.' : /[^\p{L}\p{N} _.\-]/u.test(n) ? 'No nome, use só letras, números, espaço, ponto, hífen e _.' : n.length < NAME.min || fold(n).length < NAME.min ? `O nome precisa de pelo menos ${NAME.min} letras ou números.` : n.length > NAME.max ? `O nome pode ter até ${NAME.max} letras.` : ''; }
/** O que há de errado com uma senha nova, ou ''. */
export function passProblem(p, name = '') { const s = typeof p === 'string' ? p : ''; return !s ? 'Escreva uma senha.' : s.length < PASS.min ? `A senha precisa de pelo menos ${PASS.min} letras ou números.` : s.length > PASS.max ? `A senha pode ter até ${PASS.max} letras.` : EASY.has(s.toLowerCase()) || /^(.)\1*$/.test(s) ? 'Essa senha é fácil de adivinhar. Escolha outra.' : fold(s) === fold(name) ? 'A senha não pode ser igual ao nome.' : ''; }
