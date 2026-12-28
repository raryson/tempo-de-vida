import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePrice, extractPrice, duration, workdayDuration, compoundProjection } from '../src/calculations.js';
test('valores monetários brasileiros', () => {
  assert.equal(parsePrice('R$ 3.500,50'), 3500.5);
  assert.equal(parsePrice('3.500'), 3500);
  assert.equal(parsePrice('29,90'), 29.9);
  assert.ok(Number.isNaN(parsePrice('')));
  assert.ok(Number.isNaN(parsePrice('-10')));
});
test('leitura de etiqueta', () => {
  assert.equal(extractPrice('PRODUTO R$ 1.299,90'), '1.299,90');
  assert.equal(extractPrice('Price 29.90'), '29,90');
  assert.equal(extractPrice('sem preço'), null);
});
test('duração do trabalho', () => {
  assert.equal(duration(0.5), '30 min');
  assert.equal(duration(2.25), '2 h 15 min');
  assert.equal(duration(1), '1 h');
});
test('dias usam a jornada diária configurada', () => {
  assert.equal(workdayDuration(17 + 20 / 60, 8), '2 dias e 1 h 20 min');
  assert.equal(workdayDuration(8, 8), '1 dia');
  assert.equal(workdayDuration(12, 6), '2 dias');
  assert.equal(workdayDuration(1.5, 8), '1 h 30 min');
  assert.equal(workdayDuration(5, 0), '—');
});
test('juros compostos anuais com aporte único', () => {
  const result = compoundProjection(300, 8, 20);
  assert.equal(result.future.toFixed(2), '1398.29');
  assert.equal((result.future - result.gain).toFixed(2), '300.00');
  assert.equal(compoundProjection(300, 0, 30).future, 300);
  assert.equal(compoundProjection(300, -100, 1).future, 0);
  assert.equal(compoundProjection(300, 8, 0), null);
  assert.equal(compoundProjection(300, NaN, 20), null);
  assert.equal(compoundProjection(-1, 8, 20), null);
});
