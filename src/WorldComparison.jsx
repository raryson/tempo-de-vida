import React, { useState } from 'react';
import '../extension/comparison.js';
import { duration, parsePrice, workdayDuration } from './calculations.js';

const { references, fxSnapshot, snapshotDate, fxSource, compare } = globalThis.TempoComparison;
const currency = (n, code) => n.toLocaleString('pt-BR', { style: 'currency', currency: code });
function readPreferences() {
  try { return JSON.parse(localStorage.getItem('tempo-world') || '{}'); } catch { return {}; }
}
export default function WorldComparison({ price, salary, weekly, daily }) {
  const [initial] = useState(readPreferences);
  const [gross, setGross] = useState(initial.gross ?? '');
  const [minimums, setMinimums] = useState(initial.minimums ?? {});
  const [fx, setFx] = useState(initial.fx ?? { rates: fxSnapshot, date: snapshotDate });
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  React.useEffect(() => {
    try { localStorage.setItem('tempo-world', JSON.stringify({ gross, minimums, fx })); } catch {}
  }, [gross, minimums, fx]);
  const parsed = Object.fromEntries(Object.entries(minimums).map(([id, value]) => [id, parsePrice(value)]));
  const grossSalary = gross.trim() ? parsePrice(gross) : salary;
  const validMinimums = Object.values(parsed).every(n => Number.isFinite(n) && n > 0);
  const rows = validMinimums && Number.isFinite(daily) && daily > 0 && daily <= 24 ? compare({ price, salary: grossSalary, weekly, rates: fx.rates, minimums: parsed }) : [];
  async function refreshFx() {
    setLoading(true); setMessage('');
    try {
      const response = await fetch('https://open.er-api.com/v6/latest/BRL');
      if (!response.ok) throw new Error();
      const data = await response.json();
      const rates = Object.fromEntries(['BRL', 'USD', 'CNY', 'PYG'].map(code => [code, data.rates?.[code]]));
      if (data.result !== 'success' || !Object.values(rates).every(n => Number.isFinite(n) && n > 0) || !Number.isFinite(data.time_last_update_unix)) throw new Error();
      setFx({ rates, date: new Date(data.time_last_update_unix * 1000).toISOString().slice(0, 10) });
      setMessage('Câmbio atualizado.');
    } catch { setMessage('Não foi possível atualizar. A cotação salva continua em uso.'); }
    finally { setLoading(false); }
  }
  return <section className="opportunity world" aria-labelledby="world-title">
    <div className="opportunity-head"><div className="kicker">COMPARAÇÃO INTERNACIONAL</div>
      <h2 id="world-title">Quanto custaria em outros países?</h2>
      <p>Simulação com a mesma proporção do salário mínimo brasileiro e a mesma jornada semanal.</p>
    </div>
    <div className="world-grid">
      {rows.map(row => <article className="projection-card world-card" key={row.id}>
        <div className="projection-year">{row.region}</div><h3>{row.name}</h3>
        <strong className="projection-value">{workdayDuration(row.hours, daily)}</strong>
        <small>{duration(row.hours)} de trabalho</small>
        <dl><div><dt>Salário mensal estimado</dt><dd>{currency(row.monthlySalary, row.currency)}</dd></div>
          <div><dt>Preço convertido</dt><dd>{currency(row.localPrice, row.currency)}</dd></div>
          <div><dt>Piso de referência</dt><dd>{currency(row.minimum, row.currency)} / {row.unit === 'hour' ? 'h' : 'mês'}</dd></div></dl>
        <a href={row.source} target="_blank" rel="noreferrer">Fonte do piso</a>
      </article>)}
    </div>
    {!rows.length && <p className="error">Informe salário, preço, jornada e pisos válidos para comparar.</p>}
    <div className="world-meta"><span>Câmbio de {fx.date.split('-').reverse().join('/')} · <a href={fxSource} target="_blank" rel="noreferrer">ExchangeRate-API</a></span>
      <button className="secondary" onClick={refreshFx} disabled={loading}>{loading ? 'Atualizando…' : 'Atualizar câmbio'}</button></div>
    {message && <p className="status" role="status">{message}</p>}
    <details className="world-settings"><summary>Ajustar referências e entender o cálculo</summary>
      <p>Os pisos iniciais são referências de 2026. O salário brasileiro é tratado como bruto nesta simulação. A proporção salário ÷ piso brasileiro é aplicada ao piso local. Nos EUA, o piso horário federal é convertido usando a jornada semanal informada. O preço brasileiro é convertido pelo câmbio, sem pesquisar preços locais. Pisos e regras variam por região e categoria.</p>
      <label htmlFor="gross-reference">Salário bruto no Brasil (opcional)</label>
      <div className="field"><span>R$</span><input id="gross-reference" inputMode="decimal" value={gross} onChange={e=>setGross(e.target.value)} placeholder="Usar salário informado"/></div>
      <div className="reference-inputs">{references.map(ref => <div key={ref.id}>
        <label htmlFor={'min-' + ref.id}>{ref.name} · {ref.currency}/{ref.unit === 'hour' ? 'h' : 'mês'}</label>
        <div className="field"><input id={'min-' + ref.id} inputMode="decimal" value={minimums[ref.id] ?? String(ref.minimum).replace('.', ',')} onChange={e=>setMinimums({ ...minimums, [ref.id]: e.target.value })}/></div>
      </div>)}</div>
      <button className="secondary" onClick={()=>setMinimums({})}>Restaurar pisos de referência</button>
    </details>
  </section>;
}
