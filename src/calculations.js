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
