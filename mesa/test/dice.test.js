// node test/dice.test.js
import assert from 'node:assert/strict';
import { rollFormula, fillFormula } from '../public/js/dice.js';

const seq = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };

assert.equal(rollFormula('2d6+3', seq(4, 5)).total, 12);
assert.equal(rollFormula('4d6kh3', seq(1, 6, 3, 5)).total, 14);
assert.equal(rollFormula('2d20kl1', seq(17, 4)).total, 4);
assert.equal(rollFormula('1d20+(9-10)/2', seq(10)).total, 9);        // divisão arredonda para baixo
assert.equal(rollFormula('0d20kh1', seq(15, 3)).total, 3);           // Ordem Paranormal: 0 dados = pior de 2
assert.equal(rollFormula('d%', seq(42)).total, 42);
assert.equal(rollFormula('1d100<=50', seq(9)).outcome.text, 'Sucesso extremo');
assert.equal(rollFormula('1d100<=50', seq(20)).outcome.text, 'Sucesso difícil');
assert.equal(rollFormula('1d100<=50', seq(45)).outcome.text, 'Sucesso');
assert.equal(rollFormula('1d100<=50', seq(80)).outcome.text, 'Falha');
assert.equal(rollFormula('1d20>=15', seq(15)).outcome.success, true);
assert.equal(fillFormula('1d20+(@-10)/2', 16), '1d20+(16-10)/2');
assert.equal(fillFormula('1d20+@[Força]', 0, (n) => (n === 'Força' ? 3 : 0)), '1d20+3');
for (const bad of ['', '5', '2d', '1d1', '1000d6', '(1d6', '1d20+', 'abc']) {
  assert.throws(() => rollFormula(bad), undefined, bad);
}
console.log('dados: tudo certo');
