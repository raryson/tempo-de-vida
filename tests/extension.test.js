import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const content = readFileSync('extension/content.js', 'utf8');
const sites = readFileSync('extension/sites.js', 'utf8');
const comparison = readFileSync('extension/comparison.js', 'utf8');
const tick = () => new Promise(resolve => setTimeout(resolve, 35));

test('mostra configuração e calcula preço com centavos separados', async () => {
  const dom = new JSDOM(`<div class="poly-price__current"><span class="andes-money-amount">
    <span class="andes-money-amount__currency-symbol">R$</span>
    <span class="andes-money-amount__fraction">5.411</span><span class="andes-money-amount__cents">58</span>
  </span></div><p>Outro preço R$ 29,90</p>`, { url: 'https://www.mercadolivre.com.br/', runScripts: 'outside-only', pretendToBeVisual: true });
  let change;
  dom.window.chrome = { storage: {
    local: { get: async defaults => defaults },
    onChanged: { addListener: fn => { change = fn; } }
  } };
  try {
    dom.window.eval(sites); dom.window.eval(comparison); dom.window.eval(content);
    await tick();
    let hints = [...dom.window.document.querySelectorAll('tempo-price-hint')];
    assert.equal(hints.length, 2);
    assert.equal(hints[0].dataset.amount, '5411.58');
    assert.equal(hints[0].shadowRoot.querySelector('.label').textContent, 'Configurar');
    change({ salary: { newValue: '3500' }, weekly: { newValue: '40' } }, 'local');
    assert.equal(hints[0].shadowRoot.querySelector('.label').textContent, '33 dias e 4 h');
    dom.window.document.querySelector('.andes-money-amount__cents').textContent = '10';
    await tick();
    assert.equal(hints[0].dataset.amount, '5411.1');
    assert.equal(dom.window.document.querySelectorAll('tempo-price-hint').length, 2);
    change({ enabled: { newValue: false } }, 'local');
    assert.ok(hints.every(hint => hint.hidden));
  } finally { dom.window.close(); }
});
test('não mostra valores em sites fora da lista e respeita lojas desativadas', async () => {
  for (const url of ['https://auvp.com.br/', 'https://notmercadolivre.com.br/']) {
    const dom = new JSDOM('<p>R$ 100,00</p>', { url, runScripts: 'outside-only' });
    dom.window.chrome = { storage: {
      local: { get: async defaults => ({ ...defaults, salary: '3000' }) },
      onChanged: { addListener() {} }
    } };
    try {
      dom.window.eval(sites); dom.window.eval(comparison); dom.window.eval(content); await tick();
      assert.equal(dom.window.document.querySelectorAll('tempo-price-hint').length, 0);
    } finally { dom.window.close(); }
  }
  const dom = new JSDOM('<p>R$ 100,00</p>', { url: 'https://www.amazon.com.br/', runScripts: 'outside-only' });
  dom.window.chrome = { storage: {
    local: { get: async defaults => ({ ...defaults, salary: '3000', disabledSites: ['amazon.com.br'] }) },
    onChanged: { addListener() {} }
  } };
  try {
    dom.window.eval(sites); dom.window.eval(comparison); dom.window.eval(content); await tick();
    assert.equal(dom.window.document.querySelectorAll('tempo-price-hint').length, 0);
  } finally { dom.window.close(); }
});
test('tooltip mostra projeções e atualiza taxa e prazo', async () => {
  const dom = new JSDOM('<p>R$ 300,00</p>', { url: 'https://www.amazon.com.br/', runScripts: 'outside-only' });
  let change;
  dom.window.chrome = { storage: {
    local: { get: async defaults => ({ ...defaults, salary: '3000' }) },
    onChanged: { addListener: fn => { change = fn; } }
  } };
  try {
    dom.window.eval(sites); dom.window.eval(comparison); dom.window.eval(content); await tick();
    const hint = dom.window.document.querySelector('tempo-price-hint');
    const rows = () => [...hint.shadowRoot.querySelectorAll('.tip-rows .tip-row')];
    assert.equal(rows().length, 3);
    assert.match(rows()[0].textContent, /20 anos.*1\.398,29/);
    assert.match(rows()[1].textContent, /30 anos.*3\.018,80/);
    change({ annualRate: { newValue: '0' }, years: { newValue: '5' } }, 'local');
    assert.match(rows()[2].textContent, /5 anos.*300,00/);
    assert.match(hint.shadowRoot.querySelector('.tip-rate').textContent, /0% ao ano/);
  } finally { dom.window.close(); }
});
