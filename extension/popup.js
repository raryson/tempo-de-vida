const byId = id => document.getElementById(id);
const salary = byId('salary'), weekly = byId('weekly'), daily = byId('daily'), enabled = byId('enabled');
const annualRate = byId('annual-rate'), years = byId('years');
const funEnabled = byId('fun-enabled'), showCountries = byId('show-countries');
const status = byId('status'), siteStatus = byId('site-status');
let customSites = [], disabledSites = [];
const scriptId = domain => 'tempo-custom-' + Array.from(domain, c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
function decimal(value) {
  const s = value.trim();
  if (!/^\d+(?:[.,]\d+)*$/.test(s)) return NaN;
  return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
}
function hours(value) { return Number(value.trim().replace(',', '.')); }
function showSites() {
  const list = byId('sites');
  list.replaceChildren();
  const sites = [...globalThis.TEMPO_SITES, ...customSites.map(d => [d, d])];
  for (const [name, domain] of sites) {
    const row = document.createElement('div'); row.className = 'site-row';
    const label = document.createElement('label'), checkbox = document.createElement('input');
    checkbox.type = 'checkbox'; checkbox.checked = !disabledSites.includes(domain);
    checkbox.addEventListener('change', async () => {
      disabledSites = checkbox.checked ? disabledSites.filter(d => d !== domain) : [...new Set([...disabledSites, domain])];
      await chrome.storage.local.set({ disabledSites });
    });
    label.append(checkbox, ' ' + name); label.title = domain; row.append(label);
    if (customSites.includes(domain)) {
      const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Remover';
      remove.addEventListener('click', async () => {
        try {
          await chrome.scripting.unregisterContentScripts({ ids: [scriptId(domain)] });
          await chrome.permissions.remove({ origins: ['*://*.' + domain + '/*'] });
          customSites = customSites.filter(d => d !== domain);
          disabledSites = disabledSites.filter(d => d !== domain);
          await chrome.storage.local.set({ customSites, disabledSites });
          siteStatus.textContent = 'Site removido.'; showSites();
        } catch { siteStatus.textContent = 'Não foi possível remover o site.'; }
      });
      row.append(remove);
    }
    list.append(row);
  }
}
chrome.storage.local.get({ salary: '', weekly: '40', daily: '8', annualRate: '8', years: '10', enabled: true, funEnabled: true, showCountries: true, customSites: [], disabledSites: [] }).then(data => {
  salary.value = data.salary; weekly.value = data.weekly; daily.value = data.daily; enabled.checked = data.enabled;
  annualRate.value = data.annualRate; years.value = data.years;
  funEnabled.checked = data.funEnabled; showCountries.checked = data.showCountries;
  customSites = data.customSites; disabledSites = data.disabledSites; showSites();
});
byId('settings').addEventListener('submit', async e => {
  e.preventDefault();
  const s = decimal(salary.value), w = hours(weekly.value), d = hours(daily.value);
  if (!(s > 0 && Number.isFinite(s) && w > 0 && w <= 168 && d > 0 && d <= 24)) {
    status.textContent = 'Informe salário e jornadas válidos.'; return;
  }
  const rate = annualRate.value.trim() ? hours(annualRate.value) : NaN, horizon = Number(years.value);
  if (!(Number.isFinite(rate) && rate >= -100 && rate <= 100 && Number.isInteger(horizon) && horizon >= 1 && horizon <= 100)) {
    byId('annual-rate').closest('details').open = true;
    status.textContent = 'Informe taxa entre −100% e 100% e prazo inteiro de 1 a 100 anos.'; return;
  }
  await chrome.storage.local.set({ salary: salary.value, weekly: weekly.value, daily: daily.value, annualRate: annualRate.value, years: years.value, enabled: enabled.checked, funEnabled: funEnabled.checked, showCountries: showCountries.checked });
  status.textContent = 'Configurações salvas.';
});
byId('add-site').addEventListener('submit', async e => {
  e.preventDefault();
  let domain;
  try {
    const raw = byId('domain').value.trim();
    const url = new URL(raw.includes('://') ? raw : 'https://' + raw);
    domain = url.hostname.toLowerCase().replace(/^www\./, '');
    if (!['http:', 'https:'].includes(url.protocol) || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(domain)) throw new Error();
  } catch { siteStatus.textContent = 'Informe um domínio válido, como loja.com.br.'; return; }
  const existing = [...globalThis.TEMPO_SITES.map(([, d]) => d), ...customSites];
  if (existing.some(d => domain === d || domain.endsWith('.' + d) || d.endsWith('.' + domain))) {
    siteStatus.textContent = 'Esse domínio já está coberto pela lista.'; return;
  }
  try {
    const origin = '*://*.' + domain + '/*';
    const granted = await chrome.permissions.request({ origins: [origin] });
    if (!granted) { siteStatus.textContent = 'A permissão para o site não foi concedida.'; return; }
    await chrome.scripting.registerContentScripts([{ id: scriptId(domain), matches: [origin], js: ['sites.js', 'comparison.js', 'content.js'], persistAcrossSessions: true, runAt: 'document_idle' }]);
    customSites = [...customSites, domain];
    await chrome.storage.local.set({ customSites });
    byId('domain').value = '';
    siteStatus.textContent = 'Site adicionado. Recarregue a página da loja.'; showSites();
  } catch { siteStatus.textContent = 'Não foi possível adicionar o site. Tente novamente.'; }
});
