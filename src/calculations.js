export function parsePrice(s) {
  let v = s.trim().replace(/[^\d.,]/g, '');
  if (!v || s.includes('-')) return NaN;
  if (v.includes(',')) v = v.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(v)) v = v.replace(/\./g, '');
  return Number(v);
}
export function extractPrice(text) {
  const matches = [...text.matchAll(/\b\d{1,3}(?:\.\d{3})*,\d{2}\b|\b\d+[.,]\d{2}\b/g)];
  return matches.length ? matches[0][0].replace(/\.(\d{2})$/, ',$1') : null;
}
export function duration(hours) {
  const mins = Math.round(hours * 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60), m = mins % 60;
  return `${h} h${m ? ` ${m} min` : ''}`;
}
export function workdayDuration(hours, dailyHours) {
  if (!(Number.isFinite(hours) && hours >= 0 && Number.isFinite(dailyHours) && dailyHours > 0 && dailyHours <= 24)) return '—';
  const minutes = Math.round(hours * 60);
  const dayMinutes = Math.round(dailyHours * 60);
  if (!dayMinutes) return '—';
  const days = Math.floor(minutes / dayMinutes);
  if (!days) return duration(hours);
  const rest = minutes % dayMinutes;
  return (days === 1 ? '1 dia' : days + ' dias') + (rest ? ' e ' + duration(rest / 60) : '');
}
export function compoundProjection(principal, annualRate, years) {
  if (![principal, annualRate, years].every(Number.isFinite) ||
      principal < 0 || annualRate < -100 || annualRate > 100 ||
      !Number.isInteger(years) || years < 1 || years > 100) return null;
  const future = principal * Math.pow(1 + annualRate / 100, years);
  if (!Number.isFinite(future)) return null;
  return { future, gain: future - principal };
}
