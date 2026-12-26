(() => {
  const hostname = location.hostname;
  let settings = { salary: '', weekly: '40', daily: '8', enabled: true, disabledSites: [], customSites: [] };
  const seen = new WeakSet();
  const priceElements = new WeakMap();
  const selector = 'tempo-price-hint';
  const priceSelector = '.andes-money-amount, .poly-price__current, .price-tag';
  const excluded = 'script,style,noscript,textarea,input,select,option,code,pre,[contenteditable],tempo-price-hint';
  const pattern = /R\$[\s\u00a0]*(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{2})?/g;
  const decimal = value => {
    const s = String(value).trim();
    return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
  };
  function hourlyRate() {
    const salary = decimal(settings.salary);
    const weekly = Number(String(settings.weekly).replace(',', '.'));
    return salary > 0 && weekly > 0 && weekly <= 168 ? salary / (weekly * 52 / 12) : 0;
  }
  function timeText(amount, rate) {
    const mins = Math.round(amount / rate * 60);
    const daily = Number(String(settings.daily).replace(',', '.'));
    const dayMinutes = Math.round(daily * 60);
    if (daily > 0 && daily <= 24 && dayMinutes > 0 && mins >= dayMinutes) {
      const days = Math.floor(mins / dayMinutes), rest = mins % dayMinutes;
      return (days === 1 ? '1 dia' : days + ' dias') + (rest ? ' e ' + hoursText(rest) : '');
    }
    return hoursText(mins);
  }
  function hoursText(mins) {
    const hours = Math.floor(mins / 60), remainder = mins % 60;
    return hours ? hours + ' h' + (remainder ? ' ' + remainder + ' min' : '') : mins + ' min';
  }
  function siteEnabled() {
    const matches = domain => hostname === domain || hostname.endsWith('.' + domain);
    const allowed = [...(globalThis.TEMPO_SITES || []).map(([, domain]) => domain), ...(settings.customSites || [])];
    return allowed.some(matches) && !(settings.disabledSites || []).some(matches);
  }
  function updateHint(hint) {
    const rate = hourlyRate();
    hint.hidden = !settings.enabled || !siteEnabled();
    if (hint.hidden) return;
    const text = rate ? timeText(Number(hint.dataset.amount), rate) : '';
    const tip = rate ? 'Tempo de trabalho: ' + text + ' · jornada de ' + settings.daily + ' h/dia' : 'Clique no ícone da extensão e salve seu salário e jornada.';
    hint.setAttribute('aria-label', tip);
    hint.shadowRoot.querySelector('.label').textContent = text || 'Configurar';
    hint.shadowRoot.querySelector('.tip').textContent = tip;
  }
  function makeHint(amount) {
    const hint = document.createElement(selector);
    hint.dataset.amount = amount;
    hint.tabIndex = 0;
    hint.setAttribute('role', 'button');
    const root = hint.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      :host{display:inline-block;position:relative;vertical-align:baseline;margin:0 3px;z-index:1;font:600 13px/1 system-ui,sans-serif;color:#204d39}
      :host([hidden]){display:none}
      .badge{display:inline-flex;align-items:center;gap:4px;padding:3px 6px;border-radius:12px;background:#e0efc8;border:1px solid #87a96d;color:#204d39;cursor:help;box-sizing:border-box;white-space:nowrap}
      .tip{display:none;position:absolute;bottom:calc(100% + 7px);left:50%;transform:translateX(-50%);white-space:nowrap;padding:8px 10px;border-radius:8px;background:#153e35;color:white;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 3px 10px #0003;pointer-events:none}
      :host(:hover),:host(:focus),:host(.open){z-index:2147483646}
      :host(:hover) .tip,:host(:focus) .tip,:host(.open) .tip{display:block}
      svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.8}
    </style><span class="badge" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linecap="round"/></svg><span class="label"></span></span><span class="tip" role="tooltip"></span>`;
    hint.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); hint.classList.toggle('open'); });
    hint.addEventListener('blur', () => hint.classList.remove('open'));
    hint.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hint.classList.toggle('open'); } if (e.key === 'Escape') { hint.classList.remove('open'); hint.blur(); } });
    updateHint(hint);
    return hint;
  }
  // Some shops render the currency, integer and cents in separate elements.
  function processPriceElement(el) {
    if (!el.matches(priceSelector) || el.closest(excluded)) return;
    if (el.querySelector('.andes-money-amount')) return;
    const fraction = el.querySelector('.andes-money-amount__fraction, .poly-price__fraction, .price-tag-fraction');
    if (!fraction) return;
    const symbol = el.querySelector('.andes-money-amount__currency-symbol, .poly-price__currency, .price-tag-symbol');
    if (!el.textContent.includes('R$') && symbol?.textContent.trim() !== 'R$') return;
    const whole = fraction.textContent.trim().replace(/\D/g, '');
    const centsEl = el.querySelector('.andes-money-amount__cents, .poly-price__cents, .price-tag-cents');
    const cents = centsEl?.textContent.trim().replace(/\D/g, '') || '00';
    if (!whole || cents.length > 2) return;
    const amount = Number(whole) + Number(cents.padEnd(2, '0')) / 100;
    if (!Number.isFinite(amount)) return;
    let hint = priceElements.get(el);
    if (!hint || !hint.isConnected) {
      hint = makeHint(amount);
      el.after(hint);
      priceElements.set(el, hint);
    } else if (Number(hint.dataset.amount) !== amount) {
      hint.dataset.amount = amount;
      updateHint(hint);
    }
  }
  function processText(node) {
    if (seen.has(node) || !node.parentElement || node.parentElement.closest(excluded)) return;
    const priceParent = node.parentElement.closest(priceSelector);
    if (priceParent && priceElements.has(priceParent)) return;
    seen.add(node);
    const text = node.nodeValue;
    if (!text || !text.includes('R$')) return;
    const matches = [...text.matchAll(pattern)];
    if (!matches.length) return;
    const fragment = document.createDocumentFragment();
    let end = 0;
    function appendText(s) { if (s) { const n = document.createTextNode(s); seen.add(n); fragment.append(n); } }
    for (const match of matches) {
      appendText(text.slice(end, match.index + match[0].length));
      const amount = decimal(match[0].replace('R$', '').trim());
      if (Number.isFinite(amount)) fragment.append(makeHint(amount));
      end = match.index + match[0].length;
    }
    appendText(text.slice(end));
    node.replaceWith(fragment);
  }
  function scan(node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const parent = node.parentElement?.closest(priceSelector);
      if (parent) processPriceElement(parent);
      processText(node); return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(excluded)) return;
    const parent = node.parentElement?.closest(priceSelector);
    if (parent) processPriceElement(parent);
    if (node.matches(priceSelector)) processPriceElement(node);
    node.querySelectorAll(priceSelector).forEach(processPriceElement);
    const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement?.closest(excluded) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(processText);
  }
  let observer;
  function refresh() {
    document.querySelectorAll(selector).forEach(updateHint);
    if (settings.enabled && siteEnabled() && document.body) scan(document.body);
  }
  chrome.storage.local.get(settings).then(data => {
    settings = data;
    refresh();
    let queue = new Set(), scheduled = false;
    observer = new MutationObserver(records => {
      if (!settings.enabled || !siteEnabled()) return;
      for (const record of records) {
        if (record.type === 'characterData') { seen.delete(record.target); queue.add(record.target); }
        else record.addedNodes.forEach(n => { if (!(n.nodeType === 1 && n.matches(selector))) queue.add(n); });
      }
      if (!scheduled && queue.size) {
        scheduled = true;
        requestAnimationFrame(() => { const batch = queue; queue = new Set(); scheduled = false; batch.forEach(n => { if (n.isConnected) scan(n); }); });
      }
    });
    if (document.body) observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const key of ['salary', 'weekly', 'daily', 'enabled', 'disabledSites', 'customSites']) if (changes[key]) settings[key] = changes[key].newValue;
    refresh();
  });
})();
