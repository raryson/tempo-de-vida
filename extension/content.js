(() => {
  let settings = { salary: '', weekly: '40', enabled: true };
  const seen = new WeakSet();
  const selector = 'tempo-price-hint';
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
    const hours = Math.floor(mins / 60), remainder = mins % 60;
    return hours ? hours + ' h' + (remainder ? ' ' + remainder + ' min' : '') : mins + ' min';
  }
  function updateHint(hint) {
    const rate = hourlyRate();
    hint.hidden = !settings.enabled || !rate;
    if (hint.hidden) return;
    const text = timeText(Number(hint.dataset.amount), rate);
    hint.setAttribute('aria-label', 'Tempo de trabalho: ' + text);
    hint.shadowRoot.querySelector('.tip').textContent = 'Tempo de trabalho: ' + text;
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
      .badge{display:inline-grid;place-items:center;width:19px;height:19px;border-radius:50%;background:#e0efc8;border:1px solid #87a96d;color:#204d39;cursor:help;box-sizing:border-box}
      .tip{display:none;position:absolute;bottom:calc(100% + 7px);left:50%;transform:translateX(-50%);white-space:nowrap;padding:8px 10px;border-radius:8px;background:#153e35;color:white;font:600 13px/1.3 system-ui,sans-serif;box-shadow:0 3px 10px #0003;pointer-events:none}
      :host(:hover),:host(:focus),:host(.open){z-index:2147483646}
      :host(:hover) .tip,:host(:focus) .tip,:host(.open) .tip{display:block}
      svg{width:13px;height:13px;stroke:currentColor;fill:none;stroke-width:1.8}
    </style><span class="badge" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2" stroke-linecap="round"/></svg></span><span class="tip" role="tooltip"></span>`;
    hint.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); hint.classList.toggle('open'); });
    hint.addEventListener('blur', () => hint.classList.remove('open'));
    hint.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hint.classList.toggle('open'); } if (e.key === 'Escape') { hint.classList.remove('open'); hint.blur(); } });
    updateHint(hint);
    return hint;
  }
  function processText(node) {
    if (seen.has(node) || !node.parentElement || node.parentElement.closest(excluded)) return;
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
    if (node.nodeType === Node.TEXT_NODE) { processText(node); return; }
    if (node.nodeType !== Node.ELEMENT_NODE || node.matches(excluded)) return;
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
    if (settings.enabled && hourlyRate() && document.body) scan(document.body);
  }
  chrome.storage.local.get(settings).then(data => {
    settings = data;
    refresh();
    let queue = new Set(), scheduled = false;
    observer = new MutationObserver(records => {
      if (!settings.enabled || !hourlyRate()) return;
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
    for (const key of ['salary', 'weekly', 'enabled']) if (changes[key]) settings[key] = changes[key].newValue;
    refresh();
  });
})();
