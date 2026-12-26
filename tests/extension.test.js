import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const content = readFileSync('extension/content.js', 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 35));

test('mostra configuração e calcula preço com centavos separados', async () => {
  const dom = new JSDOM(`<div class="poly-price__current"><span class="andes-money-amount">
    <span class="andes-money-amount__currency-symbol">R$</span>
    <span class="andes-money-amount__fraction">5.411</span><span class="andes-money-amount__cents">58</span>
  </span></div><p>Outro preço R$ 29,90</p>`, { runScripts: 'outside-only', pretendToBeVisual: true });
  let change;
  dom.window.chrome = { storage: {
    local: { get: async defaults => defaults },
    onChanged: { addListener: fn => { change = fn; } }
  } };
  try {
    dom.window.eval(content);
    await tick();
    let hints = [...dom.window.document.querySelectorAll('tempo-price-hint')];
    assert.equal(hints.length, 2);
    assert.equal(hints[0].dataset.amount, '5411.58');
    assert.equal(hints[0].shadowRoot.querySelector('.label').textContent, 'Configurar');
    change({ salary: { newValue: '3500' }, weekly: { newValue: '40' } }, 'local');
    assert.equal(hints[0].shadowRoot.querySelector('.label').textContent, '268 h');
    dom.window.document.querySelector('.andes-money-amount__cents').textContent = '10';
    await tick();
    assert.equal(hints[0].dataset.amount, '5411.1');
    assert.equal(dom.window.document.querySelectorAll('tempo-price-hint').length, 2);
    change({ enabled: { newValue: false } }, 'local');
    assert.ok(hints.every(hint => hint.hidden));
  } finally { dom.window.close(); }
});
