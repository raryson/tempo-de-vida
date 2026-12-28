import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createWorker, PSM } from 'tesseract.js';
import { parsePrice, extractPrice, duration, workdayDuration } from './calculations.js';
import Opportunity from './Opportunity.jsx';
import WorldComparison from './WorldComparison.jsx';
import './style.css';

const paths = {
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  wallet: <><path d="M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0-3 3v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3"/><path d="M3 7a3 3 0 0 0 3 3h15v5h-5a2.5 2.5 0 0 1 0-5"/><path d="M17 12.5h.01"/></>,
  camera: <><path d="M8 6l2-3h4l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/></>,
  scan: <><path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3M3 12h18"/></>,
  trend: <><path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/></>,
  check: <path d="M5 12l4 4L19 6"/>,
  upload: <><path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4h16v-4"/></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>
};
function Icon({ name, size = 20 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function Dial() {
  return <svg className="dial" viewBox="0 0 300 230" aria-hidden="true">
    <g transform="translate(150 115)">
      <circle r="101" fill="#214c40" stroke="#568168" strokeWidth="1"/>
      <circle r="86" fill="none" stroke="#8fb674" strokeWidth="1" strokeDasharray="2 5"/>
      {Array.from({length: 60}, (_,i) => <line key={i} x1="0" y1="-94" x2="0" y2={i%5===0 ? -81 : -89} transform={`rotate(${i*6})`} stroke={i%5===0 ? '#c9ef8a' : '#65906c'} strokeWidth={i%5===0 ? 2.5 : 1.5}/>)}
      <path d="M0 0 L-40 -39 M0 0 L48 -53" stroke="#d2f58e" strokeWidth="6" strokeLinecap="round"/>
      <circle r="7" fill="#d2f58e"/>
      <path d="M0 0l-9 55" stroke="#92bc75" strokeWidth="2" strokeLinecap="round"/>
    </g>
    <path d="M23 49h17m-8-8v16M258 168h16m-8-8v16" stroke="#98bf80" strokeWidth="1.5"/>
    <circle cx="252" cy="46" r="3" fill="#c9ef8a"/><circle cx="42" cy="177" r="2" fill="#c9ef8a"/>
  </svg>;
}
const money = n => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const number = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
function readSaved() {
  try { return JSON.parse(localStorage.getItem('tempo-inputs')) || {}; } catch { return {}; }
}
function InstallBanner() {
  const [prompt, setPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('tempo-install-dismissed') === 'yes');
  const [help, setHelp] = useState(false);
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
  useEffect(() => {
    const onPrompt = e => { e.preventDefault(); setPrompt(e); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  async function install() {
    if (!prompt) { setHelp(!help); return; }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setPrompt(null);
  }
  if (installed || dismissed) return null;
  return <aside className="install-banner">
    <span className="install-icon"><Icon name="upload" size={22}/></span>
    <div className="install-copy"><b>Leve o app no celular</b><p>Instale o Tempo de Compra na tela inicial e use também offline.</p>
      {help && <p className="install-help">No iPhone, abra no Safari, toque em Compartilhar e depois em “Adicionar à Tela de Início”. No Android, abra o menu do navegador e escolha “Instalar app” ou “Adicionar à tela inicial”.</p>}
    </div>
    <button className="install-button" onClick={install}>{prompt ? 'Instalar app' : help ? 'Ocultar ajuda' : 'Como instalar'}</button>
    <button className="dismiss" aria-label="Dispensar banner" onClick={() => { localStorage.setItem('tempo-install-dismissed','yes'); setDismissed(true); }}>×</button>
  </aside>;
}
function App() {
  const [saved] = useState(readSaved);
  const [salary, setSalary] = useState(saved.salary ?? '3500');
  const [weekly, setWeekly] = useState(saved.weekly ?? '40');
  const [daily, setDaily] = useState(saved.daily ?? '8');
  const [fun, setFun] = useState(saved.fun ?? true);
  const [price, setPrice] = useState(saved.price ?? '29,90');
  const [camera, setCamera] = useState(false);
  const [live, setLive] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const video = useRef(null), stream = useRef(null), worker = useRef(null), pending = useRef(null);
  const active = useRef(false), liveRef = useRef(false), running = useRef(false), file = useRef(null);
  const sal = parsePrice(salary), week = Number(weekly.replace(',', '.')), cost = parsePrice(price);
  const day = Number(daily.replace(',', '.'));
  const validDay = Number.isFinite(day) && day > 0 && day <= 24;
  const monthlyHours = week * 52 / 12;
  const valid = sal > 0 && week > 0 && week <= 168 && Number.isFinite(sal);
  const rate = valid ? sal / monthlyHours : 0;
  const result = valid && validDay && cost >= 0 && Number.isFinite(cost);
  useEffect(() => { try { localStorage.setItem('tempo-inputs', JSON.stringify({ salary, weekly, daily, price, fun })); } catch {} }, [salary, weekly, daily, price, fun]);
  function stopCamera() {
    active.current = false; liveRef.current = false; setLive(false);
    stream.current?.getTracks().forEach(t => t.stop()); stream.current = null;
    setCamera(false);
  }
  useEffect(() => () => { active.current = false; liveRef.current = false; stream.current?.getTracks().forEach(t => t.stop()); worker.current?.terminate(); }, []);
  useEffect(() => { if (camera && video.current && stream.current) video.current.srcObject = stream.current; }, [camera]);
  async function startCamera() {
    setError(''); setStatus('');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      stream.current = s; active.current = true; setCamera(true);
    } catch { setError('Não foi possível acessar a câmera. Verifique a permissão e use HTTPS ou localhost. Você também pode enviar uma foto.'); }
  }
  async function getWorker() {
    if (!pending.current) {
      const base = new URL('/ocr/', location.origin).href;
      pending.current = createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base + 'tesseract-core-lstm.wasm.js', langPath: base })
        .then(async w => {
          await w.setParameters({ tessedit_char_whitelist: '0123456789.,R$ ', tessedit_pageseg_mode: PSM.SPARSE_TEXT });
          worker.current = w; return w;
        }).catch(e => { pending.current = null; throw e; });
    }
    return pending.current;
  }
  async function recognize(source, quiet = false) {
    if (running.current) return;
    running.current = true; setBusy(true); setError('');
    if (!quiet) setStatus('Lendo o preço…');
    try {
      const w = await getWorker();
      const { data } = await w.recognize(source);
      const found = extractPrice(data.text);
      if (found) { setPrice(found); setStatus('Preço identificado. Confira o valor abaixo.'); }
      else if (!quiet) setStatus('Nenhum preço encontrado. Tente aproximar a imagem ou digite o valor.');
    } catch { setError('Falha na leitura da imagem. Tente novamente.'); liveRef.current = false; setLive(false); }
    finally { running.current = false; setBusy(false); }
  }
  function frame() {
    const v = video.current;
    if (!v || !v.videoWidth) return null;
    const c = document.createElement('canvas');
    // Read the central guide area, where the user places the price.
    const x = v.videoWidth * .1, y = v.videoHeight * .3, w = v.videoWidth * .8, h = v.videoHeight * .4;
    c.width = w; c.height = h; c.getContext('2d').drawImage(v, x, y, w, h, 0, 0, w, h);
    return c;
  }
  async function capture() { const c = frame(); if (c) await recognize(c); else setError('A câmera ainda está iniciando.'); }
  async function toggleLive() {
    if (liveRef.current) { liveRef.current = false; setLive(false); setStatus('Leitura ao vivo pausada.'); return; }
    liveRef.current = true; setLive(true); setStatus('Leitura ao vivo ativa.');
    while (liveRef.current && active.current) {
      const c = frame(); if (c) await recognize(c, true);
      await new Promise(resolve => setTimeout(resolve, 1800));
    }
  }
  return <div className="app">
    <header className="topbar"><div className="nav wrap">
      <div className="brand"><span className="brandmark"><Icon name="clock" size={27}/></span><span>Tempo de Compra</span></div>
      <div className="navtag"><span className="dot"/> Calculadora pessoal</div>
    </div></header>
    <main className="wrap">
      <section className="hero">
        <div className="hero-copy"><div className="eyebrow"><span/> FINANÇAS DO DIA A DIA</div>
          <h1>Quanto custa em tempo?</h1>
          <p>Transforme preços em horas de trabalho e entenda o impacto de cada compra no seu orçamento.</p>
        </div><Dial/>
      </section>
      <InstallBanner/>
      <div className="section-head"><div><div className="kicker">SEU PAINEL</div><h2>Calculadora de custo</h2></div><span className="saved"><Icon name="check" size={15}/> Salvo neste dispositivo</span></div>
      <div className="grid">
        <section className="card profile">
          <div className="card-title"><span className="iconbox"><Icon name="wallet"/></span><div><h3>Seu trabalho</h3><p>Altere os valores de exemplo para sua renda e jornada.</p></div></div>
          <label htmlFor="salary">Salário mensal</label>
          <div className="field"><span>R$</span><input id="salary" inputMode="decimal" value={salary} onChange={e=>setSalary(e.target.value)} placeholder="0,00"/></div>
          <label htmlFor="weekly">Horas trabalhadas por semana</label>
          <div className="field"><input id="weekly" inputMode="decimal" value={weekly} onChange={e=>setWeekly(e.target.value)} placeholder="40"/><span className="suffix">horas</span></div>
          <label htmlFor="daily">Horas trabalhadas por dia</label>
          <div className="field"><input id="daily" inputMode="decimal" value={daily} onChange={e=>setDaily(e.target.value)} placeholder="8"/><span className="suffix">horas</span></div>
          {!valid && <p className="error">Informe um salário positivo e uma jornada de até 168 horas.</p>}
          {!validDay && <p className="error">Informe uma jornada diária entre 0 e 24 horas.</p>}
          <div className="rate"><span className="rate-icon"><Icon name="clock"/></span><div><small>Seu valor por hora</small><strong>{valid ? money(rate) : '—'}</strong></div></div>
        </section>
        <section className="card pricecard">
          <div className="card-title"><span className="iconbox"><Icon name="scan"/></span><div><h3>Preço da compra</h3><p>Digite um valor ou use a câmera.</p></div></div>
          <label htmlFor="price">Valor do produto</label>
          <div className="field"><span>R$</span><input id="price" inputMode="decimal" value={price} onChange={e=>setPrice(e.target.value)} placeholder="0,00"/></div>
          {!camera ? <div className="camera-box"><div className="camera-symbol"><Icon name="camera" size={25}/></div><div><b>Leitura pela câmera</b><p>Leia uma etiqueta ou tire uma foto.</p></div></div> :
            <div className="viewfinder"><video ref={video} autoPlay playsInline muted/><div className="guide"/><span>{live ? '● AO VIVO' : 'Posicione o preço no quadro'}</span></div>}
          <div className="actions">
            {!camera ? <button className="primary" onClick={startCamera}><Icon name="camera" size={18}/> Abrir câmera</button> :
              <><button className="primary" onClick={capture} disabled={busy}><Icon name="camera" size={18}/> Capturar</button><button className="secondary" onClick={toggleLive}>{live ? 'Pausar ao vivo' : 'Ao vivo'}</button><button className="secondary" onClick={stopCamera} aria-label="Fechar câmera"><Icon name="stop" size={17}/></button></>}
            <button className="secondary" onClick={()=>file.current?.click()} disabled={busy}><Icon name="upload" size={17}/> Foto</button>
            <input ref={file} type="file" accept="image/*" hidden onChange={async e=>{const f=e.target.files?.[0]; e.target.value=''; if(f) await recognize(f);}}/>
          </div>
          {status && <p className="status" role="status">{status}</p>}{error && <p className="error" role="alert">{error}</p>}
        </section>
      </div>
      <section className="result">
        <div className="result-heading"><span className="result-icon"><Icon name="trend" size={22}/></span><div><div className="kicker">RESULTADO</div><h2>O custo em tempo</h2></div></div>
        <div className="metrics">
          <div><small>Tempo de trabalho</small><strong>{result ? workdayDuration(cost / rate, day) : '—'}</strong>{result && <span className="metric-detail">{duration(cost / rate)} no total</span>}</div>
          <div><small>Valor da compra</small><strong>{result ? money(cost) : '—'}</strong></div>
          <div><small>Da renda mensal</small><strong>{result ? number(cost / sal * 100) + '%' : '—'}</strong></div>
        </div>
        <p className="formula"><Icon name="info" size={16}/> Dias de trabalho usam sua jornada diária. O valor por hora considera 52 semanas por ano e 12 meses. Use o salário líquido para estimar o dinheiro disponível.</p>
        {fun && result && <div className="fun-message">{globalThis.TempoComparison.playfulMessage(cost / rate, day)}</div>}
        <label className="fun-toggle"><input type="checkbox" checked={fun} onChange={e=>setFun(e.target.checked)}/> Mostrar mensagens divertidas</label>
        <p className="fun-note">As frases usam faixas ilustrativas de jornada. O valor de uma compra depende da sua utilidade e do seu orçamento.</p>
      </section>
      <Opportunity price={cost}/>
      <WorldComparison price={cost} salary={sal} weekly={week} daily={day}/>
      <section className="extension-card">
        <div><div className="kicker">NAVEGADOR</div><h3>Preços em tempo de trabalho</h3><p>Baixe a extensão para Chrome ou Edge e veja o custo ao lado dos preços em outros sites.</p></div>
        <a className="secondary download" href="/tempo-de-compra-extensao.zip" download><Icon name="upload" size={17}/> Baixar extensão</a>
        <details><summary>Como instalar a extensão</summary><p>Extraia o ZIP. Abra a página de extensões do Chrome ou Edge, ative o modo de desenvolvedor e escolha “Carregar sem compactação” para selecionar a pasta extraída. Clique no ícone da extensão e informe seu salário e jornada.</p></details>
      </section>
      <footer>Tempo de Compra <span>·</span> Seus dados ficam neste dispositivo.</footer>
    </main>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
