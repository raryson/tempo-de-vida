const salary = document.getElementById('salary');
const weekly = document.getElementById('weekly');
const enabled = document.getElementById('enabled');
const status = document.getElementById('status');
chrome.storage.local.get({ salary: '', weekly: '40', enabled: true }).then(data => {
  salary.value = data.salary; weekly.value = data.weekly; enabled.checked = data.enabled;
});
function decimal(value) {
  const s = value.trim();
  if (!/^\d+(?:[.,]\d+)*$/.test(s)) return NaN;
  return Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, '') : s);
}
document.getElementById('settings').addEventListener('submit', async e => {
  e.preventDefault();
  const s = decimal(salary.value), h = Number(weekly.value.trim().replace(',', '.'));
  if (!(s > 0 && h > 0 && h <= 168)) { status.textContent = 'Informe salário e jornada válidos, usando vírgula para decimais.'; return; }
  await chrome.storage.local.set({ salary: salary.value, weekly: weekly.value, enabled: enabled.checked });
  status.textContent = 'Configurações salvas.';
});
