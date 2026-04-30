import { useState, useEffect, useRef, useCallback } from "react";

const API = "http://127.0.0.1:8000";

// ─── Themes ───────────────────────────────────────────────────────────────────
const LIGHT_VARS = `
  --bg:#f2ede4; --bg2:#ebe4d8; --bg3:#e2d9cb; --card:#faf7f2;
  --border:#d8cfc0; --border2:#c8bfb0;
  --accent:#4a7fa5; --accent-h:#3a6f95; --accent2:#b85448; --accent3:#7060a0;
  --text:#2a2420; --text2:#6a5e52; --text3:#a89880;
  --green:#3d7a5c; --green-bg:#d4ead8; --amber:#b87020; --amber-bg:#f0e0c0;
  --blue-bg:#ccddf0; --red-bg:#f0d4d0; --overlay:rgba(42,36,32,0.55);
  --radius:10px; --shadow:0 2px 12px rgba(60,40,20,0.08); --shadow-md:0 4px 24px rgba(60,40,20,0.12);
  --font-head:'Fraunces',serif; --font-mono:'DM Mono',monospace; --font-body:'DM Sans',sans-serif;
`;
const DARK_VARS = `
  --bg:#141820; --bg2:#1a2030; --bg3:#202838; --card:#1e2838;
  --border:#2a3848; --border2:#364858;
  --accent:#00d4f0; --accent-h:#00b8d8; --accent2:#ff4060; --accent3:#8060ff;
  --text:#d0e4f8; --text2:#7090a8; --text3:#3a5068;
  --green:#00e878; --green-bg:#003820; --amber:#f0a000; --amber-bg:#282000;
  --blue-bg:#0a2040; --red-bg:#280a18; --overlay:rgba(0,5,20,0.75);
  --radius:6px; --shadow:0 2px 16px rgba(0,180,240,0.07); --shadow-md:0 4px 32px rgba(0,180,240,0.14);
  --font-head:'Share Tech Mono',monospace; --font-mono:'Share Tech Mono',monospace; --font-body:'Exo 2',sans-serif;
`;

const SQ_LIGHT = {
  closed:      {bg:"#e8e2d8",border:"#cfc7b8",dot:"#b0a898"},
  dropped:     {bg:"#f0d8d0",border:"#d09080",dot:"#c06848"},
  available:   {bg:"#d8eed0",border:"#80c090",dot:"#4a9060"},
  opened:      {bg:"#cce0f4",border:"#70a8d8",dot:"#4080b8"},
  in_progress: {bg:"#f4e8c4",border:"#d4a840",dot:"#c07818"},
  cleared:     {bg:"#a8d8b8",border:"#3a9060",dot:"#2a7848"},
};
const SQ_DARK = {
  closed:      {bg:"#141820",border:"#2a3848",dot:"#364858"},
  dropped:     {bg:"#280c08",border:"#803828",dot:"#ff5040"},
  available:   {bg:"#082818",border:"#107840",dot:"#00e878"},
  opened:      {bg:"#081828",border:"#107888",dot:"#00d4f0"},
  in_progress: {bg:"#281a00",border:"#806010",dot:"#f0a000"},
  cleared:     {bg:"#083820",border:"#10a048",dot:"#00e878"},
};
const STATUS_LABEL = {
  closed:"закрыта", dropped:"брошена", available:"доступна",
  opened:"открыта", in_progress:"в процессе", cleared:"пройдена",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&family=Share+Tech+Mono&family=Exo+2:wght@300;400;600&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
  :root{${LIGHT_VARS.replace(/\n/g,' ')}}
  :root.dark{${DARK_VARS.replace(/\n/g,' ')}}
  body{background:var(--bg);color:var(--text);font-family:var(--font-body);min-height:100vh;overflow-x:hidden;transition:background .3s,color .3s}
  :root.dark body::after{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.03) 2px,rgba(0,0,0,0.03) 4px);pointer-events:none;z-index:9998}
  button{cursor:pointer;font-family:var(--font-body)}
  input,textarea,select{font-family:var(--font-body)}
  ::-webkit-scrollbar{width:5px}
  ::-webkit-scrollbar-track{background:var(--bg2)}
  ::-webkit-scrollbar-thumb{background:var(--border2);border-radius:3px}
  .wrap{max-width:1100px;margin:0 auto;padding:0 2rem;width:100%}
  input[type=range]{-webkit-appearance:none;appearance:none;height:4px;background:var(--border2);border-radius:2px;outline:none;cursor:pointer}
  input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:var(--accent);cursor:pointer;transition:transform .15s}
  input[type=range]::-webkit-slider-thumb:hover{transform:scale(1.2)}
  input[type=range]::-moz-range-thumb{width:16px;height:16px;border:none;border-radius:50%;background:var(--accent);cursor:pointer}
  @keyframes fadeUp{from{transform:translateY(14px);opacity:0}to{transform:translateY(0);opacity:1}}
  @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes softPulse{0%,100%{opacity:1}50%{opacity:0.5}}
  @keyframes modalIn{from{transform:translateY(20px) scale(.97);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
  @keyframes glowText{0%,100%{text-shadow:0 0 10px var(--accent)}50%{text-shadow:0 0 28px var(--accent),0 0 56px var(--accent)}}
  @keyframes wheelSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
`;

async function api(method, path, body) {
  const r = await fetch(API + path, {
    method, headers:{"Content-Type":"application/json"},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) { const e = await r.json().catch(()=>({detail:r.statusText})); throw new Error(e.detail||r.statusText); }
  return r.json();
}

function useTheme() {
  const [dark, setDark] = useState(() => localStorage.getItem("pgg_theme")==="dark");
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("pgg_theme", dark?"dark":"light");
  }, [dark]);
  return [dark, () => setDark(d => !d)];
}

// ─── Settings ────────────────────────────────────────────────────────────────
const DEFAULT_SETTINGS = { spinDuration: 4, fontSize: 100 };

function loadSettings() {
  try { return {...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem("pgg_settings")||"{}")}; }
  catch { return DEFAULT_SETTINGS; }
}
function saveSettings(s) { localStorage.setItem("pgg_settings", JSON.stringify(s)); }

function useSettings() {
  const [settings, setSettings] = useState(loadSettings);
  useEffect(() => {
    document.documentElement.style.fontSize = (settings.fontSize / 100 * 16) + "px";
  }, [settings.fontSize]);
  function update(partial) {
    setSettings(s => { const n = {...s,...partial}; saveSettings(n); return n; });
  }
  return [settings, update];
}

// ─── SettingsPanel ─────────────────────────────────────────────────────────
function SettingsPanel({onClose, settings, updateSettings}) {
  const [local, setLocal] = useState({...settings});
  const taRef = useRef(null);
  useEffect(() => {
    const fn = e => { if(e.key==="Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  function apply() { updateSettings(local); onClose(); }
  function reset() { setLocal(DEFAULT_SETTINGS); updateSettings(DEFAULT_SETTINGS); }

  const Row = ({label, hint, children}) => (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"1rem",padding:"0.75rem 0",borderBottom:"1px solid var(--border)"}}>
      <div>
        <div style={{fontSize:"0.9rem",color:"var(--text)"}}>{label}</div>
        {hint && <div style={{fontSize:"0.72rem",color:"var(--text3)",marginTop:"0.15rem"}}>{hint}</div>}
      </div>
      <div style={{display:"flex",alignItems:"center",gap:"0.75rem",flexShrink:0}}>{children}</div>
    </div>
  );

  const numInputStyle = {
    width:"72px", padding:"0.35rem 0.5rem",
    background:"var(--bg)", border:"1px solid var(--border2)",
    borderRadius:"var(--radius)", color:"var(--accent)",
    fontFamily:"var(--font-mono)", fontSize:"0.85rem",
    textAlign:"center", outline:"none",
  };

  return (
    <div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{position:"fixed",inset:0,background:"var(--overlay)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem",animation:"fadeIn .2s ease"}}>
      <div onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:"420px",background:"var(--card)",border:"1px solid var(--border2)",borderRadius:"calc(var(--radius)*1.5)",padding:"1.75rem",boxShadow:"var(--shadow-md)",animation:"modalIn .25s ease"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1.25rem"}}>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.2rem",fontWeight:600}}>Настройки</div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"var(--text3)",fontSize:"1.3rem",cursor:"pointer",lineHeight:1}}>✕</button>
        </div>

        <Row label="Размер текста" hint="Масштаб всего интерфейса">
          <input type="number" step={5} value={local.fontSize} style={numInputStyle}
            onChange={e => { const v=parseFloat(e.target.value); if(!isNaN(v)) setLocal(l=>({...l,fontSize:v})); }}
            onFocus={e=>e.target.style.borderColor="var(--accent)"}
            onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
        </Row>
        <Row label="Длительность прокрута" hint="Время анимации колеса фортуны">
          <input type="number" step={1} value={local.spinDuration} style={numInputStyle}
            onChange={e => { const v=parseFloat(e.target.value); if(!isNaN(v)) setLocal(l=>({...l,spinDuration:v})); }}
            onFocus={e=>e.target.style.borderColor="var(--accent)"}
            onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
        </Row>

        <div style={{display:"flex",gap:"0.75rem",marginTop:"1.5rem"}}>
          <button onClick={apply}
            style={{flex:1,padding:"0.8rem",background:"var(--accent)",color:"var(--bg)",border:"none",borderRadius:"var(--radius)",fontSize:"0.9rem",fontWeight:500,cursor:"pointer"}}>
            Применить
          </button>
          <button onClick={reset}
            style={{padding:"0.8rem 1rem",background:"transparent",color:"var(--text3)",border:"1px solid var(--border2)",borderRadius:"var(--radius)",fontSize:"0.9rem",cursor:"pointer"}}>
            Сброс
          </button>
        </div>
      </div>
    </div>
  );
}

function SettingsBtnInHeader({settings, updateSettings}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={()=>setOpen(true)} title="Настройки"
        style={{background:"var(--bg3)",border:"1px solid var(--border2)",borderRadius:"var(--radius)",padding:"0.35rem 0.65rem",fontSize:"1rem",color:"var(--text2)",transition:"all .2s",lineHeight:1,cursor:"pointer"}}>
        ⚙️
      </button>
      {open && <SettingsPanel onClose={()=>setOpen(false)} settings={settings} updateSettings={updateSettings}/>}
    </>
  );
}

function ThemeBtn({dark, toggle}) {
  return (
    <button onClick={toggle} title={dark?"Светлая":"Тёмная"}
      style={{background:"var(--bg3)",border:"1px solid var(--border2)",borderRadius:"var(--radius)",padding:"0.35rem 0.65rem",fontSize:"1rem",color:"var(--text2)",transition:"all .2s",lineHeight:1}}>
      {dark?"☀️":"🌙"}
    </button>
  );
}

// ─── Shared UI ────────────────────────────────────────────────────────────────
function Loader() {
  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"var(--bg)"}}>
      <div style={{width:"28px",height:"28px",border:"2px solid var(--border)",borderTop:"2px solid var(--accent)",borderRadius:"50%",animation:"spin .75s linear infinite"}}/>
    </div>
  );
}

function Toast({msg}) {
  if (!msg) return null;
  return (
    <div style={{position:"fixed",bottom:"2rem",left:"50%",transform:"translateX(-50%)",padding:"0.65rem 1.25rem",background:"var(--card)",border:"1px solid var(--border2)",borderRadius:"var(--radius)",fontSize:"0.82rem",color:"var(--text)",boxShadow:"var(--shadow-md)",zIndex:9999,animation:"fadeUp .25s ease",whiteSpace:"nowrap"}}>
      {msg}
    </div>
  );
}

function Btn({onClick, disabled, color="accent", children, style={}}) {
  const C = {
    accent:     {bg:"var(--accent)",  hov:"var(--accent-h)",fg:"var(--bg)",  border:"none"},
    green:      {bg:"var(--green)",   hov:"var(--green)",   fg:"var(--bg)",  border:"none"},
    red:        {bg:"var(--accent2)", hov:"var(--accent2)", fg:"#fff",        border:"none"},
    ghost:      {bg:"transparent",   hov:"var(--bg3)",     fg:"var(--text2)",border:"1px solid var(--border2)"},
    ghostRed:   {bg:"transparent",   hov:"var(--red-bg)",  fg:"var(--accent2)",border:"1px solid var(--accent2)"},
    ghostGreen: {bg:"transparent",   hov:"var(--green-bg)",fg:"var(--green)", border:"1px solid var(--green)"},
    ghostBlue:  {bg:"transparent",   hov:"var(--blue-bg)", fg:"var(--accent)",border:"1px solid var(--accent)"},
  };
  const c = C[color]||C.accent;
  const [hov, setHov] = useState(false);
  return (
    <button onClick={onClick} disabled={disabled}
      onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{padding:"0.7rem 1rem",background:hov&&!disabled?c.hov:c.bg,color:c.fg,border:c.border,borderRadius:"var(--radius)",fontSize:"0.9rem",fontWeight:500,transition:"all .15s",opacity:disabled?0.45:1,...style}}>
      {children}
    </button>
  );
}

// ─── ReviewModal ──────────────────────────────────────────────────────────────
function ReviewModal({action, gameName, onConfirm, onCancel, loading}) {
  const [review, setReview] = useState("");
  const taRef = useRef(null);
  useEffect(() => {
    setTimeout(()=>taRef.current?.focus(), 60);
    const fn = e => { if(e.key==="Escape") onCancel(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  const L = {
    completed:{title:"Пройдено",   sub:"+3 токена",               btnColor:"green",    btn:"✓ Подтвердить", ph:"Что думаешь об игре?"},
    drop:     {title:"Дроп",       sub:"клетка закрывается, +3 токена", btnColor:"red", btn:"✗ Дроп",       ph:"Почему бросил?"},
    reroll:   {title:"Реролл",     sub:"игра запишется как реролл",btnColor:"ghostBlue",btn:"↺ Реролл",      ph:"Почему не подошла?"},
  }[action] || {};
  return (
    <div onClick={onCancel} style={{position:"fixed",inset:0,background:"var(--overlay)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem",animation:"fadeIn .2s ease"}}>
      <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:"420px",background:"var(--card)",border:"1px solid var(--border2)",borderRadius:"calc(var(--radius)*1.5)",padding:"1.75rem",display:"flex",flexDirection:"column",gap:"1.1rem",boxShadow:"var(--shadow-md)",animation:"modalIn .25s ease"}}>
        <div>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.25rem",fontWeight:600}}>{L.title}</div>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.7rem",color:"var(--text3)",marginTop:"0.25rem"}}>{L.sub}</div>
        </div>
        {gameName && <div style={{padding:"0.7rem 0.9rem",background:"var(--bg3)",border:"1px solid var(--border)",borderRadius:"var(--radius)",fontFamily:"var(--font-head)",fontSize:"0.95rem",fontWeight:600}}>{gameName}</div>}
        <div style={{display:"flex",flexDirection:"column",gap:"0.4rem"}}>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.65rem",color:"var(--text3)",letterSpacing:"0.1em"}}>ОТЗЫВ (НЕОБЯЗАТЕЛЬНО)</div>
          <textarea ref={taRef} value={review} onChange={e=>setReview(e.target.value)} rows={3} placeholder={L.ph}
            style={{background:"var(--bg2)",border:"1px solid var(--border2)",borderRadius:"var(--radius)",color:"var(--text)",padding:"0.75rem",fontSize:"0.9rem",resize:"none",outline:"none",transition:"border-color .2s"}}
            onFocus={e=>e.target.style.borderColor="var(--accent)"}
            onBlur={e =>e.target.style.borderColor="var(--border2)"} />
        </div>
        <div style={{display:"flex",gap:"0.6rem"}}>
          <Btn onClick={()=>onConfirm(review)} disabled={loading} color={L.btnColor} style={{flex:1,padding:"0.8rem"}}>{loading?"…":L.btn}</Btn>
          <Btn onClick={onCancel} color="ghost" style={{padding:"0.8rem 1rem"}}>Отмена</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── SquareHistory ────────────────────────────────────────────────────────────
function SquareHistory({playerName, sq, infoCache}) {
  const key = `${sq.row}_${sq.column}`;
  const info = infoCache.current[key] || null;
  const [records, setRecords] = useState(null);
  useEffect(() => {
    api("GET",`/game/${playerName}/square_history?row=${sq.row}&col=${sq.column}`)
      .then(setRecords).catch(()=>setRecords([]));
  }, [key]);
  const sIcon  = s=>s==="completed"?"✓ пройдено":s==="dropped"?"✗ брошено":s==="reroll"?"↺ реролл":"▶ в процессе";
  const sColor = s=>s==="completed"?"var(--green)":s==="dropped"?"var(--accent2)":s==="reroll"?"var(--amber)":"var(--accent)";
  const sBg    = s=>s==="completed"?"var(--green-bg)":s==="dropped"?"var(--red-bg)":s==="reroll"?"var(--amber-bg)":"var(--blue-bg)";
  const isDrop = sq.status==="dropped";
  return (
    <div style={{display:"flex",flexDirection:"column",gap:"0.75rem",animation:"fadeUp .2s ease"}}>
      <div style={{display:"inline-flex",alignItems:"center",gap:"0.4rem"}}>
        <div style={{width:"8px",height:"8px",borderRadius:"50%",background:isDrop?"var(--accent2)":"var(--green)",flexShrink:0}}/>
        <span style={{fontFamily:"var(--font-mono)",fontSize:"0.7rem",color:isDrop?"var(--accent2)":"var(--green)"}}>{isDrop?"брошена":"пройдена"}</span>
      </div>
      {info?.name && <div style={{fontFamily:"var(--font-head)",fontSize:"1rem",fontWeight:600}}>{info.name}</div>}
      {!records ? (
        <div style={{fontFamily:"var(--font-mono)",fontSize:"0.75rem",color:"var(--text3)",animation:"softPulse 1.5s ease infinite"}}>загрузка…</div>
      ) : records.length===0 ? (
        <div style={{fontSize:"0.82rem",color:"var(--text3)"}}>История не найдена</div>
      ) : (
        <div style={{display:"flex",flexDirection:"column",gap:"0.5rem"}}>
          {records.map((r,i)=>(
            <div key={i} style={{padding:"0.65rem 0.9rem",background:sBg(r.status),border:`1px solid ${sColor(r.status)}40`,borderRadius:"var(--radius)"}}>
              <div style={{display:"flex",gap:"0.75rem",alignItems:"flex-start"}}>
                {r.appid && (
                  <a href={`https://store.steampowered.com/app/${r.appid}`} target="_blank" rel="noreferrer" style={{flexShrink:0}}>
                    <img src={`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${r.appid}/capsule_sm_120.jpg`}
                      alt="" style={{width:"80px",height:"37px",objectFit:"cover",borderRadius:"4px",display:"block"}}
                      onError={e=>e.target.style.display="none"}/>
                  </a>
                )}
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem"}}>
                    <div style={{fontSize:"0.88rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontWeight:500}}>{r.game_name||"—"}</div>
                    <div style={{flexShrink:0,display:"flex",alignItems:"center",gap:"0.4rem"}}>
                      {r.appid && <a href={`https://store.steampowered.com/app/${r.appid}`} target="_blank" rel="noreferrer"
                        style={{opacity:0.5,fontSize:"0.75rem",textDecoration:"none",transition:"opacity .15s"}}
                        onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.5"}>🔗</a>}
                      <div style={{fontFamily:"var(--font-mono)",fontSize:"0.68rem",color:sColor(r.status),whiteSpace:"nowrap"}}>{sIcon(r.status)}</div>
                    </div>
                  </div>
                  {r.review && <div style={{fontSize:"0.82rem",color:"var(--text)",lineHeight:1.55,marginTop:"0.3rem",padding:"0.3rem 0.5rem",background:"rgba(0,0,0,0.06)",borderRadius:"4px",whiteSpace:"pre-wrap"}}>{r.review}</div>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── FortuneWheel — SVG колесо фортуны с зажатием (только само колесо) ──────
function FortuneWheel({items, onWinner, activeIdx, onActiveIdx, svgSize, spinCtrlRef, spinDuration}) {
  const svgRef      = useRef(null);
  const rafRef      = useRef(null);
  const angleRef    = useRef(0);
  const spinningRef = useRef(false);
  const activeIdxRef = useRef(null);

  const chargeRef      = useRef(false);
  const chargeStartRef = useRef(0);
  const chargeRafRef   = useRef(null);
  const chargeBarRef   = useRef(null);

  // Expose spin controls to parent (for button in right panel)
  useEffect(() => {
    if (spinCtrlRef) spinCtrlRef.current = {onMouseDown, onMouseUp, onMouseLeave, chargeBarRef};
  });

  const MAX_CHARGE = 750;
  const N   = items.length;
  const TAU = Math.PI * 2;

  const isDark = document.documentElement.classList.contains("dark");
  const ACCS  = ['#4a90d9','#3aaa72','#d4880a','#8866cc','#2aaa9a','#cc7722','#6655bb','#3388cc','#bb4466','#33aa66','#cc3344'];
  // Darker, more muted fills so text pops
  const FILLS_DARK  = ['#0e1520','#0a1a10','#1a0e08','#120a1c','#08141a','#1a1008','#0e1020','#180812'];
  const FILLS_LIGHT = ['#daeeda','#d8e6f4','#f4e6d0','#ecdaf4','#d0ecec','#f4ecd0','#dde0f0','#f0dad8'];
  const FILLS = isDark ? FILLS_DARK : FILLS_LIGHT;

  const SIZE = svgSize || 480;
  const R = SIZE / 2 - 4;
  const CX = SIZE / 2, CY = SIZE / 2;

  function idxAtPointer(angleDeg) {
    const rad = angleDeg * Math.PI / 180;
    // Стрелка справа = угол 0 (3 часа)
    const rel = ((0 - rad) % TAU + TAU) % TAU;
    return Math.floor(rel / (TAU / N)) % N;
  }

  function applyAngle(deg) {
    const g = svgRef.current?.querySelector('[data-spin]');
    if (g) g.setAttribute('transform', `rotate(${deg}, ${CX}, ${CY})`);
  }

  function highlightIdx(idx) {
    if (!svgRef.current) return;
    svgRef.current.querySelectorAll('[data-tint]').forEach((el, i) => {
      el.setAttribute('fill', i === idx ? ACCS[i % ACCS.length] + '2a' : ACCS[i % ACCS.length] + '00');
    });
    svgRef.current.querySelectorAll('[data-glow]').forEach((el, i) => {
      el.setAttribute('stroke', i === idx ? ACCS[i % ACCS.length] + 'bb' : ACCS[i % ACCS.length] + '00');
    });
    activeIdxRef.current = idx;
    onActiveIdx(idx);
  }

  function onMouseDown() {
    if (spinningRef.current) return;
    chargeRef.current = true;
    chargeStartRef.current = performance.now();
    (function tick() {
      if (!chargeRef.current) return;
      const pct = Math.min((performance.now() - chargeStartRef.current) / MAX_CHARGE, 1) * 100;
      const bar = spinCtrlRef?.current?.chargeBarRef?.current;
      if (bar) bar.style.width = pct + '%';
      chargeRafRef.current = requestAnimationFrame(tick);
    })();
  }

  function onMouseUp() {
    if (!chargeRef.current) return;
    chargeRef.current = false;
    cancelAnimationFrame(chargeRafRef.current);
    const power = Math.min((performance.now() - chargeStartRef.current) / MAX_CHARGE, 1);
    const bar = spinCtrlRef?.current?.chargeBarRef?.current;
    if (bar) bar.style.width = '0%';
    doSpin(power);
  }

  function onMouseLeave() {
    if (chargeRef.current) {
      chargeRef.current = false;
      cancelAnimationFrame(chargeRafRef.current);
      const bar = spinCtrlRef?.current?.chargeBarRef?.current;
      if (bar) bar.style.width = '0%';
    }
  }

  function doSpin(power = 1) {
    if (spinningRef.current || N === 0) return;
    spinningRef.current = true;
    onWinner(null, true); // spinning=true, winner=null
    highlightIdx(null);

    const duration  = (spinDuration || 15) * 1000;
    const maxSpeed  = 5 + power * 35;
    const minSpeed  = 0.15 + power * 0.1;
    const startTime = performance.now();

    (function frame(now) {
      const elapsed  = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const curve    = Math.pow(1 - progress, 3 + power * 4);
      const speed    = minSpeed + (maxSpeed - minSpeed) * curve;
      angleRef.current += speed;
      applyAngle(angleRef.current);

      const cur = idxAtPointer(angleRef.current);
      if (cur !== activeIdxRef.current) highlightIdx(cur);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(frame);
      } else {
        const w = idxAtPointer(angleRef.current);
        spinningRef.current = false;
        highlightIdx(w);
        onWinner(items[w], false);
      }
    })(startTime);
  }

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(chargeRafRef.current);
  }, []);

  if (N === 0) return null;

  const segments = items.map((item, i) => {
    const startRad = i * (TAU / N);
    const endRad   = startRad + TAU / N;
    const lg = (TAU / N) > Math.PI ? 1 : 0;
    const x1 = CX + R * Math.cos(startRad), y1 = CY + R * Math.sin(startRad);
    const x2 = CX + R * Math.cos(endRad),   y2 = CY + R * Math.sin(endRad);
    const d  = `M ${CX} ${CY} L ${x1} ${y1} A ${R} ${R} 0 ${lg} 1 ${x2} ${y2} Z`;
    const lblAngle = startRad + TAU / N / 2;
    const lblR = R - 24;
    const lx = CX + lblR * Math.cos(lblAngle), ly = CY + lblR * Math.sin(lblAngle);
    const ax1 = CX+(R-5)*Math.cos(startRad+0.05), ay1 = CY+(R-5)*Math.sin(startRad+0.05);
    const ax2 = CX+(R-5)*Math.cos(endRad-0.05),   ay2 = CY+(R-5)*Math.sin(endRad-0.05);
    const gd = `M ${ax1} ${ay1} A ${R-5} ${R-5} 0 ${lg} 1 ${ax2} ${ay2}`;
    const acc  = ACCS[i % ACCS.length];
    const fill = FILLS[i % FILLS.length];
    const label = item.name.length > 20 ? item.name.slice(0,19)+'…' : item.name;
    return {d, gd, lblAngle, lx, ly, acc, fill, label, startRad, i};
  });

  const accentColor = isDark ? '#00d4f0' : '#4a7fa5';
  const hubBg       = isDark ? '#1a2838' : '#f0ece4';
  const hubBorder   = isDark ? '#2a3848' : '#c8bfb0';
  const borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';

  // Expose spin trigger via returned refs for parent
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",width:"100%",height:"100%"}}>
      <div style={{position:"relative",flexShrink:0}} ref={el=>{if(el)el._spinHandlers={onMouseDown,onMouseUp,onMouseLeave,chargeBarRef};}}>
        <svg style={{position:"absolute",top:"50%",right:-5,transform:"translateY(-50%) rotate(90deg)",zIndex:10,
          filter:`drop-shadow(0 2px 10px ${accentColor}dd)`,pointerEvents:"none"}}
          width="22" height="30" viewBox="0 0 20 28">
          <polygon points="10,26 1,4 19,4" fill={accentColor}/>
          <polygon points="10,22 4,8 16,8" fill={isDark?"#141820":"#f2ede4"}/>
        </svg>
        <svg ref={svgRef} width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{borderRadius:"50%",boxShadow:"0 12px 48px rgba(0,0,0,0.4)"}}>
          <defs><clipPath id="fw-clip"><circle cx={CX} cy={CY} r={R-2}/></clipPath></defs>
          <g data-spin clipPath="url(#fw-clip)">
            <rect x={0} y={0} width={SIZE} height={SIZE} fill={isDark?"#0d0d0d":"#f5f0e8"}/>
            {segments.map(({d,gd,lblAngle,lx,ly,acc,fill,label,startRad,i}) => (
              <g key={i}>
                <path d={d} fill={fill}/>
                <path d={d} fill={isDark?"rgba(0,0,0,0.35)":"rgba(0,0,0,0.18)"} stroke="none"/>
                <path d={d} fill={acc+'00'} data-tint stroke="none"/>
                <line x1={CX+28*Math.cos(startRad)} y1={CY+28*Math.sin(startRad)}
                      x2={CX+R*Math.cos(startRad)}  y2={CY+R*Math.sin(startRad)}
                      stroke={isDark?"rgba(255,255,255,0.18)":"rgba(0,0,0,0.12)"} strokeWidth="1"/>
                <text x={lx} y={ly} textAnchor="end" dominantBaseline="middle"
                  transform={`rotate(${lblAngle*180/Math.PI},${lx},${ly})`}
                  fontFamily="DM Sans,sans-serif"
                  fontSize={Math.max(11, Math.min(15, R*0.072))}
                  fontWeight="700"
                  fill="rgba(255,255,255,0.95)"
                  style={{filter:"drop-shadow(0 0 6px rgba(0,0,0,1)) drop-shadow(0 1px 3px rgba(0,0,0,1))"}}>
                  {label}
                </text>
                <path d={gd} fill="none" stroke={acc+'00'} strokeWidth="6"
                  data-glow style={{filter:`drop-shadow(0 0 8px ${acc})`}}/>
              </g>
            ))}
            <circle cx={CX} cy={CY} r={R-2} fill="none" stroke={borderColor} strokeWidth="2"/>
          </g>
          <circle cx={CX} cy={CY} r={24} fill={hubBg} stroke={hubBorder} strokeWidth="1.5"/>
          <circle cx={CX} cy={CY} r={7}  fill={accentColor}/>
        </svg>
      </div>
    </div>
  );
}

// ─── SpinButton — кнопка с зарядом, управляет колесом через spinCtrlRef ──────
function SpinButton({spinCtrlRef, spinning}) {
  const chargeBarRef = useRef(null);
  const isDark = document.documentElement.classList.contains("dark");

  function down(e) {
    e.preventDefault();
    spinCtrlRef.current?.onMouseDown?.();
  }
  function up(e) {
    e.preventDefault();
    spinCtrlRef.current?.onMouseUp?.();
  }
  function leave() {
    spinCtrlRef.current?.onMouseLeave?.();
  }

  // Sync the charge bar ref into the wheel
  useEffect(() => {
    if (spinCtrlRef.current) spinCtrlRef.current.chargeBarRef = chargeBarRef;
  });

  return (
    <div style={{display:"flex",flexDirection:"column",gap:"0.5rem"}}>
      <button
        onMouseDown={down} onMouseUp={up} onMouseLeave={leave}
        onTouchStart={down} onTouchEnd={up}
        disabled={spinning}
        style={{
          width:"100%",padding:"1rem",fontSize:"1rem",fontWeight:600,letterSpacing:"0.04em",
          background:`linear-gradient(135deg, var(--accent), ${isDark?"#0090b8":"#3a6f95"})`,
          color:isDark?"#0a1820":"#fff",border:"none",borderRadius:"var(--radius)",
          cursor:spinning?"not-allowed":"pointer",
          opacity:spinning?0.45:1,
          fontFamily:"var(--font-body)",userSelect:"none",
          boxShadow:"0 4px 20px rgba(74,144,217,0.35)",
          transition:"all .15s",
        }}
        onMouseEnter={e=>{if(!spinning){e.currentTarget.style.transform="translateY(-1px)";e.currentTarget.style.boxShadow="0 6px 24px rgba(74,144,217,0.45)";}}}
        onMouseLeave2={e=>{e.currentTarget.style.transform="";e.currentTarget.style.boxShadow="0 4px 20px rgba(74,144,217,0.35)";}}>
        {spinning ? "Крутится…" : "◉  Крутить колесо"}
      </button>
      <div style={{width:"100%",height:"5px",background:"var(--border)",borderRadius:"3px",overflow:"hidden"}}>
        <div ref={chargeBarRef}
          style={{height:"100%",width:"0%",background:"var(--accent)",transition:"none",borderRadius:"3px"}}/>
      </div>
      <div style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--text3)",textAlign:"center",opacity:0.7}}>
        Зажми для разгона
      </div>
    </div>
  );
}

// ─── WinnerCard — карточка выпавшей игры со ссылками ─────────────────────────
function WinnerCard({winner, onConfirm, onReroll, isPeek, rerolling, onBackToWinner, hasSpun}) {
  if (!winner) return null;
  const name = winner.name || "";
  const isDark = document.documentElement.classList.contains("dark");

  const steamUrl = winner.appid
    ? `https://store.steampowered.com/app/${winner.appid}`
    : `https://store.steampowered.com/search/?term=${encodeURIComponent(name)}`;
  const hltbUrl = winner.hltb_id
    ? `https://howlongtobeat.com/game/${winner.hltb_id}`
    : `https://howlongtobeat.com/?q=${encodeURIComponent(name)}`;
  const wikiUrl = winner.appid
    ? `https://www.pcgamingwiki.com/api/appid.php?appid=${winner.appid}`
    : `https://www.pcgamingwiki.com/w/index.php?search=${encodeURIComponent(name)}`;

  // Steam header image
  const coverUrl = winner.appid
    ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${winner.appid}/header.jpg`
    : winner.header_image || null;

  const LinkBtn = ({href, emoji, label, bg, color, border}) => (
    <a href={href} target="_blank" rel="noreferrer" style={{
      flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
      gap:"0.25rem",padding:"0.55rem 0.4rem",borderRadius:"var(--radius)",
      background:bg,border:`1px solid ${border}`,color,
      fontSize:"0.67rem",fontFamily:"var(--font-mono)",textDecoration:"none",
      transition:"all .18s",
    }}
    onMouseEnter={e=>{e.currentTarget.style.filter="brightness(1.15)";e.currentTarget.style.transform="translateY(-1px)";}}
    onMouseLeave={e=>{e.currentTarget.style.filter="";e.currentTarget.style.transform="";}}>
      <span style={{fontSize:"0.95rem"}}>{emoji}</span>
      <span>{label}</span>
    </a>
  );

  const accentBg = isDark
    ? "linear-gradient(135deg,rgba(0,212,240,0.07),rgba(128,96,255,0.04))"
    : "linear-gradient(135deg,rgba(74,127,165,0.07),rgba(112,96,180,0.04))";

  return (
    <div style={{background:"var(--card)",border:"1px solid var(--accent)",
      borderRadius:"calc(var(--radius)*1.4)",overflow:"hidden",
      boxShadow:`0 0 0 1px ${isDark?"rgba(0,212,240,0.12)":"rgba(74,127,165,0.18)"}, var(--shadow-md)`,
      animation:"fadeUp .35s cubic-bezier(.34,1.56,.64,1)"}}>

      {/* Обложка — key сбрасывает img при смене игры, показывая фон-заглушку */}
      {coverUrl && (
        <div style={{width:"100%",aspectRatio:"460/215",overflow:"hidden",position:"relative",background:"var(--bg3)"}}>
          <img key={coverUrl} src={coverUrl} alt={name}
            style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}
            onError={e=>e.target.style.display="none"}/>
          <div style={{position:"absolute",inset:0,
            background:"linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.65) 100%)"}}/>
        </div>
      )}

      {/* Шапка */}
      <div style={{padding:"0.9rem 1.1rem 0.8rem",background:accentBg,borderBottom:"1px solid var(--border)"}}>
        {isPeek && onConfirm && (
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.5rem",letterSpacing:"0.22em",
            color:"var(--amber)",textTransform:"uppercase",marginBottom:"0.4rem",opacity:0.85}}>
            ◎ Просмотр
          </div>
        )}
        <div style={{fontFamily:"var(--font-head)",fontSize:"1.05rem",fontWeight:700,lineHeight:1.25,
          color:"var(--text)",marginBottom:"0.5rem"}}>
          {name}
        </div>
        {!winner.isName && (
          <div style={{display:"flex",gap:"0.35rem",flexWrap:"wrap",marginBottom: winner.short_description ? "0.6rem" : 0}}>
            {winner.review_percent&&(
              <span style={{display:"inline-flex",alignItems:"center",padding:"0.15rem 0.45rem",
                background:"var(--green-bg)",borderRadius:"20px",fontFamily:"var(--font-mono)",
                fontSize:"0.64rem",color:"var(--green)"}}>★ {winner.review_percent}%</span>
            )}
            {winner.release_year&&(
              <span style={{display:"inline-flex",alignItems:"center",padding:"0.15rem 0.45rem",
                background:"var(--bg3)",borderRadius:"20px",fontFamily:"var(--font-mono)",
                fontSize:"0.64rem",color:"var(--text2)"}}>{winner.release_year}</span>
            )}
            {winner.hltb_main&&(
              <span style={{display:"inline-flex",alignItems:"center",padding:"0.15rem 0.45rem",
                background:"var(--amber-bg)",borderRadius:"20px",fontFamily:"var(--font-mono)",
                fontSize:"0.64rem",color:"var(--amber)"}}>⏱ {winner.hltb_main}ч</span>
            )}
          </div>
        )}
        {/* Синопсис */}
        {winner.short_description && (
          <p style={{fontSize:"0.78rem",color:"var(--text2)",lineHeight:1.6,margin:0,
            display:"-webkit-box",WebkitLineClamp:4,WebkitBoxOrient:"vertical",overflow:"hidden"}}>
            {winner.short_description}
          </p>
        )}
      </div>

      {/* Ссылки */}
      <div style={{padding:"0.65rem 1.1rem",display:"flex",gap:"0.4rem",borderBottom:"1px solid var(--border)"}}>
        <LinkBtn href={steamUrl} emoji="🎮" label="Steam"
          bg={isDark?"rgba(0,212,240,0.06)":"rgba(74,127,165,0.07)"}
          color="var(--accent)" border={isDark?"rgba(0,212,240,0.2)":"rgba(74,127,165,0.2)"}/>
        <LinkBtn href={hltbUrl}  emoji="⏱" label="HLTB"
          bg="var(--amber-bg)" color="var(--amber)" border="rgba(176,112,32,0.25)"/>
        <LinkBtn href={wikiUrl}  emoji="📖" label="PCGWiki"
          bg="var(--green-bg)" color="var(--green)" border="rgba(61,122,92,0.25)"/>
      </div>

      {/* Действия */}
      <div style={{padding:"0.7rem 1.1rem",display:"flex",flexDirection:"column",gap:"0.4rem"}}>
        {isPeek && hasSpun ? (
          <button onClick={onBackToWinner} style={{
            background:"none",border:"none",padding:"0.25rem 0",
            fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--accent)",
            cursor:"pointer",textAlign:"left",opacity:0.8,
          }}>
            ← вернуться к выпавшей
          </button>
        ) : !isPeek && onConfirm ? (
          <Btn onClick={onConfirm} color="green" style={{width:"100%",padding:"0.75rem",fontWeight:600}}>
            ✓ Подтверждаю
          </Btn>
        ) : null}
        {hasSpun && (
          <Btn onClick={onReroll} color="ghost" style={{width:"100%",padding:"0.65rem"}}
            disabled={rerolling}>
            {rerolling ? "Загружаем новый список…" : "↺ Крутить ещё раз"}
          </Btn>
        )}
      </div>
    </div>
  );
}

// ─── FreeWheelScreen — полноценная страница колеса без игрока ────────────────
function FreeWheelScreen({onBack, dark, settings}) {
  // Фильтры
  const [tags,       setTags]       = useState([]);   // все теги из БД
  const [genres,     setGenres]     = useState([]);   // все жанры
  const [selTags,    setSelTags]    = useState([]);   // выбранные теги (AND)
  const [selTagsOr,  setSelTagsOr]  = useState([]);   // выбранные теги (OR)
  const [selGenres,  setSelGenres]  = useState([]);
  const [yearMin,    setYearMin]    = useState("");
  const [yearMax,    setYearMax]    = useState("");
  const [reviewMin,  setReviewMin]  = useState("");
  const [hltbMin,    setHltbMin]    = useState("");
  const [hltbMax,    setHltbMax]    = useState("");
  const [tagSearch,  setTagSearch]  = useState("");

  // Колесо
  const [items,     setItems]     = useState([]);
  const [winner,    setWinner]    = useState(null);
  const [spinning,  setSpinning]  = useState(false);
  const [activeIdx, setActiveIdx] = useState(null);
  const [peekedItem,setPeekedItem]= useState(null);
  const [loading,   setLoading]   = useState(false);
  const [metaReady, setMetaReady] = useState(false);
  const [tagMode,   setTagMode]   = useState("and"); // "and" | "or"

  const centerRef   = useRef(null);
  const spinCtrlRef = useRef(null);
  const [svgSize, setSvgSize] = useState(480);

  // Загрузка метаданных
  useEffect(() => {
    Promise.all([
      api("GET", "/game/meta/tags").catch(()=>[]),
      api("GET", "/game/meta/genres").catch(()=>[]),
    ]).then(([t, g]) => {
      setTags(t);
      setGenres(g);
      setMetaReady(true);
    });
  }, []);

  // Размер колеса
  useEffect(() => {
    function measure() {
      if (!centerRef.current) return;
      const {width, height} = centerRef.current.getBoundingClientRect();
      setSvgSize(Math.min(width - 16, height - 32));
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  async function doRoll() {
    setLoading(true); setWinner(null); setPeekedItem(null);
    const cfg = { type: "auto" };
    if (selTags.length)    cfg.tags     = selTags;
    if (selTagsOr.length)  cfg.tags_or  = selTagsOr;
    if (selGenres.length)  cfg.genres   = selGenres;
    if (yearMin !== "")    cfg.year_min = parseInt(yearMin);
    if (yearMax !== "")    cfg.year_max = parseInt(yearMax);
    if (reviewMin !== "")  cfg.review_min = parseInt(reviewMin);
    if (hltbMin !== "")    cfg.hltb_min = parseFloat(hltbMin);
    if (hltbMax !== "")    cfg.hltb_max = parseFloat(hltbMax);

    try {
      const result = await api("POST", "/game/free_roll", {roll_config: cfg});
      const games = result.rolls?.[0]?.games || [];
      setItems(games);
    } catch(e) {
      setItems([]);
    }
    setLoading(false);
  }

  // Первый автоматический ролл при загрузке
  useEffect(() => { doRoll(); }, []);

  const BORDER = "1px solid var(--border)";
  const ACCS   = ['#4a90d9','#3aaa72','#d4880a','#8866cc','#2aaa9a','#cc7722','#6655bb','#3388cc','#bb4466','#33aa66','#cc3344'];

  const displayItem = peekedItem || winner;
  const isCurrentlyPeeking = !!peekedItem && !!winner && peekedItem !== winner;
  const hasSpun = !!winner;

  // Теги для отображения с поиском
  const filteredTags = tags.filter(t => t.toLowerCase().includes(tagSearch.toLowerCase())).slice(0, 80);

  function toggleTag(tag) {
    if (tagMode === "and") {
      setSelTags(prev => prev.includes(tag) ? prev.filter(t=>t!==tag) : [...prev, tag]);
      setSelTagsOr(prev => prev.filter(t=>t!==tag));
    } else {
      setSelTagsOr(prev => prev.includes(tag) ? prev.filter(t=>t!==tag) : [...prev, tag]);
      setSelTags(prev => prev.filter(t=>t!==tag));
    }
  }
  function tagState(tag) {
    if (selTags.includes(tag))    return "and";
    if (selTagsOr.includes(tag))  return "or";
    return null;
  }

  const FilterLabel = ({children}) => (
    <div style={{fontFamily:"var(--font-mono)",fontSize:"0.56rem",letterSpacing:"0.2em",
      color:"var(--text3)",textTransform:"uppercase",marginBottom:"0.45rem"}}>{children}</div>
  );

  const numStyle = {
    width:"72px", padding:"0.3rem 0.5rem",
    background:"var(--bg)", border:"1px solid var(--border2)",
    borderRadius:"var(--radius)", color:"var(--text)",
    fontFamily:"var(--font-mono)", fontSize:"0.82rem",
    textAlign:"center", outline:"none",
  };

  return (
    <div style={{height:"100vh",display:"grid",gridTemplateColumns:"260px 1fr 400px",overflow:"hidden",background:"var(--bg)"}}>

      {/* ── Левая панель: фильтры ──────────────────────────────────────── */}
      <div style={{display:"flex",flexDirection:"column",borderRight:BORDER,background:"var(--card)",overflow:"hidden"}}>
        <div style={{padding:"0.75rem 1rem",fontFamily:"var(--font-mono)",fontSize:"0.56rem",
          letterSpacing:"0.2em",color:"var(--text3)",textTransform:"uppercase",
          borderBottom:BORDER,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span>Фильтры</span>
          <button onClick={onBack} style={{background:"none",border:"none",color:"var(--text3)",
            fontSize:"0.75rem",cursor:"pointer",fontFamily:"var(--font-body)"}}>← Назад</button>
        </div>

        <div style={{overflowY:"auto",flex:1,padding:"1rem"}}>
          {/* Год */}
          <div style={{marginBottom:"1rem"}}>
            <FilterLabel>Год выпуска</FilterLabel>
            <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
              <input type="number" placeholder="от" value={yearMin}
                onChange={e=>setYearMin(e.target.value)} style={{...numStyle,width:"80px"}}
                onFocus={e=>e.target.style.borderColor="var(--accent)"}
                onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
              <span style={{color:"var(--text3)",fontSize:"0.8rem"}}>—</span>
              <input type="number" placeholder="до" value={yearMax}
                onChange={e=>setYearMax(e.target.value)} style={{...numStyle,width:"80px"}}
                onFocus={e=>e.target.style.borderColor="var(--accent)"}
                onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
            </div>
          </div>

          {/* Оценка */}
          <div style={{marginBottom:"1rem"}}>
            <FilterLabel>Оценка Steam (мин. %)</FilterLabel>
            <input type="number" placeholder="напр. 80" value={reviewMin}
              onChange={e=>setReviewMin(e.target.value)} style={numStyle}
              onFocus={e=>e.target.style.borderColor="var(--accent)"}
              onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
          </div>

          {/* HLTB */}
          <div style={{marginBottom:"1rem"}}>
            <FilterLabel>HLTB (часов)</FilterLabel>
            <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
              <input type="number" placeholder="от" value={hltbMin}
                onChange={e=>setHltbMin(e.target.value)} style={{...numStyle,width:"80px"}}
                onFocus={e=>e.target.style.borderColor="var(--accent)"}
                onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
              <span style={{color:"var(--text3)",fontSize:"0.8rem"}}>—</span>
              <input type="number" placeholder="до" value={hltbMax}
                onChange={e=>setHltbMax(e.target.value)} style={{...numStyle,width:"80px"}}
                onFocus={e=>e.target.style.borderColor="var(--accent)"}
                onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
            </div>
          </div>

          {/* Жанры */}
          {genres.length > 0 && (
            <div style={{marginBottom:"1rem"}}>
              <FilterLabel>Жанры</FilterLabel>
              <div style={{display:"flex",flexWrap:"wrap",gap:"0.3rem"}}>
                {genres.map(g => {
                  const on = selGenres.includes(g);
                  return (
                    <button key={g} onClick={()=>setSelGenres(prev=>on?prev.filter(x=>x!==g):[...prev,g])}
                      style={{padding:"0.2rem 0.55rem",borderRadius:"20px",border:"1px solid",fontSize:"0.72rem",
                        cursor:"pointer",transition:"all .15s",fontFamily:"var(--font-body)",
                        background: on?"var(--accent)":"transparent",
                        borderColor: on?"var(--accent)":"var(--border2)",
                        color: on?"var(--bg)":"var(--text2)"}}>
                      {g}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Теги */}
          {metaReady && (
            <div>
              <FilterLabel>Теги</FilterLabel>
              {/* AND / OR переключатель */}
              <div style={{display:"flex",gap:"0.3rem",marginBottom:"0.5rem"}}>
                {["and","or"].map(m=>(
                  <button key={m} onClick={()=>setTagMode(m)}
                    style={{padding:"0.2rem 0.65rem",borderRadius:"20px",fontSize:"0.68rem",cursor:"pointer",
                      border:"1px solid",fontFamily:"var(--font-mono)",transition:"all .15s",
                      background:tagMode===m?"var(--accent)":"transparent",
                      borderColor:tagMode===m?"var(--accent)":"var(--border2)",
                      color:tagMode===m?"var(--bg)":"var(--text3)"}}>
                    {m.toUpperCase()}
                  </button>
                ))}
                <span style={{fontSize:"0.62rem",color:"var(--text3)",alignSelf:"center",marginLeft:"0.2rem"}}>
                  {tagMode==="and"?"все обязательны":"хотя бы один"}
                </span>
              </div>
              <input placeholder="поиск тега…" value={tagSearch}
                onChange={e=>setTagSearch(e.target.value)}
                style={{width:"100%",padding:"0.35rem 0.6rem",marginBottom:"0.5rem",
                  background:"var(--bg)",border:"1px solid var(--border2)",
                  borderRadius:"var(--radius)",color:"var(--text)",fontSize:"0.78rem",outline:"none"}}
                onFocus={e=>e.target.style.borderColor="var(--accent)"}
                onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
              <div style={{display:"flex",flexWrap:"wrap",gap:"0.25rem",maxHeight:"200px",overflowY:"auto"}}>
                {filteredTags.map(tag => {
                  const st = tagState(tag);
                  return (
                    <button key={tag} onClick={()=>toggleTag(tag)}
                      style={{padding:"0.18rem 0.5rem",borderRadius:"20px",fontSize:"0.7rem",
                        cursor:"pointer",border:"1px solid",transition:"all .15s",fontFamily:"var(--font-body)",
                        background: st==="and"?"var(--accent)": st==="or"?"var(--green)":"transparent",
                        borderColor: st==="and"?"var(--accent)": st==="or"?"var(--green)":"var(--border)",
                        color: st?"var(--bg)":"var(--text2)"}}>
                      {tag}
                    </button>
                  );
                })}
              </div>
              {(selTags.length > 0 || selTagsOr.length > 0) && (
                <div style={{marginTop:"0.5rem",fontSize:"0.68rem",color:"var(--text3)",fontFamily:"var(--font-mono)"}}>
                  {selTags.length > 0 && <div>AND: {selTags.join(", ")}</div>}
                  {selTagsOr.length > 0 && <div>OR: {selTagsOr.join(", ")}</div>}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Кнопка применить */}
        <div style={{padding:"0.85rem 1rem",borderTop:BORDER,flexShrink:0}}>
          <Btn onClick={doRoll} disabled={loading} style={{width:"100%"}}>
            {loading ? "Загрузка…" : "🎲 Применить фильтры"}
          </Btn>
        </div>
      </div>

      {/* ── Центр: колесо ──────────────────────────────────────────────── */}
      <div ref={centerRef} style={{display:"flex",flexDirection:"column",alignItems:"center",
        justifyContent:"center",padding:"0.75rem 0.5rem",overflow:"hidden",gap:"0.5rem"}}>
        {loading ? (
          <div style={{width:"36px",height:"36px",border:"2px solid var(--border)",
            borderTop:"2px solid var(--accent)",borderRadius:"50%",animation:"spin .75s linear infinite"}}/>
        ) : items.length > 0 ? (
          <FortuneWheel
            items={items} onWinner={(item,isSpin)=>{setWinner(item);setSpinning(isSpin);setPeekedItem(null);}}
            onActiveIdx={setActiveIdx} svgSize={svgSize}
            spinCtrlRef={spinCtrlRef} spinDuration={settings?.spinDuration}/>
        ) : (
          <div style={{color:"var(--text3)",fontFamily:"var(--font-mono)",fontSize:"0.85rem",textAlign:"center"}}>
            Нет игр по выбранным фильтрам
          </div>
        )}
      </div>

      {/* ── Правая панель: список + результат ─────────────────────────── */}
      <div style={{display:"flex",flexDirection:"column",borderLeft:BORDER,background:"var(--card)",overflow:"hidden"}}>
        {/* Список игр */}
        <div style={{padding:"0.6rem 1rem",fontFamily:"var(--font-mono)",fontSize:"0.56rem",
          letterSpacing:"0.2em",color:"var(--text3)",textTransform:"uppercase",
          borderBottom:BORDER,flexShrink:0}}>
          В колесе — {items.length} игр
        </div>
        <div style={{overflowY:"auto",flex:"0 0 auto",maxHeight:"40%",borderBottom:BORDER}}>
          {items.map((item,i)=>{
            const isSpinActive = activeIdx===i;
            const isPeeked = peekedItem===item;
            const isHL = isSpinActive||isPeeked;
            const acc = ACCS[i%ACCS.length];
            return (
              <div key={i} onClick={()=>{if(!spinning)setPeekedItem(item===peekedItem?null:item);}}
                style={{display:"flex",alignItems:"center",gap:"0.6rem",padding:"0.5rem 1rem",
                  borderLeft:`2px solid ${isHL?acc:"transparent"}`,
                  borderBottom:i<items.length-1?BORDER:"none",
                  background:isHL?acc+'18':"transparent",cursor:spinning?"default":"pointer",transition:"all .15s"}}>
                <div style={{width:"5px",height:"5px",borderRadius:"50%",flexShrink:0,
                  background:isHL?acc:"var(--text3)",boxShadow:isHL?`0 0 5px ${acc}`:"none",transition:"all .3s"}}/>
                <div style={{fontSize:"0.76rem",color:isHL?acc:"var(--text2)",fontWeight:isHL?500:400,
                  whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",transition:"color .2s"}}>
                  {item.name}
                </div>
              </div>
            );
          })}
        </div>

        {/* Результат / кнопка */}
        <div style={{flex:1,overflowY:"auto",padding:"1rem"}}>
          {displayItem ? (
            <WinnerCard
              winner={displayItem}
              isPeek={isCurrentlyPeeking||(!winner&&!!peekedItem)}
              onConfirm={winner?()=>{setWinner(null);setPeekedItem(null);}:null}
              onReroll={async()=>{setWinner(null);setPeekedItem(null);await doRoll();}}
              rerolling={loading}
              onBackToWinner={isCurrentlyPeeking?()=>setPeekedItem(null):null}
              hasSpun={hasSpun}
              confirmLabel="✓ Отмечено"
            />
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:"0.5rem"}}>
              <div style={{fontFamily:"var(--font-mono)",fontSize:"0.56rem",letterSpacing:"0.2em",
                color:"var(--text3)",textTransform:"uppercase",marginBottom:"0.35rem"}}>Действие</div>
              <div style={{fontFamily:"var(--font-mono)",fontSize:"0.7rem",color:"var(--text3)",
                marginBottom:"0.5rem",lineHeight:1.6}}>
                {spinning
                  ? <span style={{animation:"softPulse 0.8s ease infinite",display:"inline-block",color:"var(--accent)"}}>Выбираем…</span>
                  : "Зажми кнопку и отпусти"}
              </div>
              <SpinButton spinCtrlRef={spinCtrlRef} spinning={spinning}/>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── MainMenu ─────────────────────────────────────────────────────────────────
function MainMenu({onPlay, onStats, onWheel, dark, toggleTheme, settings, updateSettings}) {
  const [name, setName]       = useState("");
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  useEffect(()=>{api("GET","/players/").then(setPlayers).catch(()=>{});},[]);
  async function handleStart() {
    if (!name.trim()) return;
    setLoading(true); setError("");
    try { const p = await api("POST","/players/start",{player_name:name.trim()}); onPlay(p); }
    catch(e) { setError(e.message); }
    finally { setLoading(false); }
  }
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",animation:"fadeUp .5s ease"}}>
      <div style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)"}}>
        <div className="wrap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 2rem"}}>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600,color:dark?"var(--accent)":"var(--text)",animation:dark?"glowText 3s ease-in-out infinite":"none"}}>PGG</div>
          <div style={{display:"flex",gap:"0.5rem"}}>
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings}/>
            <ThemeBtn dark={dark} toggle={toggleTheme}/>
          </div>
        </div>
      </div>

      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"2rem"}}>
        <div style={{width:"100%",maxWidth:"380px",display:"flex",flexDirection:"column",gap:"1.25rem"}}>
          <div style={{textAlign:"center",marginBottom:"0.5rem"}}>
            <div style={{fontFamily:"var(--font-head)",fontSize:"3.5rem",fontWeight:700,color:dark?"var(--accent)":"var(--text)",lineHeight:1}}>PGG</div>
            <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.35em",marginTop:"0.4rem"}}>POVSTANCI GOVNA GAUNTLET</div>
          </div>
          <input value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&handleStart()}
            placeholder="Введи своё имя"
            style={{padding:"0.9rem 1rem",background:"var(--card)",border:"1px solid var(--border2)",borderRadius:"var(--radius)",color:"var(--text)",fontSize:"1rem",outline:"none",boxShadow:"var(--shadow)",transition:"border-color .2s"}}
            onFocus={e=>{e.target.style.borderColor="var(--accent)";e.target.style.boxShadow="0 0 0 3px rgba(74,127,165,0.15)"}}
            onBlur={e =>{e.target.style.borderColor="var(--border2)";e.target.style.boxShadow="var(--shadow)"}} />
          <Btn onClick={handleStart} disabled={loading||!name.trim()} style={{width:"100%",padding:"0.9rem"}}>
            {loading?"Загрузка…":"Начать / Продолжить"}
          </Btn>
          {error && <div style={{color:"var(--accent2)",fontFamily:"var(--font-mono)",fontSize:"0.78rem",textAlign:"center"}}>{error}</div>}
          {players.length>0 && (
            <div>
              <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.2em",marginBottom:"0.6rem"}}>ИГРОКИ СЕССИИ</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:"0.4rem"}}>
                {players.map(p=>(
                  <button key={p} onClick={()=>setName(p)}
                    style={{padding:"0.35rem 0.85rem",background:"var(--card)",border:"1px solid var(--border)",borderRadius:"20px",color:"var(--text2)",fontSize:"0.83rem",transition:"all .15s"}}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor="var(--accent)";e.currentTarget.style.color="var(--accent)"}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor="var(--border)";e.currentTarget.style.color="var(--text2)"}}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div style={{display:"flex",gap:"0.6rem"}}>
            <Btn onClick={onStats} color="ghost" style={{flex:1}}>Статистика</Btn>
            <Btn onClick={onWheel} color="ghostBlue" style={{flex:1}}>🎡 Колесо</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── GameBoard ────────────────────────────────────────────────────────────────
function GameBoard({player:init, onBack, dark, toggleTheme, settings, updateSettings}) {
  const [player, setPlayer]     = useState(init);
  const [selected, setSelected] = useState(null);
  const [phase, setPhase]       = useState("board");
  const [rollResult, setRollResult] = useState(null);
  const [pendingReview, setPendingReview] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [toast, setToast]       = useState("");
  const [modal, setModal]       = useState(null);
  const infoCache               = useRef({});
  const SQ = dark ? SQ_DARK : SQ_LIGHT;

  const showToast = msg=>{setToast(msg);setTimeout(()=>setToast(""),2500)};
  const sq = selected ? player.field[selected.row][selected.col] : null;

  useEffect(()=>{
    player.field.forEach((row,ri)=>row.forEach((s,ci)=>{
      if (s.status==="closed") return;
      const key=`${ri}_${ci}`;
      if (!infoCache.current[key])
        api("GET",`/game/${player.name}/square_info?row=${ri}&col=${ci}`)
          .then(d=>{infoCache.current[key]=d}).catch(()=>{});
    }));
  },[player.name]);

  function handleSelect(row,col) {
    const s=player.field[row][col];
    if (["available","opened","in_progress","cleared","dropped"].includes(s.status))
      { setSelected({row,col}); setError(""); }
  }

  async function handleOpen() {
    setLoading(true); setError("");
    try {
      const p=await api("POST",`/game/${player.name}/open`,{row:selected.row,col:selected.col});
      setPlayer(p);
      const key=`${selected.row}_${selected.col}`;
      if (!infoCache.current[key])
        api("GET",`/game/${player.name}/square_info?row=${selected.row}&col=${selected.col}`)
          .then(d=>{infoCache.current[key]=d}).catch(()=>{});
    } catch(e){setError(e.message);}
    finally{setLoading(false);}
  }

  async function handleRoll() {
    setLoading(true); setError("");
    try{const r=await api("POST",`/game/${player.name}/roll`,{row:selected.row,col:selected.col});setRollResult(r);setPhase("roll");}
    catch(e){setError(e.message);}finally{setLoading(false);}
  }

  async function handleActivate(game) {
    setLoading(true); setError("");
    try {
      const g=game.isName?{name:game.name}:game;
      const p=await api("POST",`/game/${player.name}/activate`,{row:selected.row,col:selected.col,game:g});
      setPlayer(p);setPhase("board");setRollResult(null);showToast(`▶ ${g.name}`);
    } catch(e){setError(e.message);}finally{setLoading(false);}
  }

  function openRerollModal() {
    setModal({action:"reroll",gameName:sq?.current_game?.name||"",
      onConfirm:(review)=>{ setPendingReview(review); setModal(null); doRollForReroll(); }});
  }
  async function doRollForReroll() {
    setLoading(true); setError("");
    try{const r=await api("POST",`/game/${player.name}/roll`,{row:selected.row,col:selected.col});setRollResult(r);setPhase("reroll_pick");}
    catch(e){setError(e.message);}finally{setLoading(false);}
  }
  async function handleRerollPick(game) {
    setLoading(true); setError("");
    try {
      const g=game.isName?{name:game.name}:game;
      const p=await api("POST",`/game/${player.name}/reroll`,{row:selected.row,col:selected.col,new_game:g,review:pendingReview});
      setPlayer(p);setPhase("board");setRollResult(null);setPendingReview("");showToast(`↺ ${g.name}`);
    } catch(e){setError(e.message);}finally{setLoading(false);}
  }

  function openDropModal() {
    setModal({action:"drop",gameName:sq?.current_game?.name||"",
      onConfirm:async(review)=>{
        setLoading(true);setError("");
        try{const p=await api("POST",`/game/${player.name}/drop`,{row:selected.row,col:selected.col,review});setPlayer(p);setModal(null);setSelected(null);showToast("✗ Брошено, +3 токена");}
        catch(e){setError(e.message);setModal(null);}finally{setLoading(false);}
      }});
  }
  function openCompleteModal() {
    setModal({action:"completed",gameName:sq?.current_game?.name||"",
      onConfirm:async(review)=>{
        setLoading(true);setError("");
        try{const p=await api("POST",`/game/${player.name}/close`,{row:selected.row,col:selected.col,reason:"completed",review});setPlayer(p);setModal(null);setSelected(null);showToast("✓ Пройдено! +3 токена");}
        catch(e){setError(e.message);setModal(null);}finally{setLoading(false);}
      }});
  }

  async function fetchNewRoll(callback) {
    setLoading(true); setError("");
    try {
      const r = await api("POST", `/game/${player.name}/roll`, {row: selected.row, col: selected.col});
      callback(r);
    } catch(e) { setError(e.message); }
    finally { setLoading(false); }
  }

  if (phase==="roll"||phase==="reroll_pick") return (
    <WheelScreen result={rollResult} selected={selected} player={player} SQ={SQ}
      isRerollPick={phase==="reroll_pick"}
      onActivate={phase==="reroll_pick"?handleRerollPick:handleActivate}
      onBack={()=>{setPhase("board");setRollResult(null);}}
      onFetchNewRoll={fetchNewRoll}
      loading={loading} error={error} dark={dark}
      spinDuration={settings.spinDuration}/>
  );

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",animation:"fadeUp .4s ease"}}>
      <div style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)"}}>
        <div className="wrap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 2rem"}}>
          <button onClick={onBack} style={{background:"none",border:"none",color:"var(--text2)",fontSize:"0.88rem"}}>← Меню</button>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600,color:dark?"var(--accent)":"var(--text)"}}>{player.name}</div>
          <div style={{display:"flex",alignItems:"center",gap:"0.75rem"}}>
            <div style={{fontFamily:"var(--font-mono)",fontSize:"0.8rem",color:"var(--amber)",background:"var(--amber-bg)",padding:"0.3rem 0.75rem",borderRadius:"20px"}}>◆ {player.tokens}</div>
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings}/>
            <ThemeBtn dark={dark} toggle={toggleTheme}/>
          </div>
        </div>
      </div>

      <div style={{flex:1,overflowY:"auto"}}>
        <div className="wrap" style={{padding:"1.5rem 2rem",display:"flex",gap:"2rem",alignItems:"flex-start"}}>
          {/* Field */}
          <div style={{flex:"0 0 auto"}}>
            {player.victory && (
              <div style={{marginBottom:"1rem",padding:"0.7rem 1rem",background:"var(--green-bg)",border:"1px solid var(--green)",borderRadius:"var(--radius)",fontFamily:"var(--font-head)",fontSize:"1rem",color:"var(--green)",fontWeight:600,textAlign:"center"}}>
                🎉 Бинго! Победа!
              </div>
            )}
            <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:"8px",width:"min(480px,52vw)"}}>
              {player.field.map((row,ri)=>row.map((s,ci)=>{
                const isSel=selected?.row===ri&&selected?.col===ci;
                const pal=SQ[s.status]||SQ.closed;
                const clickable=["available","opened","in_progress","cleared","dropped"].includes(s.status);
                const gname=s.status==="in_progress"&&s.current_game?.name;
                return (
                  <div key={`${ri}-${ci}`} onClick={()=>handleSelect(ri,ci)}
                    title={gname||infoCache.current[`${ri}_${ci}`]?.name||""}
                    style={{aspectRatio:"1",background:pal.bg,border:`2px solid ${isSel?"var(--accent)":pal.border}`,borderRadius:"8px",cursor:clickable?"pointer":"default",display:"flex",alignItems:"center",justifyContent:"center",padding:"4px",transition:"all .15s",boxShadow:isSel?"0 0 0 3px rgba(74,127,165,0.2)":"none",position:"relative",overflow:"hidden"}}
                    onMouseEnter={e=>{if(clickable)e.currentTarget.style.filter="brightness(0.93)"}}
                    onMouseLeave={e=>e.currentTarget.style.filter=""}>
                    {gname&&<div style={{fontFamily:"var(--font-mono)",fontSize:"9px",color:"var(--amber)",textAlign:"center",lineHeight:1.3,wordBreak:"break-word",padding:"2px"}}>{gname.substring(0,18)}</div>}
                    {s.status==="cleared"   &&<div style={{color:"var(--green)",fontSize:"1rem",fontWeight:700}}>✓</div>}
                    {s.status==="dropped"   &&<div style={{color:"var(--accent2)",fontSize:"1rem",fontWeight:700}}>✗</div>}
                    {s.status==="available" &&<div style={{width:"6px",height:"6px",borderRadius:"50%",background:pal.dot}}/>}
                    {s.status==="opened"    &&<div style={{width:"6px",height:"6px",borderRadius:"50%",background:pal.dot}}/>}
                    {s.status==="closed"    &&<div style={{width:"4px",height:"4px",borderRadius:"50%",background:pal.dot}}/>}
                  </div>
                );
              }))}
            </div>
            <div style={{marginTop:"1rem",display:"grid",gridTemplateColumns:"1fr 1fr",gap:"0.4rem 1rem"}}>
              {Object.entries(STATUS_LABEL).map(([s,l])=>(
                <div key={s} style={{display:"flex",alignItems:"center",gap:"0.5rem"}}>
                  <div style={{width:"10px",height:"10px",borderRadius:"2px",background:SQ[s]?.bg,border:`1.5px solid ${SQ[s]?.border}`,flexShrink:0}}/>
                  <span style={{fontFamily:"var(--font-mono)",fontSize:"0.68rem",color:"var(--text2)"}}>{l}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:"0.75rem"}}>
            {error&&<div style={{padding:"0.65rem 0.85rem",background:"var(--red-bg)",border:"1px solid var(--accent2)",borderRadius:"var(--radius)",fontFamily:"var(--font-mono)",fontSize:"0.75rem",color:"var(--accent2)"}}>{error}</div>}
            {sq ? (
              <div style={{display:"flex",flexDirection:"column",gap:"0.65rem",animation:"fadeUp .2s ease"}}>
                {!["cleared","dropped"].includes(sq.status) && (
                  <div style={{display:"inline-flex",alignItems:"center",gap:"0.4rem"}}>
                    <div style={{width:"8px",height:"8px",borderRadius:"50%",background:SQ[sq.status]?.dot,flexShrink:0}}/>
                    <span style={{fontFamily:"var(--font-mono)",fontSize:"0.7rem",color:"var(--text2)"}}>{STATUS_LABEL[sq.status]}</span>
                  </div>
                )}
                {sq.status==="available"&&(
                  <div style={{display:"flex",flexDirection:"column",gap:"0.5rem"}}>
                    <p style={{fontSize:"0.85rem",color:"var(--text2)",lineHeight:1.6}}>Открой клетку чтобы увидеть условие.</p>
                    <Btn onClick={handleOpen} disabled={loading||player.tokens<=0} color="green" style={{width:"100%"}}>
                      Открыть {player.tokens>0?"(−1 токен)":"(нет токенов)"}
                    </Btn>
                  </div>
                )}
                {sq.status==="opened"&&(
                  <div style={{display:"flex",flexDirection:"column",gap:"0.65rem"}}>
                    <div style={{padding:"0.85rem",background:"var(--card)",border:"1px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow)"}}>
                      {infoCache.current[`${sq.row}_${sq.column}`] ? (
                        <div style={{display:"flex",flexDirection:"column",gap:"0.4rem"}}>
                          {infoCache.current[`${sq.row}_${sq.column}`].name&&<div style={{fontFamily:"var(--font-head)",fontSize:"1rem",fontWeight:600,lineHeight:1.3}}>{infoCache.current[`${sq.row}_${sq.column}`].name}</div>}
                          {infoCache.current[`${sq.row}_${sq.column}`].condition&&<div style={{fontFamily:"var(--font-mono)",fontSize:"0.72rem",color:"var(--text2)",lineHeight:1.75,whiteSpace:"pre-wrap"}}>{infoCache.current[`${sq.row}_${sq.column}`].condition}</div>}
                        </div>
                      ) : <div style={{fontFamily:"var(--font-mono)",fontSize:"0.75rem",color:"var(--text3)",animation:"softPulse 1.5s ease infinite"}}>загрузка…</div>}
                    </div>
                    <Btn onClick={handleRoll} disabled={loading} style={{width:"100%"}}>▶ Роллить</Btn>
                  </div>
                )}
                {sq.status==="in_progress"&&(
                  <div style={{display:"flex",flexDirection:"column",gap:"0.65rem"}}>
                    {sq.current_game&&(
                      <div style={{padding:"0.85rem",background:"var(--card)",border:"1px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow)"}}>
                        {sq.current_game.header_image&&<img src={sq.current_game.header_image} alt="" style={{width:"100%",borderRadius:"6px",marginBottom:"0.6rem"}}/>}
                        <div style={{fontFamily:"var(--font-head)",fontSize:"0.95rem",fontWeight:600,lineHeight:1.3}}>{sq.current_game.name}</div>
                        <div style={{display:"flex",gap:"0.75rem",marginTop:"0.4rem",flexWrap:"wrap"}}>
                          {sq.current_game.review_percent&&<span style={{fontFamily:"var(--font-mono)",fontSize:"0.68rem",color:"var(--green)"}}>★ {sq.current_game.review_percent}%</span>}
                          {sq.current_game.release_year  &&<span style={{fontFamily:"var(--font-mono)",fontSize:"0.68rem",color:"var(--text3)"}}>{sq.current_game.release_year}</span>}
                          {sq.current_game.hltb_main     &&<span style={{fontFamily:"var(--font-mono)",fontSize:"0.68rem",color:"var(--amber)"}}>⏱ {sq.current_game.hltb_main}ч</span>}
                        </div>
                      </div>
                    )}
                    <div style={{display:"flex",flexDirection:"column",gap:"0.45rem"}}>
                      <Btn onClick={openRerollModal}   disabled={loading} color="ghostBlue"  style={{width:"100%"}}>↺ Реролл</Btn>
                      <Btn onClick={openDropModal}     disabled={loading} color="ghostRed"   style={{width:"100%"}}>✗ Дроп</Btn>
                      <Btn onClick={openCompleteModal} disabled={loading} color="ghostGreen" style={{width:"100%"}}>✓ Пройдено</Btn>
                    </div>
                  </div>
                )}
                {(sq.status==="cleared"||sq.status==="dropped")&&(
                  <SquareHistory playerName={player.name} sq={sq} infoCache={infoCache}/>
                )}
              </div>
            ) : (
              <div style={{color:"var(--text3)",fontSize:"0.85rem",lineHeight:2.2}}>
                <div>🟢 Зелёная — нажми, потом «Открыть»</div>
                <div>🔵 Синяя — готова к роллу</div>
                <div>🟡 Жёлтая — игра в процессе</div>
                <div>✓ Зелёная / ✗ Красная — история клетки</div>
              </div>
            )}
          </div>
        </div>
      </div>
      <Toast msg={toast}/>
      {modal&&<ReviewModal action={modal.action} gameName={modal.gameName} onConfirm={modal.onConfirm} onCancel={()=>setModal(null)} loading={loading}/>}
    </div>
  );
}

// ─── WheelScreen — трёхколоночный layout ─────────────────────────────────────

function WheelScreen({result, selected, player, onActivate, onBack, isRerollPick, loading, error, dark, SQ, spinDuration, onFetchNewRoll}) {
  const [rollIdx,    setRollIdx]    = useState(0);
  const [winner,     setWinner]     = useState(null);
  const [spinning,   setSpinning]   = useState(false);
  const [activeIdx,  setActiveIdx]  = useState(null);
  const [peekedItem, setPeekedItem] = useState(null);
  const [rerolling,  setRerolling]  = useState(false);
  const centerRef   = useRef(null);
  const spinCtrlRef = useRef(null);
  const [svgSize, setSvgSize] = useState(480);

  const currentRoll = result.rolls[rollIdx];
  // Бэкенд уже отфильтровал (release_year), перемешал и применил защиту от неудач.
  // Для list-пресетов (game_names) — простые строки без метаданных.
  const rawItems = currentRoll?.game_names?.length > 0
    ? currentRoll.game_names.map(n => ({name: n, isName: true}))
    : (currentRoll?.games || []);

  const [items, setItems] = useState(rawItems);

  // При смене ролла — обновляем список
  useEffect(() => {
    const base = currentRoll?.game_names?.length > 0
      ? currentRoll.game_names.map(n => ({name: n, isName: true}))
      : (currentRoll?.games || []);
    setItems(base);
    setWinner(null);
    setPeekedItem(null);
  }, [rollIdx]);

  // При «Крутить ещё раз» — новый запрос к бэку, свежий список с новым рандомом
  async function handleReroll() {
    setWinner(null);
    setPeekedItem(null);
    if (!onFetchNewRoll) return;
    setRerolling(true);
    onFetchNewRoll(newResult => {
      const newRoll = newResult.rolls?.[rollIdx] ?? newResult.rolls?.[0];
      if (!newRoll) { setRerolling(false); return; }
      const base = newRoll.game_names?.length > 0
        ? newRoll.game_names.map(n => ({name: n, isName: true}))
        : (newRoll.games || []);
      setItems(base);
      setRerolling(false);
    });
  }

  // Размер колеса
  useEffect(() => {
    function measure() {
      if (!centerRef.current) return;
      const {width, height} = centerRef.current.getBoundingClientRect();
      setSvgSize(Math.min(width - 16, height - 32));
    }
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  function handleWinner(item, isSpinning) {
    setSpinning(isSpinning);
    setWinner(item);
    setPeekedItem(null);
  }

  if (result.type==="preset_manual") return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:"2rem"}}>
      <div className="wrap" style={{display:"flex",flexDirection:"column",gap:"1.5rem",alignItems:"center"}}>
        <div style={{fontFamily:"var(--font-mono)",fontSize:"0.65rem",color:"var(--text3)",letterSpacing:"0.3em"}}>ИНСТРУКЦИЯ ПО ПРЕСЕТУ</div>
        <div style={{padding:"1.75rem",background:"var(--card)",border:"1px solid var(--border)",borderRadius:"var(--radius)",fontSize:"1rem",lineHeight:1.9,boxShadow:"var(--shadow-md)",width:"100%"}}>
          {result.rolls[0].note}
        </div>
        <Btn onClick={onBack} color="ghost" style={{padding:"0.75rem 2rem"}}>← Назад</Btn>
      </div>
    </div>
  );

  if (items.length===0) return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{textAlign:"center",color:"var(--text3)"}}>
        <div style={{marginBottom:"1rem"}}>Нет игр для ролла</div>
        <Btn onClick={onBack} color="ghost">← Назад</Btn>
      </div>
    </div>
  );

  const PANEL_W = "200px";
  const RIGHT_W = "420px";
  const BORDER  = "1px solid var(--border)";
  const ACCS    = ['#4a90d9','#3aaa72','#d4880a','#8866cc','#2aaa9a','#cc7722','#6655bb','#3388cc','#bb4466','#33aa66','#cc3344'];

  // peekedItem = игра из левой панели для просмотра
  // winner = выпавшая игра из колеса
  // Показываем peeked поверх winner, но winner не теряем
  const displayItem = peekedItem || winner;
  // isPeeking только если смотрим на ДРУГУЮ игру, не на победителя
  const isCurrentlyPeeking = !!peekedItem && !!winner && peekedItem !== winner;

  return (
    <div style={{height:"100vh",display:"grid",gridTemplateColumns:`${PANEL_W} 1fr ${RIGHT_W}`,overflow:"hidden",background:"var(--bg)"}}>

      {/* ── Левая панель: список игр ─────────────────────────────────────── */}
      <div style={{display:"flex",flexDirection:"column",borderRight:BORDER,background:"var(--card)",overflow:"hidden"}}>
        <div style={{padding:"0.75rem 1rem",fontFamily:"var(--font-mono)",fontSize:"0.56rem",letterSpacing:"0.2em",
          color:"var(--text3)",textTransform:"uppercase",borderBottom:BORDER,flexShrink:0}}>
          Список игр
        </div>
        <div style={{overflowY:"auto",flex:1}}>
          {items.map((item, i) => {
            const isSpinActive = activeIdx === i;
            const isPeeked = peekedItem === item && !winner;
            const isHighlighted = isSpinActive || isPeeked;
            const acc = ACCS[i % ACCS.length];
            return (
              <div key={i}
                onClick={() => { if (!spinning) setPeekedItem(item === peekedItem ? null : item); }}
                style={{
                  display:"flex",alignItems:"center",gap:"0.65rem",padding:"0.6rem 1rem",
                  borderLeft:`2px solid ${isHighlighted ? acc : "transparent"}`,
                  borderBottom: i < items.length-1 ? BORDER : "none",
                  background: isHighlighted ? acc+'18' : "transparent",
                  transition:"all .15s",
                  cursor: spinning ? "default" : "pointer",
                }}
                onMouseEnter={e => { if(!isHighlighted && !spinning) e.currentTarget.style.background="var(--bg2)"; }}
                onMouseLeave={e => { if(!isHighlighted) e.currentTarget.style.background="transparent"; }}
              >
                <div style={{width:"6px",height:"6px",borderRadius:"50%",flexShrink:0,
                  background: isHighlighted ? acc : "var(--text3)",
                  boxShadow: isHighlighted ? `0 0 6px ${acc}` : "none",
                  transition:"all .3s"}}/>
                <div style={{
                  fontSize:"0.78rem",
                  color: isHighlighted ? acc : "var(--text2)",
                  fontWeight: isHighlighted ? 500 : 400,
                  whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",
                  transition:"color .2s",
                }}>
                  {item.name}
                </div>
              </div>
            );
          })}
        </div>
        {/* Мульти-ролл навигация */}
        {result.rolls.length > 1 && (
          <div style={{padding:"0.75rem 1rem",borderTop:BORDER,display:"flex",gap:"0.4rem",alignItems:"center",flexShrink:0}}>
            <span style={{fontFamily:"var(--font-mono)",fontSize:"0.58rem",color:"var(--text3)",letterSpacing:"0.12em",flex:1}}>РОЛЛ</span>
            {result.rolls.map((_, i) => (
              <button key={i} onClick={() => { setRollIdx(i); setWinner(null); setPeekedItem(null); }}
                style={{width:"22px",height:"5px",borderRadius:"3px",border:"none",
                  background: i===rollIdx ? "var(--accent)" : "var(--border2)",
                  cursor:"pointer",transition:"background .2s"}}/>
            ))}
          </div>
        )}
        <div style={{padding:"0.75rem 1rem",borderTop:BORDER,flexShrink:0}}>
          <button onClick={onBack} style={{background:"none",border:"none",color:"var(--text3)",fontSize:"0.82rem",
            cursor:"pointer",padding:0,fontFamily:"var(--font-body)"}}>← Назад</button>
        </div>
      </div>

      {/* ── Центр: колесо ──────────────────────────────────────────────────── */}
      <div ref={centerRef} style={{display:"flex",alignItems:"center",justifyContent:"center",
        padding:"1rem 0.5rem",overflow:"hidden"}}>
        {svgSize > 80 && (
          <FortuneWheel
            items={items}
            onWinner={handleWinner}
            onActiveIdx={setActiveIdx}
            svgSize={svgSize}
            spinCtrlRef={spinCtrlRef}
            spinDuration={spinDuration}
          />
        )}
      </div>

      {/* ── Правая панель ──────────────────────────────────────────────────── */}
      <div style={{display:"flex",flexDirection:"column",borderLeft:BORDER,background:"var(--card)",overflow:"hidden"}}>
        <div style={{flex:1,overflowY:"auto",padding:"1.25rem",display:"flex",flexDirection:"column",gap:"1rem"}}>

          {currentRoll.note && (
            <div style={{padding:"0.6rem 0.8rem",background:"var(--bg2)",border:BORDER,
              borderRadius:"var(--radius)",fontFamily:"var(--font-mono)",fontSize:"0.67rem",
              color:"var(--text2)",lineHeight:1.7,flexShrink:0}}>
              {currentRoll.note}
            </div>
          )}

          {displayItem ? (
            <WinnerCard
              winner={displayItem}
              isPeek={isCurrentlyPeeking || (!winner && !!peekedItem)}
              onConfirm={winner ? () => onActivate(winner) : null}
              onReroll={handleReroll}
              rerolling={rerolling}
              onBackToWinner={isCurrentlyPeeking ? () => setPeekedItem(null) : null}
              hasSpun={!!winner}
            />
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:"0.4rem"}}>
              <div style={{fontFamily:"var(--font-mono)",fontSize:"0.56rem",letterSpacing:"0.2em",
                color:"var(--text3)",textTransform:"uppercase",marginBottom:"0.35rem"}}>
                Действие
              </div>
              <div style={{fontFamily:"var(--font-mono)",fontSize:"0.7rem",color:"var(--text3)",
                marginBottom:"0.5rem",lineHeight:1.6}}>
                {spinning
                  ? <span style={{animation:"softPulse 0.8s ease infinite",display:"inline-block",color:"var(--accent)"}}>Выбираем…</span>
                  : "Зажми кнопку и отпусти — чем дольше держишь, тем быстрее крутится"}
              </div>
              <SpinButton spinCtrlRef={spinCtrlRef} spinning={spinning}/>
            </div>
          )}

          {error && <div style={{color:"var(--accent2)",fontFamily:"var(--font-mono)",fontSize:"0.75rem"}}>{error}</div>}
        </div>
      </div>
    </div>
  );
}

// ─── StatsScreen ──────────────────────────────────────────────────────────────
function StatsScreen({onBack, dark, toggleTheme, settings, updateSettings}) {
  const [stats,setStats]   = useState([]);
  const [loading,setLoading] = useState(true);
  const [sel,setSel]       = useState(null);
  // Лок клетки на карте
  const [hovCell,setHovCell]   = useState(null); // {ri,ci}
  const [lockedCell,setLockedCell] = useState(null); // {ri,ci} | null
  const interactive_statuses = ["in_progress", "dropped", "opened", "cleared"];
  // all_square_info кэш
  const infoCache = useRef({});

  useEffect(()=>{api("GET","/stats/").then(s=>{setStats(s);if(s.length)setSel(0);setLoading(false);}).catch(()=>setLoading(false));}, []);

  // Загружаем square info при выборе игрока
  useEffect(()=>{
    if (sel===null) return;
    const pName = stats[sel]?.name;
    if (!pName) return;
    api("GET",`/game/${pName}/all_square_info`)
      .then(items=>{items.forEach(({row,col,name,condition})=>{infoCache.current[`${row}_${col}`]={name,condition};});})
      .catch(()=>{});
  },[sel]);

  if (loading) return <Loader/>;
  const p=sel!=null?stats[sel]:null;
  const sIcon  =s=>s==="completed"?"✓":s==="dropped"?"✗":s===""?"▶":"↺";
  const sColor =s=>s==="completed"?"var(--green)":s==="dropped"?"var(--accent2)":s===""?"var(--accent)":"var(--amber)";
  const sBg    =s=>s==="completed"?"var(--green-bg)":s==="dropped"?"var(--red-bg)":s===""?"var(--blue-bg)":"var(--amber-bg)";

  // Активная клетка = lockedCell ?? hovCell
  const activeCell = lockedCell || hovCell;
  const activeCellInfo = activeCell ? infoCache.current[`${activeCell.ri}_${activeCell.ci}`] : null;

  // Фильтруем записи по square_key если есть лок
  const filteredRecords = lockedCell && p?.records
    ? p.records.filter(r => r.square_key === `${lockedCell.ri},${lockedCell.ci}`)
    : p?.records || [];

  function handleCellClick(ri, ci, status) {
    if (!interactive_statuses.includes(status)) return;
    if (lockedCell?.ri===ri && lockedCell?.ci===ci) {
      setLockedCell(null); // снимаем лок
    } else {
      setLockedCell({ri,ci});
    }
  }

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",animation:"fadeUp .4s ease"}}>
      <div style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)"}}>
        <div className="wrap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 2rem"}}>
          <div style={{display:"flex",alignItems:"center",gap:"1rem"}}>
            <button onClick={onBack} style={{background:"none",border:"none",color:"var(--text2)",fontSize:"0.88rem"}}>← Меню</button>
            <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600}}>Статистика</div>
          </div>
          <div style={{display:"flex",gap:"0.5rem"}}>
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings}/>
            <ThemeBtn dark={dark} toggle={toggleTheme}/>
          </div>
        </div>
      </div>
      <div style={{flex:1,overflowY:"auto"}}>
        <div className="wrap" style={{padding:"1.5rem 2rem",display:"flex",gap:"1.5rem",alignItems:"flex-start"}}>
          {/* Players */}
          <div style={{flex:"0 0 160px",display:"flex",flexDirection:"column",gap:"0.25rem"}}>
            {stats.map((s,i)=>(
              <button key={s.name} onClick={()=>{setSel(i);setLockedCell(null);setHovCell(null);}}
                style={{width:"100%",padding:"0.65rem 0.9rem",background:sel===i?"var(--blue-bg)":"transparent",border:"none",borderLeft:`3px solid ${sel===i?"var(--accent)":"transparent"}`,borderRadius:`0 var(--radius) var(--radius) 0`,color:sel===i?"var(--accent)":"var(--text2)",fontSize:"0.9rem",textAlign:"left",cursor:"pointer",transition:"all .15s"}}>
                {s.name}
                <div style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--text3)",marginTop:"0.15rem"}}>
                  ✓{s.completed} ✗{s.dropped} ↺{s.rerolled}
                  {s.in_progress?.length>0&&<span style={{color:"var(--accent)"}}> ▶{s.in_progress.length}</span>}
                </div>
              </button>
            ))}
          </div>

          {/* Detail */}
          <div style={{flex:1,minWidth:0,display:"flex",flexDirection:"column",gap:"1.25rem"}}>
            {p ? (
              <>
                {/* Мини-карта с ховером и локом */}
                {p.field && (
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"0.5rem"}}>
                      <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.2em"}}>ПОЛЕ</div>
                      {lockedCell && (
                        <button onClick={()=>setLockedCell(null)}
                          style={{padding:"0.15rem 0.5rem",background:"var(--blue-bg)",border:"1px solid var(--accent)",borderRadius:"12px",fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--accent)",cursor:"pointer"}}>
                          ✕ сброс фильтра
                        </button>
                      )}
                    </div>
                    <div style={{display:"flex",gap:"1rem",alignItems:"flex-start",flexWrap:"wrap"}}>
                      {/* Карта */}
                      <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:"4px",width:"min(240px,100%)"}}>
                        {p.field.map((row,ri)=>row.map((s,ci)=>{
                          const SQ_MINI = {
                            closed:      {bg:"#e8e2d8",border:"#cfc7b8"},
                            dropped:     {bg:"#f0d0c8",border:"#d09080"},
                            available:   {bg:"#d8eed0",border:"#80c090"},
                            opened:      {bg:"#cce0f4",border:"#70a8d8"},
                            in_progress: {bg:"#f4e8c4",border:"#d4a840"},
                            cleared:     {bg:"#a8d8b8",border:"#3a9060"},
                          };
                          const SQ_MINI_DARK = {
                            closed:      {bg:"#141820",border:"#2a3848"},
                            dropped:     {bg:"#280c08",border:"#803828"},
                            available:   {bg:"#082818",border:"#107840"},
                            opened:      {bg:"#081828",border:"#107888"},
                            in_progress: {bg:"#281a00",border:"#806010"},
                            cleared:     {bg:"#083820",border:"#10a048"},
                          };
                          const palette = dark ? SQ_MINI_DARK : SQ_MINI;
                          const pal = palette[s.status] || palette.closed;
                          const isHov = hovCell?.ri===ri && hovCell?.ci===ci;
                          const isLock = lockedCell?.ri===ri && lockedCell?.ci===ci;
                          const clickable = interactive_statuses.includes(s.status);
                          return (
                            <div key={`${ri}-${ci}`}
                              onClick={()=>handleCellClick(ri,ci,s.status)}
                              onMouseEnter={() => {
                                  if (interactive_statuses.includes(s.status)) {
                                      setHovCell({ri, ci});
                                      }
                                  }}
                              onMouseLeave={() => {
                                  if (interactive_statuses.includes(s.status)) {
                                      setHovCell(null);
                                        }
                                    }}
                              style={{aspectRatio:"1",background:pal.bg,border:`2px solid ${isLock?"var(--accent)":isHov?"var(--accent)":pal.border}`,borderRadius:"4px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"0.65rem",cursor:clickable?"pointer":"default",transition:"all .15s",boxShadow:isLock?"0 0 0 2px rgba(74,127,165,0.3)":"none",filter:lockedCell&&!isLock?"brightness(0.7)":"none"}}>
                              {s.status==="cleared"    && <span style={{color:"#2a7848",fontWeight:700}}>✓</span>}
                              {s.status==="dropped"    && <span style={{color:"#c06848",fontWeight:700}}>✗</span>}
                              {s.status==="in_progress"&& <span style={{color:"#c07818"}}>▶</span>}
                            </div>
                          );
                        }))}
                      </div>

                      {/* Тултип активной клетки */}
                      {activeCellInfo && (
                        <div style={{flex:1,minWidth:"160px",padding:"0.65rem 0.85rem",background:"var(--card)",border:`1px solid ${lockedCell?"var(--accent)":"var(--border)"}`,borderRadius:"var(--radius)",boxShadow:"var(--shadow)",animation:"fadeUp .15s ease"}}>
                          {activeCellInfo.name && <div style={{fontFamily:"var(--font-head)",fontSize:"0.9rem",fontWeight:600,marginBottom:"0.3rem"}}>{activeCellInfo.name}</div>}
                          {activeCellInfo.condition && <div style={{fontFamily:"var(--font-mono)",fontSize:"0.68rem",color:"var(--text2)",lineHeight:1.6}}>{activeCellInfo.condition}</div>}
                          {lockedCell && <div style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--accent)",marginTop:"0.4rem"}}>🔒 фильтр активен</div>}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div style={{display:"flex",gap:"0.6rem",flexWrap:"wrap"}}>
                  {[
                    {label:"Пройдено",  val:p.completed,             bg:"var(--green-bg)", color:"var(--green)"},
                    {label:"Брошено",   val:p.dropped,               bg:"var(--red-bg)",   color:"var(--accent2)"},
                    {label:"Реролл",    val:p.rerolled,              bg:"var(--amber-bg)", color:"var(--amber)"},
                    {label:"В процессе",val:p.in_progress?.length||0, bg:"var(--blue-bg)",  color:"var(--accent)"},
                    {label:"Токены",    val:p.tokens,                bg:"var(--bg3)",      color:"var(--text)"},
                  ].map(({label,val,bg,color})=>(
                    <div key={label} style={{padding:"0.6rem 1rem",background:bg,borderRadius:"var(--radius)",minWidth:"80px"}}>
                      <div style={{fontFamily:"var(--font-mono)",fontSize:"0.58rem",color,opacity:0.7,letterSpacing:"0.08em"}}>{label.toUpperCase()}</div>
                      <div style={{fontFamily:"var(--font-head)",fontSize:"1.5rem",fontWeight:700,color}}>{val??"—"}</div>
                    </div>
                  ))}
                </div>

                {p.in_progress?.length>0&&!lockedCell&&(
                  <div>
                    <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.2em",marginBottom:"0.5rem"}}>СЕЙЧАС ИГРАЕТ</div>
                    {p.in_progress.map((name,i)=>(
                      <div key={i} style={{padding:"0.55rem 0.9rem",background:"var(--blue-bg)",border:"1px solid rgba(74,127,165,0.2)",borderRadius:"var(--radius)",fontSize:"0.88rem",color:"var(--accent)",marginBottom:"0.3rem"}}>▶ {name}</div>
                    ))}
                  </div>
                )}

                {filteredRecords.length>0 ? (
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"0.5rem"}}>
                      <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.2em"}}>
                        {lockedCell ? "ИГРЫ ЭТОЙ КЛЕТКИ" : "ИСТОРИЯ ИГР"}
                      </div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:"0.4rem"}}>
                      {filteredRecords.map((r,i)=>{
                        const isFromLocked = lockedCell && r.square_key===`${lockedCell.ri},${lockedCell.ci}`;
                        return (
                          <div key={i} style={{padding:"0.7rem 0.9rem",background:"var(--card)",border:`1px solid ${isFromLocked?"var(--accent)40":"var(--border)"}`,borderRadius:"var(--radius)",boxShadow:"var(--shadow)"}}>
                            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.75rem"}}>
                              <div style={{display:"flex",alignItems:"center",gap:"0.5rem",minWidth:0}}>
                                {r.appid&&<a href={`https://store.steampowered.com/app/${r.appid}`} target="_blank" rel="noreferrer" style={{flexShrink:0,opacity:0.45,transition:"opacity .15s",fontSize:"0.8rem",textDecoration:"none"}} onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>🔗</a>}
                                <div style={{fontSize:"0.88rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.game_name}</div>
                              </div>
                              <div style={{flexShrink:0,padding:"0.15rem 0.5rem",background:sBg(r.status),borderRadius:"12px",fontFamily:"var(--font-mono)",fontSize:"0.72rem",color:sColor(r.status)}}>
                                {sIcon(r.status)}
                              </div>
                            </div>
                            {r.review&&<div style={{fontSize:"0.82rem",color:"var(--text)",lineHeight:1.55,marginTop:"0.35rem",padding:"0.3rem 0.5rem",background:"rgba(0,0,0,0.04)",borderRadius:"4px",whiteSpace:"pre-wrap"}}>{r.review}</div>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ):<div style={{color:"var(--text3)",fontSize:"0.85rem"}}>{lockedCell?"Нет записей для этой клетки":"Нет записей"}</div>}
              </>
            ):<div style={{color:"var(--text3)",fontSize:"0.85rem"}}>Выбери игрока слева</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [screen,setScreen]=useState("menu");
  const [player,setPlayer]=useState(null);
  const [dark,toggleTheme]=useTheme();
  const [settings,updateSettings]=useSettings();
  return (
    <>
      <style>{css}</style>
      {screen==="menu"      &&<MainMenu onPlay={p=>{setPlayer(p);setScreen("game");}} onStats={()=>setScreen("stats")} onWheel={()=>setScreen("freewheel")} dark={dark} toggleTheme={toggleTheme} settings={settings} updateSettings={updateSettings}/>}
      {screen==="game"      &&player&&<GameBoard player={player} onBack={()=>setScreen("menu")} dark={dark} toggleTheme={toggleTheme} settings={settings} updateSettings={updateSettings}/>}
      {screen==="stats"     &&<StatsScreen onBack={()=>setScreen("menu")} dark={dark} toggleTheme={toggleTheme} settings={settings} updateSettings={updateSettings}/>}
      {screen==="freewheel" &&<FreeWheelScreen onBack={()=>setScreen("menu")} dark={dark} settings={settings}/>}
    </>
  );
}