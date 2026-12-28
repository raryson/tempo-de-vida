(() => {
  const hostname = location.hostname;
  let settings = { salary: '', weekly: '40', daily: '8', annualRate: '8', funEnabled: true, showCountries: true, years: '10', enabled: true, disabledSites: [], customSites: [] };
  const seen = new WeakSet();
  const priceElements = new WeakMap();
  let activeTip = null;
  let hideTimer = null;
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
  const currency = value => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  function projectionSettings() {
    const rate = Number(String(settings.annualRate).replace(',', '.'));
    const years = Number(settings.years);
    return {
      rate: String(settings.annualRate).trim() && Number.isFinite(rate) && rate >= -100 && rate <= 100 ? rate : 8,
      years: Number.isInteger(years) && years >= 1 && years <= 100 ? years : 10
    };
  }
  function positionTip(hint) {
    const tip = hint.shadowRoot.querySelector('.tip');
    const rect = hint.getBoundingClientRect();
    if (hint.classList.contains('top-layer')) {
      if (!tip.matches(':popover-open')) tip.showPopover();
      const box = tip.getBoundingClientRect();
      const left = Math.max(8, Math.min(window.innerWidth - box.width - 8, rect.left + rect.width / 2 - box.width / 2));
      const top = rect.top >= box.height + 12 ? rect.top - box.height - 7 : Math.min(window.innerHeight - box.height - 8, rect.bottom + 7);
      tip.style.left = left + 'px'; tip.style.top = Math.max(8, top) + 'px';
      return;
    }
    const width = Math.min(270, window.innerWidth - 20);
    const center = Math.max(width / 2 + 8, Math.min(window.innerWidth - width / 2 - 8, rect.left + rect.width / 2));
    tip.style.left = (center - rect.left) + 'px';
    tip.classList.toggle('below', rect.top < tip.offsetHeight + 12);
  }
  function hideTip(hint) {
    const tip = hint.shadowRoot.querySelector('.tip');
    if (hint.classList.contains('top-layer') && tip.matches(':popover-open')) tip.hidePopover();
    if (activeTip === hint) activeTip = null;
  }
  function showTip(hint) {
    clearTimeout(hideTimer);
    if (activeTip && activeTip !== hint) hideTip(activeTip);
    activeTip = hint; positionTip(hint);
  }
  function scheduleHide(hint) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      if (!hint.classList.contains('open') && document.activeElement !== hint) hideTip(hint);
    }, 200);
  }
  window.addEventListener('scroll', () => { if (activeTip?.isConnected) positionTip(activeTip); }, true);
  window.addEventListener('resize', () => { if (activeTip?.isConnected) positionTip(activeTip); });
  function updateHint(hint) {
    const rate = hourlyRate();
    hint.hidden = !settings.enabled || !siteEnabled();
    if (hint.hidden) { hideTip(hint); return; }
    const amount = Number(hint.dataset.amount);
    const text = rate ? timeText(amount, rate) : '';
    const { rate: annual, years } = projectionSettings();
    const horizons = [...new Set([20, 30, years])];
    const tip = hint.shadowRoot.querySelector('.tip');
    tip.querySelector('.tip-time').textContent = rate ? 'Tempo de trabalho: ' + text + ' · ' + settings.daily + ' h/dia' : 'Configure salário e jornada no ícone da extensão.';
    tip.querySelector('.tip-base').textContent = 'Valor da compra ' + currency(amount);
    tip.querySelector('.tip-rate').textContent = 'Se investido a ' + annual.toLocaleString('pt-BR') + '% ao ano';
    const rows = tip.querySelector('.tip-rows');
    rows.replaceChildren();
    const descriptions = [];
    for (const year of horizons) {
      const future = amount * Math.pow(1 + annual / 100, year);
      if (!Number.isFinite(future)) continue;
      const gain = future - amount;
      const row = document.createElement('div'); row.className = 'tip-row';
      const label = document.createElement('span'); label.textContent = year + ' anos';
      const value = document.createElement('strong'); value.textContent = currency(future);
      const detail = document.createElement('small'); detail.textContent = 'Variação ' + (gain >= 0 ? '+' : '') + currency(gain);
      row.append(label, value, detail); rows.append(row);
      descriptions.push(year + ' anos: ' + currency(future));
    }
    const fun = tip.querySelector('.tip-fun');
    const daily = Number(String(settings.daily).replace(',', '.'));
    fun.textContent = settings.funEnabled && rate ? TempoComparison.playfulMessage(amount / rate, daily) : '';
    fun.hidden = !fun.textContent;
    const countries = tip.querySelector('.tip-countries');
    countries.replaceChildren(); countries.hidden = !settings.showCountries || !rate;
    if (!countries.hidden) {
      const rows = TempoComparison.compare({ price: amount, salary: decimal(settings.salary), weekly: Number(String(settings.weekly).replace(',', '.')) });
      const heading = document.createElement('strong'); heading.textContent = 'Comparação internacional'; countries.append(heading);
      for (const row of rows.filter(r => r.id !== 'BR')) {
        const line = document.createElement('div'); line.className = 'tip-row';
        const name = document.createElement('span'); name.textContent = row.name;
        const time = document.createElement('strong'); time.textContent = workHoursText(row.hours, daily);
        const detail = document.createElement('small');
        const fmt = n => n.toLocaleString('pt-BR', { style: 'currency', currency: row.currency });
        detail.textContent = 'Preço ' + fmt(row.localPrice) + ' · salário/mês ' + fmt(row.monthlySalary);
        line.append(name, time, detail); countries.append(line);
        descriptions.push(row.name + ': ' + time.textContent);
      }
      const note = document.createElement('small');
      note.textContent = 'Mesmo múltiplo do mínimo brasileiro. Pisos de 2026; câmbio ' + TempoComparison.snapshotDate.split('-').reverse().join('/') + '. ExchangeRate-API.';
      countries.append(note);
    }
    hint.setAttribute('aria-label', (rate ? 'Tempo de trabalho: ' + text : 'Configure salário e jornada') + '. Compra ' + currency(amount) + '. Projeção a ' + annual + '% ao ano. ' + descriptions.join('. '));
    hint.shadowRoot.querySelector('.label').textContent = text || 'Configurar';
  }
  function workHoursText(hours, daily) {
    const minutes = Math.round(hours * 60), dayMinutes = Math.round(daily * 60);
    if (dayMinutes > 0 && daily <= 24 && minutes >= dayMinutes) {
      const days = Math.floor(minutes / dayMinutes), rest = minutes % dayMinutes;
      return (days === 1 ? '1 dia' : days + ' dias') + (rest ? ' e ' + hoursText(rest) : '');
    }
    return hoursText(minutes);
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
      .tip{display:none;position:absolute;bottom:calc(100% + 7px);left:50%;transform:translateX(-50%);width:min(290px,calc(100vw - 20px));max-height:min(560px,calc(100vh - 16px));overflow:auto;overscroll-behavior:contain;white-space:normal;padding:12px;border-radius:12px;background:#153e35;color:white;font:500 12px/1.4 system-ui,sans-serif;box-shadow:0 4px 16px #0004;text-align:left;box-sizing:border-box}
      .tip.below{bottom:auto;top:calc(100% + 7px)}
      :host(.top-layer) .tip{display:none;position:fixed;inset:auto;transform:none;margin:0}
      :host(.top-layer) .tip:popover-open{display:block}
      .tip-time,.tip-rate{display:block;font-weight:700}.tip-base,.tip-note{display:block;color:#cbdcc8;font-size:11px}.tip-rows{display:block}
      .tip-rate{margin:8px 0 4px;color:#d3f291}.tip-row{display:flex;justify-content:space-between;gap:4px;flex-wrap:wrap;padding:4px 0;border-top:1px solid #ffffff25}
      .tip-row small{width:100%;color:#cbdcc8;font-size:10px}.tip-note{margin-top:5px}
      .tip-fun{display:block;color:#d3f291;margin-top:5px;font-weight:700}.tip-fun[hidden],.tip-countries[hidden]{display:none}
      .tip-countries{display:block;margin-top:9px}.tip-countries>strong,.tip-countries>small{display:block}.tip-countries>small{color:#cbdcc8;font-size:10px}
      :host(:hover),:host(:focus),:host(.open){z-index:2147483646}
      :host(:not(.top-layer):hover) .tip,:host(:not(.top-layer):focus) .tip,:host(.open:not(.top-layer)) .tip{display:block}
      svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.8}
    </style><span class="badge" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linecap="round"/></svg><span class="label"></span></span><span class="tip" role="tooltip"><span class="tip-time"></span><span class="tip-fun" hidden></span><span class="tip-base"></span><span class="tip-rate"></span><span class="tip-rows"></span><span class="tip-note">Simulação com aporte único e juros compostos anuais. Sem inflação, impostos ou taxas.</span><span class="tip-countries" hidden></span></span>`;
    const tip = root.querySelector('.tip');
    if (typeof tip.showPopover === 'function') { tip.setAttribute('popover', 'manual'); hint.classList.add('top-layer'); }
    function toggleTip() {
      hint.classList.toggle('open');
      if (hint.classList.contains('open')) showTip(hint); else hideTip(hint);
    }
    hint.addEventListener('mouseenter', () => showTip(hint));
    hint.addEventListener('mouseleave', () => scheduleHide(hint));
    tip.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    tip.addEventListener('mouseleave', () => scheduleHide(hint));
    hint.addEventListener('focus', () => showTip(hint));
    hint.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleTip(); });
    hint.addEventListener('blur', () => { hint.classList.remove('open'); hideTip(hint); });
    hint.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleTip(); } if (e.key === 'Escape') { hint.classList.remove('open'); hideTip(hint); hint.blur(); } });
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
    for (const key of ['salary', 'weekly', 'daily', 'annualRate', 'years', 'funEnabled', 'showCountries', 'enabled', 'disabledSites', 'customSites']) if (changes[key]) settings[key] = changes[key].newValue;
    refresh();
  });
})();
