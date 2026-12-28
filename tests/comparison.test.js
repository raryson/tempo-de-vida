import test from 'node:test';
import assert from 'node:assert/strict';
import '../extension/comparison.js';
const { compare, playfulMessage } = globalThis.TempoComparison;
test('comparação usa o mesmo múltiplo salarial e converte o preço', () => {
  const rows = compare({ price: 300, salary: 3242, weekly: 40, rates: { BRL: 1, USD: 0.2, CNY: 1, PYG: 1000 } });
  assert.equal(rows.length, 4);
  assert.equal(rows[0].monthlySalary, 3242);
  assert.equal(rows[1].localPrice, 60);
  assert.equal(rows[1].monthlySalary, 2 * 7.25 * 40 * 52 / 12);
  assert.equal(rows[2].monthlySalary, 5480);
  assert.equal(rows[3].monthlySalary, 6088000);
  assert.deepEqual(compare({ price: 300, salary: 0, weekly: 40 }), []);
});
test('mensagens usam a jornada diária configurada', () => {
  assert.match(playfulMessage(8, 8), /expediente inteiro/);
  assert.match(playfulMessage(24, 8), /férias/);
  assert.match(playfulMessage(40, 8), /minissérie/);
  assert.equal(playfulMessage(NaN, 8), '');
});
