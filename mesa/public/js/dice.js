// Motor de dados da Mesa. Usado pelo servidor (que rola de verdade) e pela página (só para validar).
// Fórmulas aceitas:
//   d20, 2d6+3, 1d20+(14-10)/2, 4d6kh3 (fica com os 3 maiores), 2d20kl1 (fica com o menor),
//   1d100<=45 (teste contra um alvo), 3d20kh1 (Ordem Paranormal), d% (= d100).
//   Divisão arredonda para baixo. Regra da Ordem Paranormal: 0dXkh1 rola 2 dados e fica com o menor.

const MAX_DICE = 200;
const MAX_SIDES = 1000;

const defaultRng = (sides) => 1 + Math.floor(Math.random() * sides);

function tokenize(src) {
  const toks = [];
  let i = 0;
  const s = src.toLowerCase();
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    if (c >= '0' && c <= '9') {
      let j = i;
      while (j < s.length && s[j] >= '0' && s[j] <= '9') j++;
      if (j - i > 6) throw new Error('Número grande demais');
      toks.push({ type: 'num', n: parseInt(s.slice(i, j), 10), v: s.slice(i, j) });
      i = j; continue;
    }
    if (c === 'k') {
      const m = s[i + 1];
      if (m === 'h' || m === 'l') { toks.push({ type: 'kw', v: 'k' + m }); i += 2; continue; }
      toks.push({ type: 'kw', v: 'kh' }); i++; continue;
    }
    if (c === '<' || c === '>') {
      if (s[i + 1] === '=') { toks.push({ type: 'cmp', v: c + '=' }); i += 2; continue; }
      toks.push({ type: 'cmp', v: c }); i++; continue;
    }
    if (c === '=') { toks.push({ type: 'cmp', v: '=' }); i += s[i + 1] === '=' ? 2 : 1; continue; }
    if (c === 'x' || c === '×') { toks.push({ type: 'op', v: '*' }); i++; continue; }
    if ('d+-*/()%'.includes(c)) { toks.push({ type: 'op', v: c }); i++; continue; }
    throw new Error(`Símbolo não reconhecido: "${src[i]}"`);
  }
  return toks;
}

export function rollFormula(formula, rng = defaultRng) {
  const src = String(formula ?? '').trim();
  if (!src) throw new Error('Fórmula vazia');
  if (src.length > 200) throw new Error('Fórmula longa demais');
  const toks = tokenize(src);
  let pos = 0;
  let diceRolled = 0;
  const dice = [];

  const peek = () => toks[pos];
  const next = () => toks[pos++];
  const isOp = (v) => peek() && peek().type === 'op' && peek().v === v;

  function expr() {
    let n = term();
    while (isOp('+') || isOp('-')) {
      const op = next().v;
      const r = term();
      n = op === '+'
        ? { val: n.val + r.val, txt: `${n.txt} + ${r.txt}` }
        : { val: n.val - r.val, txt: `${n.txt} - ${r.txt}` };
    }
    return n;
  }
  function term() {
    let n = unary();
    while (isOp('*') || isOp('/')) {
      const op = next().v;
      const r = unary();
      if (op === '*') n = { val: n.val * r.val, txt: `${n.txt} × ${r.txt}` };
      else {
        if (r.val === 0) throw new Error('Divisão por zero');
        n = { val: Math.floor(n.val / r.val), txt: `${n.txt} ÷ ${r.txt}` };
      }
    }
    return n;
  }
  function unary() {
    if (isOp('-')) { next(); const n = unary(); return { val: -n.val, txt: `-${n.txt}` }; }
    if (isOp('+')) { next(); return unary(); }
    return dicePart();
  }
  function dicePart() {
    const count = isOp('d') ? { val: 1, implicit: true } : primary();
    if (!isOp('d')) return count;
    next();
    const t = next();
    let sides;
    if (t && t.type === 'num') sides = t.n;
    else if (t && t.type === 'op' && t.v === '%') sides = 100;
    else throw new Error('Faltou o número de lados do dado (ex.: d20)');
    let keep = null;
    if (peek() && peek().type === 'kw') {
      const mode = next().v;
      let k = 1;
      if (peek() && peek().type === 'num') k = next().n;
      keep = { mode, k };
    }
    return rollDice(count.val, sides, keep);
  }
  function primary() {
    const t = next();
    if (!t) throw new Error('Fórmula incompleta');
    if (t.type === 'num') return { val: t.n, txt: String(t.n) };
    if (t.type === 'op' && t.v === '(') {
      const n = expr();
      const c = next();
      if (!c || c.v !== ')') throw new Error('Faltou fechar parênteses');
      return { val: n.val, txt: `(${n.txt})` };
    }
    throw new Error(`Símbolo inesperado: "${t.v}"`);
  }
  function rollDice(n, sides, keep) {
    if (!Number.isInteger(n) || n < 0) throw new Error('Quantidade de dados inválida');
    if (sides < 2 || sides > MAX_SIDES) throw new Error(`Dados de 2 a ${MAX_SIDES} lados`);
    let label = `${n}d${sides}${keep ? keep.mode + keep.k : ''}`;
    if (n === 0) {
      if (keep && keep.mode === 'kh') { n = 2; keep = { mode: 'kl', k: 1 }; label += ' (0 dados: pior de 2)'; }
      else throw new Error('Nenhum dado para rolar');
    }
    diceRolled += n;
    if (diceRolled > MAX_DICE) throw new Error(`No máximo ${MAX_DICE} dados por rolagem`);
    const results = [];
    for (let i = 0; i < n; i++) results.push(rng(sides));
    const kept = results.map(() => true);
    if (keep) {
      const k = Math.max(1, Math.min(n, keep.k));
      const order = results.map((v, i) => i).sort((a, b) =>
        keep.mode === 'kh' ? results[b] - results[a] : results[a] - results[b]);
      kept.fill(false);
      for (let i = 0; i < k; i++) kept[order[i]] = true;
    }
    const val = results.reduce((s, v, i) => s + (kept[i] ? v : 0), 0);
    dice.push({ sides, results, kept });
    const shown = results.map((v, i) => (kept[i] ? String(v) : `~${v}~`)).join(', ');
    return { val, txt: `${label} [${shown}]` };
  }

  const left = expr();
  let outcome = null;
  let detail = left.txt;
  if (peek() && peek().type === 'cmp') {
    const op = next().v;
    const right = expr();
    const a = left.val, b = right.val;
    const ok = op === '<=' ? a <= b : op === '>=' ? a >= b : op === '<' ? a < b : op === '>' ? a > b : a === b;
    outcome = { success: ok, text: ok ? 'Sucesso' : 'Falha', target: b };
    // Teste percentual (estilo Chamado de Cthulhu): 1d100 <= alvo, com graus de sucesso.
    const single = dice.length === 1 && dice[0].sides === 100 && dice[0].results.length === 1;
    if (op === '<=' && single) {
      if (a === 1 || (ok && a <= Math.floor(b / 5))) outcome.text = 'Sucesso extremo';
      else if (ok && a <= Math.floor(b / 2)) outcome.text = 'Sucesso difícil';
      else if (!ok && (a === 100 || (b < 50 && a >= 96))) outcome.text = 'Desastre';
    }
    detail = `${left.txt} ${op} ${right.txt}`;
  }
  if (pos < toks.length) throw new Error(`Sobrou algo na fórmula: "${toks[pos].v}"`);
  if (!dice.length) throw new Error('A fórmula precisa ter pelo menos um dado (ex.: 1d20)');
  return { formula: src, total: left.val, detail, dice, outcome };
}

// Troca @ pelo valor do campo e @[Nome do campo] pelo valor de outro campo da mesma ficha.
export function fillFormula(formula, selfValue, lookup) {
  return String(formula || '')
    .replace(/@\[([^\]]+)\]/g, (_, name) => {
      const v = lookup ? lookup(name.trim()) : null;
      return String(toNumber(v));
    })
    .replace(/@/g, String(toNumber(selfValue)));
}

function toNumber(v) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}
