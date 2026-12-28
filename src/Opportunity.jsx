import React, { useEffect, useState } from 'react';
import { compoundProjection } from './calculations.js';

const currency = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
function readSettings() {
  try { return JSON.parse(localStorage.getItem('tempo-projection')) || {}; } catch { return {}; }
}
export default function Opportunity({ price }) {
  const [saved] = useState(readSettings);
  const [rate, setRate] = useState(saved.rate ?? '8');
  const [years, setYears] = useState(saved.years ?? '10');
  const annual = rate.trim() ? Number(rate.replace(',', '.')) : NaN;
  const custom = years.trim() ? Number(years) : NaN;
  const validRate = Number.isFinite(annual) && annual >= -100 && annual <= 100;
  const validYears = Number.isInteger(custom) && custom >= 1 && custom <= 100;
  const validPrice = Number.isFinite(price) && price >= 0;
  useEffect(() => {
    try { localStorage.setItem('tempo-projection', JSON.stringify({ rate, years })); } catch {}
  }, [rate, years]);
  const horizons = [20, 30, ...(validYears && custom !== 20 && custom !== 30 ? [custom] : [])];
  const projections = horizons.map(year => ({
    year, value: validRate && validPrice ? compoundProjection(price, annual, year) : null
  }));
  const scale = Math.max(1, validPrice ? price : 0, ...projections.map(p => p.value?.future ?? 0));
  return <section className="opportunity" aria-labelledby="opportunity-title">
    <div className="opportunity-head">
      <div className="kicker">SIMULAÇÃO</div>
      <h2 id="opportunity-title">E se esse valor fosse investido?</h2>
      <p>Compare o preço da compra com uma projeção de juros compostos.</p>
    </div>
    <div className="projection-inputs">
      <div><label htmlFor="annual-rate">Taxa anual hipotética</label>
        <div className="field"><input id="annual-rate" inputMode="decimal" value={rate} onChange={e => setRate(e.target.value)}/><span className="suffix">% ao ano</span></div>
      </div>
      <div><label htmlFor="custom-years">Prazo personalizado</label>
        <div className="field"><input id="custom-years" inputMode="numeric" value={years} onChange={e => setYears(e.target.value)}/><span className="suffix">anos</span></div>
      </div>
    </div>
    {!validRate && <p className="error" role="alert">Informe uma taxa entre −100% e 100% ao ano.</p>}
    {!validYears && <p className="error" role="alert">Informe um prazo inteiro entre 1 e 100 anos.</p>}
    {!validPrice && <p className="error" role="alert">Informe um preço válido para simular.</p>}
    <div className="projection-base">Valor inicial da compra <strong>{validPrice ? currency(price) : '—'}</strong></div>
    <div className="projection-grid">
      {projections.map(({ year, value }, index) => <article className="projection-card" key={year}>
        <div className="projection-year">{index === 2 ? 'Prazo personalizado' : 'Prazo de comparação'}</div>
        <h3>{year} {year === 1 ? 'ano' : 'anos'}</h3>
        <small>Valor futuro estimado</small>
        <strong className="projection-value">{value ? currency(value.future) : '—'}</strong>
        <div className="projection-bar" aria-hidden="true"><span style={{ width: (value ? value.future / scale * 100 : 0) + '%' }}/></div>
        <p>Variação {value ? (value.gain >= 0 ? '+' : '') + currency(value.gain) : '—'}</p>
      </article>)}
    </div>
    <p className="projection-note">Simulação com aporte único e capitalização anual. Não considera novos aportes, inflação, impostos ou taxas. A rentabilidade é hipotética e pode variar.</p>
  </section>;
}
