import { useState, useEffect, useRef, useCallback } from "react";

const API = "http://127.0.0.1:8000";

// ─── Auth ─────────────────────────────────────────────────────────────────────
const AUTH_PASSWORD = "pgg2026"; // ← сменить пароль здесь
const AUTH_KEY      = "pgg_authed";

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
  --text:#d0e4f8; --text2:#96b8d0; --text3:#607888;
  --green:#00e878; --green-bg:#003820; --amber:#f0a000; --amber-bg:#282000;
  --blue-bg:#0a2040; --red-bg:#280a18; --overlay:rgba(0,5,20,0.75);
  --radius:6px; --shadow:0 2px 16px rgba(0,180,240,0.07); --shadow-md:0 4px 32px rgba(0,180,240,0.14);
  --font-head:'Share Tech Mono',monospace; --font-mono:'Share Tech Mono',monospace; --font-body:'Exo 2',sans-serif;
`;
const SYNTHWAVE_VARS = `
  --bg:#04000f; --bg2:#0a0020; --bg3:#120030; --card:rgba(8,0,28,0.92);
  --border:rgba(160,0,255,0.28); --border2:rgba(200,0,255,0.45);
  --accent:#e040fb; --accent-h:#cc20e0; --accent2:#ff4081; --accent3:#40c4ff;
  --text:#f0d8ff; --text2:#c890f0; --text3:#8850b0;
  --green:#00e878; --green-bg:rgba(0,80,40,0.55); --amber:#f0a000; --amber-bg:rgba(60,30,0,0.55);
  --blue-bg:rgba(0,60,120,0.45); --red-bg:rgba(80,0,40,0.45); --overlay:rgba(4,0,20,0.82);
  --radius:6px; --shadow:0 2px 20px rgba(180,0,255,0.15); --shadow-md:0 4px 40px rgba(180,0,255,0.25);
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
const SQ_SYNTH = {
  closed:      {bg:"#0a0020",border:"rgba(120,0,200,0.35)",dot:"#5a1a88"},
  dropped:     {bg:"#280010",border:"rgba(255,64,128,0.5)", dot:"#ff4081"},
  available:   {bg:"#041a10",border:"rgba(0,200,120,0.5)",  dot:"#00e878"},
  opened:      {bg:"#001428",border:"rgba(64,196,255,0.5)", dot:"#40c4ff"},
  in_progress: {bg:"#1a0a00",border:"rgba(240,160,0,0.5)",  dot:"#f0a000"},
  cleared:     {bg:"#021a10",border:"rgba(0,232,120,0.6)",  dot:"#00e878"},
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
  :root.synthwave{${SYNTHWAVE_VARS.replace(/\n/g,' ')}}
  body{background:var(--bg);color:var(--text);font-family:var(--font-body);min-height:100vh;overflow-x:hidden;transition:background .3s,color .3s}
  :root.dark body::after{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 2px,rgba(0,0,0,0.03) 2px,rgba(0,0,0,0.03) 4px);pointer-events:none;z-index:9998}
  :root.synthwave body::after{content:'';position:fixed;inset:0;background:repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,0.06) 3px,rgba(0,0,0,0.06) 4px);pointer-events:none;z-index:9998}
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
  @keyframes swGrid{from{background-position:0 0}to{background-position:0 60px}}
  @keyframes swGlow{0%,100%{opacity:.7}50%{opacity:1}}
  @keyframes swStar{0%,100%{opacity:.3}50%{opacity:1}}
  @keyframes swNeonPulse{0%,100%{box-shadow:0 0 8px #c030ff,0 0 20px #c030ff44}50%{box-shadow:0 0 16px #c030ff,0 0 40px #c030ff88,0 0 80px #c030ff22}}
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
  const [theme, setTheme] = useState(() => localStorage.getItem("pgg_theme") || "dark");
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove("dark", "synthwave");
    if (theme === "dark") html.classList.add("dark");
    if (theme === "synthwave") html.classList.add("synthwave");
    localStorage.setItem("pgg_theme", theme);
  }, [theme]);
  return [theme, setTheme];
}

// ─── Settings ────────────────────────────────────────────────────────────────
const DEFAULT_SETTINGS = { spinDuration: 4, fontSize: 100, wheelStyle: "wheel" };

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
function SettingsPanel({onClose, settings, updateSettings, theme, setTheme}) {
  const [local, setLocal] = useState({...settings});
  useEffect(() => {
    const fn = e => { if(e.key==="Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  function apply() { updateSettings(local); onClose(); }
  function reset() { setLocal(DEFAULT_SETTINGS); updateSettings(DEFAULT_SETTINGS); }

  const numInputStyle = {
    width:"72px", padding:"0.35rem 0.5rem",
    background:"var(--bg)", border:"1px solid var(--border2)",
    borderRadius:"var(--radius)", color:"var(--accent)",
    fontFamily:"var(--font-mono)", fontSize:"0.85rem",
    textAlign:"center", outline:"none",
  };

  const THEMES = [
    {id:"light",     label:"☀️  Светлая"},
    {id:"dark",      label:"🌙  Тёмная"},
    {id:"synthwave", label:"🎡  Synthwave"},
  ];

  return (
    <div onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }} style={{position:"fixed",inset:0,background:"var(--overlay)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem",animation:"fadeIn .2s ease"}}>
      <div onMouseDown={e=>e.stopPropagation()} onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:"420px",background:"var(--card)",border:"1px solid var(--border2)",borderRadius:"calc(var(--radius)*1.5)",padding:"1.75rem",boxShadow:"var(--shadow-md)",animation:"modalIn .25s ease"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"1.25rem"}}>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.2rem",fontWeight:600}}>Настройки</div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"var(--text2)",fontSize:"1.3rem",cursor:"pointer",lineHeight:1}}>✕</button>
        </div>

        {/* Тема */}
        <div style={{marginBottom:"0.25rem"}}>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.15em",textTransform:"uppercase",marginBottom:"0.6rem"}}>Тема</div>
          <div style={{display:"flex",gap:"0.4rem"}}>
            {THEMES.map(t => (
              <button key={t.id} onClick={()=>setTheme(t.id)}
                style={{flex:1,padding:"0.6rem 0.4rem",borderRadius:"var(--radius)",border:`1px solid ${theme===t.id?"var(--accent)":"var(--border)"}`,
                  background:theme===t.id?"var(--blue-bg)":"transparent",
                  color:theme===t.id?"var(--accent)":"var(--text2)",
                  fontSize:"0.78rem",fontFamily:"var(--font-body)",cursor:"pointer",
                  boxShadow:theme===t.id?"0 0 0 1px var(--accent)":"none",
                  transition:"all .15s"}}>
                {t.label}
              </button>
            ))}
          </div>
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

        {/* Стиль колеса */}
        <div style={{padding:"0.75rem 0",borderBottom:"1px solid var(--border)"}}>
          <div style={{fontSize:"0.9rem",color:"var(--text)",marginBottom:"0.5rem"}}>Стиль колеса</div>
          <div style={{display:"flex",gap:"0.4rem"}}>
            {[{id:"wheel",label:"Колесо"},{id:"slot",label:"🎰 Слот"}].map(s=>(
              <button key={s.id} onClick={()=>setLocal(l=>({...l,wheelStyle:s.id}))}
                style={{flex:1,padding:"0.6rem 0.4rem",borderRadius:"var(--radius)",
                  border:`1px solid ${local.wheelStyle===s.id?"var(--accent)":"var(--border)"}`,
                  background:local.wheelStyle===s.id?"var(--blue-bg)":"transparent",
                  color:local.wheelStyle===s.id?"var(--accent)":"var(--text2)",
                  fontSize:"0.78rem",fontFamily:"var(--font-body)",cursor:"pointer",
                  boxShadow:local.wheelStyle===s.id?"0 0 0 1px var(--accent)":"none",
                  transition:"all .15s"}}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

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

function SettingsBtnInHeader({settings, updateSettings, theme, setTheme}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={()=>setOpen(true)} title="Настройки"
        style={{background:"var(--bg3)",border:"1px solid var(--border2)",borderRadius:"var(--radius)",padding:"0.35rem 0.65rem",fontSize:"1rem",color:"var(--text2)",transition:"all .2s",lineHeight:1,cursor:"pointer"}}>
        ⚙️
      </button>
      {open && <SettingsPanel onClose={()=>setOpen(false)} settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>}
    </>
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

// ─── BackBtn — единая кнопка «Назад» для всех экранов ────────────────────────
function BackBtn({onClick, label="← Назад", synthwave}) {
  const sw = synthwave;
  return (
    <button onClick={onClick}
      style={{background:sw?"rgba(5,0,20,0.7)":"var(--card)",
        border:"1px solid var(--border2)", borderRadius:"var(--radius)",
        padding:"0.4rem 0.85rem", fontSize:"0.82rem",
        color:"var(--text)", cursor:"pointer",
        fontFamily:sw?"'Share Tech Mono',monospace":"var(--font-body)",
        boxShadow:sw?"0 0 10px rgba(180,0,255,0.3)":"none",
        transition:"all .15s"}}
      onMouseEnter={e=>{e.currentTarget.style.borderColor="var(--accent)";e.currentTarget.style.color="var(--accent)";}}
      onMouseLeave={e=>{e.currentTarget.style.borderColor="var(--border2)";e.currentTarget.style.color="var(--text)";}}>
      {label}
    </button>
  );
}

// ─── DatePickModal — выбор дня и месяца для type=date ────────────────────────
function DatePickModal({onConfirm, onCancel}) {
  const MONTHS = ["Январь","Февраль","Март","Апрель","Май","Июнь",
                  "Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
  const [month, setMonth] = useState(1);
  const [day,   setDay]   = useState(1);

  const daysInMonth = new Date(2024, month, 0).getDate(); // 2024 — високосный, корректно для фев
  const days = Array.from({length: daysInMonth}, (_, i) => i + 1);

  // Если выбранный день превышает кол-во дней в новом месяце — сброс на 1
  useEffect(() => {
    if (day > daysInMonth) setDay(1);
  }, [month]);

  useEffect(() => {
    const fn = e => { if (e.key === "Escape") onCancel(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  const selStyle = {
    padding:"0.5rem 0.75rem", background:"var(--bg2)",
    border:"1px solid var(--border2)", borderRadius:"var(--radius)",
    color:"var(--text)", fontSize:"0.95rem", outline:"none", cursor:"pointer",
  };

  return (
    <div onClick={onCancel} style={{position:"fixed",inset:0,background:"var(--overlay)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem",animation:"fadeIn .2s ease"}}>
      <div onClick={e=>e.stopPropagation()} style={{width:"100%",maxWidth:"380px",background:"var(--card)",border:"1px solid var(--border2)",borderRadius:"calc(var(--radius)*1.5)",padding:"1.75rem",display:"flex",flexDirection:"column",gap:"1.25rem",boxShadow:"var(--shadow-md)",animation:"modalIn .25s ease"}}>

        {/* Заголовок */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <div>
            <div style={{fontFamily:"var(--font-head)",fontSize:"1.2rem",fontWeight:600}}>Выбери дату</div>
            <div style={{fontFamily:"var(--font-mono)",fontSize:"0.65rem",color:"var(--text3)",marginTop:"0.25rem"}}>
              день и месяц выхода игры
            </div>
          </div>
          <button onClick={onCancel} style={{background:"none",border:"none",color:"var(--text2)",fontSize:"1.3rem",cursor:"pointer",lineHeight:1}}>✕</button>
        </div>

        {/* Превью выбранной даты */}
        <div style={{textAlign:"center",padding:"0.75rem",background:"var(--blue-bg)",border:"1px solid var(--accent)",borderRadius:"var(--radius)"}}>
          <span style={{fontFamily:"var(--font-head)",fontSize:"2rem",fontWeight:700,color:"var(--accent)"}}>
            {String(day).padStart(2,"0")}.{String(month).padStart(2,"0")}
          </span>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.65rem",color:"var(--text3)",marginTop:"0.2rem"}}>
            {MONTHS[month-1]}
          </div>
        </div>

        {/* Выбор месяца */}
        <div>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.58rem",letterSpacing:"0.18em",color:"var(--text3)",textTransform:"uppercase",marginBottom:"0.5rem"}}>Месяц</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:"0.3rem"}}>
            {MONTHS.map((m,i)=>(
              <button key={i+1} onClick={()=>setMonth(i+1)}
                style={{padding:"0.4rem 0.2rem",borderRadius:"var(--radius)",border:"1px solid",fontSize:"0.72rem",cursor:"pointer",transition:"all .12s",
                  background:month===i+1?"var(--accent)":"transparent",
                  borderColor:month===i+1?"var(--accent)":"var(--border)",
                  color:month===i+1?"var(--bg)":"var(--text2)",fontFamily:"var(--font-body)"}}>
                {m.slice(0,3)}
              </button>
            ))}
          </div>
        </div>

        {/* Выбор дня */}
        <div>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.58rem",letterSpacing:"0.18em",color:"var(--text3)",textTransform:"uppercase",marginBottom:"0.5rem"}}>День</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:"0.25rem"}}>
            {days.map(d=>(
              <button key={d} onClick={()=>setDay(d)}
                style={{padding:"0.35rem 0.2rem",borderRadius:"6px",border:"1px solid",fontSize:"0.78rem",cursor:"pointer",transition:"all .12s",
                  background:day===d?"var(--accent)":"transparent",
                  borderColor:day===d?"var(--accent)":"var(--border)",
                  color:day===d?"var(--bg)":"var(--text2)",fontFamily:"var(--font-mono)"}}>
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Кнопки */}
        <div style={{display:"flex",gap:"0.6rem"}}>
          <Btn onClick={()=>onConfirm(day,month)} color="accent" style={{flex:1,padding:"0.8rem",fontWeight:600}}>
            🎲 Роллить
          </Btn>
          <Btn onClick={onCancel} color="ghost" style={{padding:"0.8rem 1rem"}}>Отмена</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── ReviewModal ──────────────────────────────────────────────────────────────
function ReviewModal({action, gameName, tokens, onConfirm, onCancel, loading}) {
  const [review, setReview] = useState("");
  const taRef = useRef(null);
  useEffect(() => {
    setTimeout(()=>taRef.current?.focus(), 60);
    const fn = e => { if(e.key==="Escape") onCancel(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  const t = tokens ?? 3;
  const L = {
    completed:{title:"Пройдено",   sub:`+${t} токена`,                      btnColor:"green",    btn:"✓ Подтвердить", ph:"Что думаешь об игре?"},
    drop:     {title:"Дроп",       sub:`клетка закрывается, +${t} токена`,  btnColor:"red",      btn:"✗ Дроп",        ph:"Почему бросил?"},
    reroll:   {title:"Реролл",     sub:"игра запишется как реролл",          btnColor:"ghostBlue",btn:"↺ Реролл",      ph:"Почему не подошла?"},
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

// ─── SynthwaveBackground — ретроволна фон ────────────────────────────────────
function SynthwaveBackground() {
  return (
    <div style={{position:"absolute",inset:0,overflow:"hidden",zIndex:0,pointerEvents:"none"}}>
      {/* Небо */}
      <div style={{position:"absolute",inset:0,background:"linear-gradient(180deg,#0a0015 0%,#1a0035 30%,#2d0060 50%,#5c0080 62%,#c020a0 72%,#ff4080 80%,#ff8040 88%,#ffb060 94%,#ffd080 100%)"}}/>
      {/* Звёзды */}
      {[...Array(50)].map((_,i)=>{
        const x=((i*137+17)%97)*1.02, y=((i*61+7)%55)*0.65;
        const s=0.4+((i*31)%10)*0.08, a=0.3+((i*19)%10)*0.07;
        return <div key={i} style={{position:"absolute",left:`${x}%`,top:`${y}%`,width:`${s*3}px`,height:`${s*3}px`,borderRadius:"50%",background:"#fff",opacity:a,animation:`swStar ${2+((i*7)%4)}s ease-in-out ${((i*3)%20)*0.1}s infinite`}}/>;
      })}
      {/* Солнце */}
      <div style={{position:"absolute",left:"50%",top:"68%",transform:"translate(-50%,-50%)",width:"120px",height:"120px",borderRadius:"50%",background:"linear-gradient(180deg,#ffee00 0%,#ff8800 50%,#ff4400 100%)",boxShadow:"0 0 40px #ff880088,0 0 80px #ff440044",animation:"swGlow 3s ease-in-out infinite"}}>
        {/* Полосы на солнце */}
        {[...Array(6)].map((_,i)=>(
          <div key={i} style={{position:"absolute",left:0,right:0,height:"6px",background:"linear-gradient(180deg,#1a003588,#1a0035cc)",top:`${20+i*14}px`}}/>
        ))}
      </div>
      {/* Горизонт-блик */}
      <div style={{position:"absolute",left:0,right:0,top:"72%",height:"2px",background:"linear-gradient(90deg,transparent,#ff80ff,#ffffff,#ff80ff,transparent)",opacity:0.8}}/>
      {/* Сетка */}
      <div style={{position:"absolute",left:0,right:0,bottom:0,height:"35%",overflow:"hidden",perspective:"400px"}}>
        <div style={{
          position:"absolute",inset:0,
          backgroundImage:"linear-gradient(rgba(180,0,255,0.55) 1px,transparent 1px),linear-gradient(90deg,rgba(180,0,255,0.45) 1px,transparent 1px)",
          backgroundSize:"60px 60px",
          transform:"rotateX(70deg)",
          transformOrigin:"50% 0%",
          animation:"swGrid 1.5s linear infinite",
          backgroundPosition:"0 0",
        }}/>
        {/* Горизонтальные полосы усиления */}
        <div style={{position:"absolute",inset:0,background:"linear-gradient(180deg,#c030ff22 0%,transparent 40%)"}}/>
      </div>
      {/* Пальмы левая */}
      <svg style={{position:"absolute",bottom:0,left:"2%",width:"160px",height:"300px",opacity:0.85}} viewBox="0 0 160 300" fill="none">
        <path d="M70 300 Q68 220 65 180 Q62 150 55 120" stroke="#0a0020" strokeWidth="8" strokeLinecap="round" fill="none"/>
        <path d="M65 120 Q30 80 10 50 Q40 90 65 115" fill="#0a0020"/>
        <path d="M65 120 Q25 100 5 85 Q35 100 62 118" fill="#0a0020"/>
        <path d="M65 120 Q55 75 50 45 Q60 80 65 115" fill="#0a0020"/>
        <path d="M65 120 Q80 75 90 50 Q75 85 65 118" fill="#0a0020"/>
        <path d="M65 120 Q90 100 110 90 Q85 102 65 118" fill="#0a0020"/>
        <path d="M65 120 Q85 115 105 118 Q82 112 65 118" fill="#0a0020"/>
      </svg>
      {/* Пальмы правая */}
      <svg style={{position:"absolute",bottom:0,right:"2%",width:"160px",height:"300px",opacity:0.85,transform:"scaleX(-1)"}} viewBox="0 0 160 300" fill="none">
        <path d="M70 300 Q68 220 65 180 Q62 150 55 120" stroke="#0a0020" strokeWidth="8" strokeLinecap="round" fill="none"/>
        <path d="M65 120 Q30 80 10 50 Q40 90 65 115" fill="#0a0020"/>
        <path d="M65 120 Q25 100 5 85 Q35 100 62 118" fill="#0a0020"/>
        <path d="M65 120 Q55 75 50 45 Q60 80 65 115" fill="#0a0020"/>
        <path d="M65 120 Q80 75 90 50 Q75 85 65 118" fill="#0a0020"/>
        <path d="M65 120 Q90 100 110 90 Q85 102 65 118" fill="#0a0020"/>
        <path d="M65 120 Q85 115 105 118 Q82 112 65 118" fill="#0a0020"/>
      </svg>
      {/* Туман снизу */}
      <div style={{position:"absolute",bottom:0,left:0,right:0,height:"20%",background:"linear-gradient(0deg,#0a001588 0%,transparent 100%)"}}/>
    </div>
  );
}

// ─── FortuneWheel — SVG колесо фортуны с зажатием (только само колесо) ──────
function FortuneWheel({items, onWinner, activeIdx, onActiveIdx, svgSize, spinCtrlRef, spinDuration, synthwave}) {
  const svgRef      = useRef(null);
  const rafRef      = useRef(null);
  const angleRef    = useRef(0);
  const spinningRef = useRef(false);
  const activeIdxRef = useRef(null);

  const chargeRef      = useRef(false);
  const chargeStartRef = useRef(0);
  const chargeRafRef   = useRef(null);
  // chargeBarRef теперь живёт в SpinButton и доступен через spinCtrlRef.current.chargeBarRef
  const getChargeBar = () => spinCtrlRef?.current?.chargeBarRef?.current ?? null;

  // Экспортируем хэндлеры в spinCtrlRef после каждого рендера.
  // БЕЗ зависимостей — чтобы при смене items (новый ролл) spinCtrlRef получал
  // свежий onMouseUp с актуальным closure над items, а не устаревший от первого рендера.
  const handlersRef = useRef({});
  useEffect(() => {
    handlersRef.current.onMouseDown  = onMouseDown;
    handlersRef.current.onMouseUp    = onMouseUp;
    handlersRef.current.onMouseLeave = onMouseLeave;
    if (spinCtrlRef) {
      // Сливаем хэндлеры в существующий объект, не перезаписываем весь current
      // (чтобы не затереть chargeBarRef, записанный SpinButton)
      if (!spinCtrlRef.current) spinCtrlRef.current = {};
      Object.assign(spinCtrlRef.current, handlersRef.current);
    }
  });

  const MAX_CHARGE = 750;
  const N   = items.length;
  const TAU = Math.PI * 2;

  const isDark = document.documentElement.classList.contains("dark");
  const ACCS_SYNTH  = ['#e040fb','#ff4081','#7c4dff','#40c4ff','#ff6d00','#d500f9','#00e5ff','#ff1744','#651fff','#ff9100'];
  const FILLS_SYNTH = ['#1a0030','#2d0050','#0d0025','#200040','#150035','#1f0045','#0a001e','#250050'];
  const ACCS_NORMAL = ['#4a90d9','#3aaa72','#d4880a','#8866cc','#2aaa9a','#cc7722','#6655bb','#3388cc','#bb4466','#33aa66','#cc3344'];
  const FILLS_DARK  = ['#0e1520','#0a1a10','#1a0e08','#120a1c','#08141a','#1a1008','#0e1020','#180812'];
  const FILLS_LIGHT = ['#daeeda','#d8e6f4','#f4e6d0','#ecdaf4','#d0ecec','#f4ecd0','#dde0f0','#f0dad8'];
  const ACCS  = synthwave ? ACCS_SYNTH  : ACCS_NORMAL;
  const FILLS = synthwave ? FILLS_SYNTH : (isDark ? FILLS_DARK : FILLS_LIGHT);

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
    if (!g) return;
    const svg = svgRef.current;
    const cx = svg ? svg.getAttribute('width') / 2 : CX;
    const cy = svg ? svg.getAttribute('height') / 2 : CY;
    g.setAttribute('transform', `rotate(${deg}, ${cx}, ${cy})`);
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
      const bar = getChargeBar();
      if (bar) bar.style.width = pct + '%';
      chargeRafRef.current = requestAnimationFrame(tick);
    })();
  }

  function onMouseUp() {
    if (!chargeRef.current) return;
    chargeRef.current = false;
    cancelAnimationFrame(chargeRafRef.current);
    const power = Math.min((performance.now() - chargeStartRef.current) / MAX_CHARGE, 1);
    const bar = getChargeBar();
    if (bar) bar.style.width = '0%';
    doSpin(power);
  }

  function onMouseLeave() {
    if (chargeRef.current) {
      chargeRef.current = false;
      cancelAnimationFrame(chargeRafRef.current);
      const bar = getChargeBar();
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

  // Сброс подсветки при смене списка (новый ролл, смена стадии)
  useEffect(() => {
    activeIdxRef.current = null;
    onActiveIdx(null);
    if (svgRef.current) {
      svgRef.current.querySelectorAll('[data-tint]').forEach(el => el.setAttribute('fill', 'rgba(0,0,0,0)'));
      svgRef.current.querySelectorAll('[data-glow]').forEach(el => el.setAttribute('stroke', 'rgba(0,0,0,0)'));
    }
  }, [items]);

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

  const accentColor = synthwave ? '#e040fb' : (isDark ? '#00d4f0' : '#4a7fa5');
  const hubBg       = synthwave ? '#0a0020'  : (isDark ? '#1a2838' : '#f0ece4');
  const hubBorder   = synthwave ? '#8000ff'  : (isDark ? '#2a3848' : '#c8bfb0');
  const borderColor = synthwave ? 'rgba(180,0,255,0.4)' : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)');
  const wheelBg     = synthwave ? '#04000f'  : (isDark ? '#0d0d0d' : '#f5f0e8');
  const dividerColor = synthwave ? 'rgba(220,100,255,0.35)' : (isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)');
  const wheelShadow  = synthwave
    ? '0 0 40px #c030ff88, 0 0 80px #8000ff44, 0 12px 48px rgba(0,0,0,0.6)'
    : '0 12px 48px rgba(0,0,0,0.4)';

  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",width:"100%",height:"100%",gap:"0.6rem"}}>
      <div style={{position:"relative",flexShrink:0}}>
        {/* Стрелка-указатель справа */}
        <svg style={{position:"absolute",top:"50%",right:-5,transform:"translateY(-50%) rotate(90deg)",zIndex:1,
          filter:`drop-shadow(0 2px 10px ${accentColor}dd)`,pointerEvents:"none"}}
          width="22" height="30" viewBox="0 0 20 28">
          <polygon points="10,26 1,4 19,4" fill={accentColor}/>
          <polygon points="10,22 4,8 16,8" fill={synthwave?"#04000f":(isDark?"#141820":"#f2ede4")}/>
        </svg>
        <svg ref={svgRef} width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{borderRadius:"50%",boxShadow:wheelShadow}}>
          <defs>
            <clipPath id="fw-clip"><circle cx={CX} cy={CY} r={R-2}/></clipPath>
            {synthwave && <filter id="sw-glow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>}
          </defs>
          <g data-spin clipPath="url(#fw-clip)">
            <rect x={0} y={0} width={SIZE} height={SIZE} fill={wheelBg}/>
            {synthwave && <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(180,0,255,0.12)" strokeWidth={R}/>}
            {segments.map(({d,gd,lblAngle,lx,ly,acc,fill,label,startRad,i}) => (
              <g key={i}>
                <path d={d} fill={fill}/>
                {synthwave
                  ? <path d={d} fill={acc+'18'} stroke="none"/>
                  : <path d={d} fill={isDark?"rgba(0,0,0,0.35)":"rgba(0,0,0,0.18)"} stroke="none"/>}
                <path d={d} fill={acc+'00'} data-tint stroke="none"/>
                <line x1={CX+28*Math.cos(startRad)} y1={CY+28*Math.sin(startRad)}
                      x2={CX+R*Math.cos(startRad)}  y2={CY+R*Math.sin(startRad)}
                      stroke={dividerColor} strokeWidth={synthwave?"1.5":"1"}/>
                <text x={lx} y={ly} textAnchor="end" dominantBaseline="middle"
                  transform={`rotate(${lblAngle*180/Math.PI},${lx},${ly})`}
                  fontFamily={synthwave?"'Share Tech Mono',monospace":"DM Sans,sans-serif"}
                  fontSize={Math.max(11, Math.min(15, R*0.072))}
                  fontWeight="700"
                  fill={synthwave?"rgba(255,255,255,0.92)":"rgba(255,255,255,0.95)"}
                  style={{filter:synthwave?`drop-shadow(0 0 4px ${acc}) drop-shadow(0 0 8px ${acc})`:"drop-shadow(0 0 6px rgba(0,0,0,1)) drop-shadow(0 1px 3px rgba(0,0,0,1))"}}>
                  {label}
                </text>
                <path d={gd} fill="none" stroke={acc+'00'} strokeWidth={synthwave?"8":"6"}
                  data-glow style={{filter:`drop-shadow(0 0 ${synthwave?"12":"8"}px ${acc})`}}/>
              </g>
            ))}
            <circle cx={CX} cy={CY} r={R-2} fill="none" stroke={borderColor} strokeWidth={synthwave?"2":"2"}/>
            {synthwave && <circle cx={CX} cy={CY} r={R-2} fill="none" stroke={accentColor} strokeWidth="1.5" opacity="0.5"/>}
          </g>
          <circle cx={CX} cy={CY} r={24} fill={hubBg} stroke={hubBorder} strokeWidth={synthwave?"2":"1.5"}
            style={synthwave?{filter:`drop-shadow(0 0 8px ${accentColor})`}:{}}/>
          {synthwave && <circle cx={CX} cy={CY} r={30} fill="none" stroke={accentColor} strokeWidth="1" opacity="0.4"/>}
          <circle cx={CX} cy={CY} r={7}  fill={accentColor}
            style={synthwave?{filter:`drop-shadow(0 0 6px ${accentColor})`}:{}}/>
        </svg>
      </div>
    </div>
  );
}

// ─── SpinButton — кнопка с зарядом, управляет колесом через spinCtrlRef ──────
function SpinButton({spinCtrlRef, spinning, synthwave, slotMode}) {
  const isDark = document.documentElement.classList.contains("dark");
  const accentColor = synthwave ? '#e040fb' : (isDark ? '#00d4f0' : '#4a7fa5');
  const btnBg = synthwave
    ? 'linear-gradient(135deg,#7c00cc,#c030ff,#ff40aa)'
    : `linear-gradient(135deg, var(--accent), ${isDark?"#0090b8":"#3a6f95"})`;

  function down(e) {
    e.preventDefault();
    spinCtrlRef.current?.onMouseDown?.();
  }
  function up(e) {
    e.preventDefault();
    spinCtrlRef.current?.onMouseUp?.();
  }
  function leave(e) {
    e.preventDefault();
    spinCtrlRef.current?.onMouseLeave?.();
  }

  return (
    // onMouseLeave на внешнем div — срабатывает при выходе из всей зоны (кнопка + полоса)
    <div style={{display:"flex",flexDirection:"column",gap:"0.4rem",width:"100%"}}
      onMouseLeave={leave}>
      <button
        onMouseDown={down} onMouseUp={up}
        onTouchStart={down} onTouchEnd={up}
        disabled={spinning}
        style={{
          width:"100%",padding:"1rem",fontSize:"1rem",fontWeight:600,letterSpacing:synthwave?"0.12em":"0.04em",
          background:btnBg,
          color:"#fff",border:synthwave?"1px solid #e040fb88":"none",borderRadius:"var(--radius)",
          cursor:spinning?"not-allowed":"pointer",
          opacity:spinning?0.45:1,
          fontFamily:synthwave?"'Share Tech Mono',monospace":"var(--font-body)",userSelect:"none",
          boxShadow:synthwave?"0 0 20px #c030ff88,0 4px 20px #8000ff44":"0 4px 20px rgba(74,144,217,0.35)",
          transition:"opacity .15s",
          textTransform:synthwave?"uppercase":"none",
        }}
        onMouseEnter={e=>{if(!spinning){e.currentTarget.style.filter="brightness(1.15)";}}}
        onMouseLeave={e=>{e.currentTarget.style.filter="";}}>
        {spinning ? (synthwave?"КРУТИТСЯ…":"Крутится…") : (synthwave?"◉  КРУТИТЬ КОЛЕСО":"◉  Крутить колесо")}
      </button>
      {!slotMode && (<>
      <div style={{width:"100%",height:"4px",background:"rgba(128,128,128,0.2)",borderRadius:"2px",overflow:"hidden"}}>
        <div ref={el => {
          if (!spinCtrlRef.current) spinCtrlRef.current = {};
          spinCtrlRef.current.chargeBarRef = {current: el};
        }}
          style={{height:"100%",width:"0%",background:synthwave?"linear-gradient(90deg,#7c00cc,#e040fb,#ff4081)":accentColor,transition:"none",borderRadius:"2px",
            boxShadow:`0 0 ${synthwave?"10":"6"}px ${accentColor}`}}/>
      </div>
      <div style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:synthwave?"#c080ff":"var(--text3)",textAlign:"center",opacity:0.7}}>
        Зажми для разгона
      </div>
      </>)}
    </div>
  );
}

// ─── SlotReel — барабан слот-машины ──────────────────────────────────────────
// Направление: сверху вниз. Idle: медленная бесконечная прокрутка вниз.
// Спин: линейная фаза (1500px/s × spinDuration) → easeOut торможение → стоп.
// Нет зажатия, нет отскока.
function SlotReel({items, onWinner, spinCtrlRef, spinDuration, synthwave}) {
  const trackRef    = useRef(null);
  const spinRef     = useRef(false);
  const rafRef      = useRef(null);
  const idleRafRef  = useRef(null);
  const idlePosRef  = useRef(0);
  const handlersRef = useRef({});

  const ITEM_H     = 72;
  const PX_PER_SEC = 1500;
  const IDLE_PPS   = 38;
  const BRAKE_MS   = 420;
  const frameH     = 300;
  const IDLE_N     = 40;
  const IDLE_TOTAL = IDLE_N * ITEM_H;

  useEffect(() => {
    handlersRef.current.onMouseDown  = () => {};
    handlersRef.current.onMouseUp    = doSpin;
    handlersRef.current.onMouseLeave = () => {};
    if (spinCtrlRef) {
      if (!spinCtrlRef.current) spinCtrlRef.current = {};
      Object.assign(spinCtrlRef.current, handlersRef.current);
    }
  });

  const isDark      = document.documentElement.classList.contains("dark");
  const textPrimary = synthwave ? "#f0d8ff"              : (isDark ? "#d0e4f8" : "#2a2420");
  const textMuted   = synthwave ? "#c890f0"              : (isDark ? "#96b8d0" : "#6a5e52");
  const cardBg      = synthwave ? "rgba(8,0,28,0.92)"    : (isDark ? "#1e2838" : "#faf7f2");
  const borderCol   = synthwave ? "rgba(200,0,255,0.45)" : (isDark ? "#2a3848" : "#d8cfc0");

  function makeItem(item, isWin) {
    const div  = document.createElement("div");
    div.style.cssText = `height:${ITEM_H}px;display:flex;align-items:center;justify-content:center;padding:0 20px;`;
    const span = document.createElement("span");
    span.style.cssText = [
      "font-family:var(--font-body)",
      `font-size:${isWin ? "1rem" : "0.88rem"}`,
      `font-weight:${isWin ? "500" : "400"}`,
      `color:${isWin ? textPrimary : textMuted}`,
      "text-align:center",
      "line-height:1.35",
    ].join(";");
    span.textContent = (item && (item.name || item)) || "—";
    div.appendChild(span);
    return div;
  }

  // ── Idle ──────────────────────────────────────────────────────────────────
  function buildIdleTrack() {
    if (!trackRef.current || !items.length) return;
    trackRef.current.innerHTML = "";
    Array.from({length: IDLE_N}, () =>
      items[Math.floor(Math.random() * items.length)]
    ).forEach(item => trackRef.current.appendChild(makeItem(item, false)));
  }

  function startIdle() {
    if (spinRef.current) return;
    cancelAnimationFrame(idleRafRef.current);
    // Трек начинается выше окна и едет вниз
    const startOffset = -(IDLE_TOTAL - frameH);
    let prevNow = null;
    idleRafRef.current = requestAnimationFrame(function idle(now) {
      if (spinRef.current) return;
      if (prevNow === null) prevNow = now;
      const dt = Math.min(now - prevNow, 32) / 1000;
      prevNow  = now;
      idlePosRef.current += IDLE_PPS * dt;
      if (idlePosRef.current >= IDLE_TOTAL - frameH) idlePosRef.current -= IDLE_TOTAL - frameH;
      if (trackRef.current)
        trackRef.current.style.transform = `translateY(${startOffset + idlePosRef.current}px)`;
      idleRafRef.current = requestAnimationFrame(idle);
    });
  }

  // ── Спин ──────────────────────────────────────────────────────────────────
  function buildSpinTrack(winnerName) {
    if (!trackRef.current) return {finalY: 0, startY: 0};
    const dur    = Math.max(1, spinDuration || 4);
    const travel = PX_PER_SEC * dur;
    const ahead  = Math.ceil(travel / ITEM_H);
    const winPos = 3;
    const total  = winPos + ahead + 6;

    const cells = Array.from({length: total}, () =>
      items[Math.floor(Math.random() * items.length)]
    );
    cells[winPos] = {name: winnerName};

    trackRef.current.innerHTML = "";
    cells.forEach((item, i) => trackRef.current.appendChild(makeItem(item, i === winPos)));

    const centerOff = frameH / 2 - ITEM_H / 2;
    const finalY    = -(winPos * ITEM_H) + centerOff;
    const startY    = finalY - travel;
    return {finalY, startY};
  }

  function doSpin() {
    if (spinRef.current || !items.length) return;
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(idleRafRef.current);
    spinRef.current = true;
    onWinner(null, true);

    const winner           = items[Math.floor(Math.random() * items.length)];
    const {finalY, startY} = buildSpinTrack(winner.name || winner);

    if (trackRef.current) trackRef.current.style.transform = `translateY(${startY}px)`;

    let pos     = startY;
    let prevNow = null;

    // Фаза 1: линейный скролл вниз до finalY
    rafRef.current = requestAnimationFrame(function phase1(now) {
      if (prevNow === null) prevNow = now;
      const dt = Math.min(now - prevNow, 32) / 1000;
      prevNow  = now;
      pos += PX_PER_SEC * dt;
      if (pos < finalY) {
        if (trackRef.current) trackRef.current.style.transform = `translateY(${pos}px)`;
        rafRef.current = requestAnimationFrame(phase1);
      } else {
        // Фаза 2: easeOut торможение до finalY → стоп
        const brakeFrom = pos;
        const t0 = performance.now();
        rafRef.current = requestAnimationFrame(function phase2(now2) {
          const t = Math.min((now2 - t0) / BRAKE_MS, 1);
          const e = 1 - Math.pow(1 - t, 3);
          const y = brakeFrom + (finalY - brakeFrom) * e;
          if (trackRef.current) trackRef.current.style.transform = `translateY(${y}px)`;
          if (t < 1) { rafRef.current = requestAnimationFrame(phase2); return; }
          if (trackRef.current) trackRef.current.style.transform = `translateY(${finalY}px)`;
          spinRef.current = false;
          onWinner(winner, false);
        });
      }
    });
  }

  useEffect(() => {
    if (!items.length) return;
    buildIdleTrack();
    idlePosRef.current = 0;
    startIdle();
    return () => { cancelAnimationFrame(idleRafRef.current); };
  }, [items.length]);

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current);
    cancelAnimationFrame(idleRafRef.current);
  }, []);

  const markerH = ITEM_H + 2;

  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",width:"100%",gap:"0"}}>
      <div style={{
        position:"relative",
        width:"min(360px, 90%)",
        height:`${frameH}px`,
        overflow:"hidden",
        border:`1px solid ${borderCol}`,
        borderRadius:"var(--radius)",
        background:cardBg,
      }}>
        <div style={{position:"absolute",top:0,left:0,right:0,height:"90px",
          background:`linear-gradient(to bottom,${cardBg} 20%,transparent)`,
          zIndex:2,pointerEvents:"none"}}/>
        <div style={{position:"absolute",bottom:0,left:0,right:0,height:"90px",
          background:`linear-gradient(to top,${cardBg} 20%,transparent)`,
          zIndex:2,pointerEvents:"none"}}/>
        <div style={{
          position:"absolute",
          top:`${(frameH - markerH) / 2}px`,
          left:"12px",right:"12px",
          height:`${markerH}px`,
          border:`1.5px solid ${borderCol}`,
          borderRadius:"var(--radius)",
          zIndex:3,pointerEvents:"none",
        }}/>
        <div ref={trackRef} style={{position:"absolute",top:0,left:0,right:0}}/>
      </div>
    </div>
  );
}

// ─── WheelOrSlot — переключатель между колесом и слотом ──────────────────────
// Принимает те же пропсы что FortuneWheel + SpinButton + wheelStyle
function WheelOrSlot({
  items, onWinner, activeIdx, onActiveIdx,
  svgSize, spinCtrlRef, spinDuration, synthwave,
  wheelStyle,
  spinning,
  hasSpun,
}) {
  if (!wheelStyle || wheelStyle === "wheel") {
    return (
      <>
        <FortuneWheel
          items={items}
          onWinner={onWinner}
          activeIdx={activeIdx}
          onActiveIdx={onActiveIdx}
          svgSize={svgSize}
          spinCtrlRef={spinCtrlRef}
          spinDuration={spinDuration}
          synthwave={synthwave}/>
        {/* Кнопка всегда в DOM чтобы колесо не прыгало; скрывается после первого спина */}
        <div style={{width:"220px",flexShrink:0,marginTop:"0.75rem",visibility:hasSpun?"hidden":"visible",pointerEvents:hasSpun?"none":"auto"}}>
          <SpinButton spinCtrlRef={spinCtrlRef} spinning={spinning} synthwave={synthwave}/>
        </div>
      </>
    );
  }
  // slot mode — кнопка всегда видна
  return (
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",width:"100%",gap:"0.75rem"}}>
      <SlotReel
        items={items}
        onWinner={onWinner}
        spinCtrlRef={spinCtrlRef}
        spinDuration={spinDuration}
        synthwave={synthwave}/>
      <div style={{width:"min(360px, 90%)",flexShrink:0}}>
        <SpinButton spinCtrlRef={spinCtrlRef} spinning={spinning} synthwave={synthwave} slotMode={true}/>
      </div>
    </div>
  );
}


// ─── WinnerCard — карточка выпавшей игры со ссылками ─────────────────────────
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

function WinnerCard({winner, onConfirm, onReroll, onRerollDev, devLabel, isPeek, rerolling, onBackToWinner, hasSpun}) {
  if (!winner) return null;
  const name = winner.name || "";
  const isDark = document.documentElement.classList.contains("dark");

  // Если задана произвольная ссылка (GOG, itch.io, …) — используем её.
  // Если есть appid — Steam. Иначе — поиск Steam.
  const hasCustomUrl = !!winner.url;
  const hasSteam     = !!winner.appid;

  const steamUrl = hasSteam
    ? `https://store.steampowered.com/app/${winner.appid}`
    : (!hasCustomUrl ? `https://store.steampowered.com/search/?term=${encodeURIComponent(name)}` : null);
  const hltbUrl = winner.hltb_id
    ? `https://howlongtobeat.com/game/${winner.hltb_id}`
    : `https://howlongtobeat.com/?q=${encodeURIComponent(name)}`;
  const wikiUrl = hasSteam
    ? `https://www.pcgamingwiki.com/api/appid.php?appid=${winner.appid}`
    : `https://www.pcgamingwiki.com/w/index.php?search=${encodeURIComponent(name)}`;

  // Определяем лейбл и эмодзи для кнопки внешней ссылки
  function customLinkMeta(url) {
    if (!url) return {emoji:"🔗", label:"Сайт"};
    if (url.includes("gog.com"))    return {emoji:"👾", label:"GOG"};
    if (url.includes("itch.io"))    return {emoji:"🎮", label:"itch.io"};
    if (url.includes("epicgames"))  return {emoji:"⚡", label:"Epic"};
    if (url.includes("ubisoft"))    return {emoji:"🛡", label:"Ubisoft"};
    if (url.includes("ea.com"))     return {emoji:"🎯", label:"EA"};
    return {emoji:"🔗", label:"Сайт"};
  }
  const customMeta = customLinkMeta(winner.url);

  // Steam header image
  const coverUrl = winner.header_image ||
    (hasSteam ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${winner.appid}/header.jpg` : null);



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
        {/* Внешняя ссылка (GOG, itch.io и т.п.) — только если нет Steam */}
        {hasCustomUrl && (
          <LinkBtn href={winner.url} emoji={customMeta.emoji} label={customMeta.label}
            bg={isDark?"rgba(128,96,255,0.08)":"rgba(112,96,180,0.08)"}
            color="var(--accent3)" border={isDark?"rgba(128,96,255,0.25)":"rgba(112,96,180,0.2)"}/>
        )}
        {/* Steam — только если есть appid или нет кастомной ссылки */}
        {steamUrl && (
          <LinkBtn href={steamUrl} emoji="🎮" label="Steam"
            bg={isDark?"rgba(0,212,240,0.06)":"rgba(74,127,165,0.07)"}
            color="var(--accent)" border={isDark?"rgba(0,212,240,0.2)":"rgba(74,127,165,0.2)"}/>
        )}
        <LinkBtn href={hltbUrl} emoji="⏱" label="HLTB"
          bg="var(--amber-bg)" color="var(--amber)" border="rgba(176,112,32,0.25)"/>
        <LinkBtn href={wikiUrl} emoji="📖" label="PCGWiki"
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
        {hasSpun && onRerollDev && (
          <Btn onClick={onRerollDev} color="ghost" style={{width:"100%",padding:"0.65rem"}}
            disabled={rerolling}>
            {rerolling ? "Загружаем новый список…" : "↺ Крутить ещё раз"}
          </Btn>
        )}
        {hasSpun && onReroll && (
          <Btn onClick={onReroll} color="ghost" style={{width:"100%",padding:"0.65rem",opacity:onRerollDev?0.5:1}}
            disabled={rerolling}>
            {rerolling ? "Загружаем новый список…" : onRerollDev ? `↺ Без смены ${devLabel || "разработчика"}` : "↺ Крутить ещё раз"}
          </Btn>
        )}
      </div>
    </div>
  );
}

// ─── FiltersModal — отдельный компонент чтобы не пересоздаваться при рендере ─
// ─── Shared UI helpers — top-level to prevent focus loss on re-render ─────────
const BORDER = "1px solid var(--border)";

const FL = ({children}) => (
  <div style={{fontFamily:"var(--font-mono)",fontSize:"0.55rem",letterSpacing:"0.2em",
    color:"var(--text3)",textTransform:"uppercase",marginBottom:"0.45rem"}}>{children}</div>
);
const numSt = {
  width:"72px", padding:"0.3rem 0.5rem", background:"var(--bg2)",
  border:"1px solid var(--border2)", borderRadius:"var(--radius)",
  color:"var(--text)", fontFamily:"var(--font-mono)", fontSize:"0.82rem",
  textAlign:"center", outline:"none",
};
const inpSt = {
  width:"100%", padding:"0.35rem 0.6rem", background:"var(--bg2)",
  border:"1px solid var(--border2)", borderRadius:"var(--radius)",
  color:"var(--text)", fontSize:"0.8rem", outline:"none",
};
const Tog = ({label, hint, checked, onChange}) => (
  <label style={{display:"flex",alignItems:"center",justifyContent:"space-between",
    gap:"0.5rem",padding:"0.45rem 0",cursor:"pointer",userSelect:"none",
    borderBottom:"1px solid var(--border)"}}>
    <div>
      <div style={{fontSize:"0.82rem",color:"var(--text)"}}>{label}</div>
      {hint && <div style={{fontSize:"0.65rem",color:"var(--text3)",marginTop:"0.1rem"}}>{hint}</div>}
    </div>
    <div onClick={onChange}
      style={{width:"32px",height:"18px",borderRadius:"9px",flexShrink:0,
        background:checked?"var(--accent)":"var(--border2)",position:"relative",cursor:"pointer",transition:"background .2s"}}>
      <div style={{position:"absolute",top:"2px",left:checked?"16px":"2px",
        width:"14px",height:"14px",borderRadius:"50%",background:"#fff",
        transition:"left .2s",boxShadow:"0 1px 3px rgba(0,0,0,0.3)"}}/>
    </div>
  </label>
);

// DatePicker: год / месяц / день независимо, любая комбинация
const DatePicker = ({label, val, onChange}) => {
  const months = ["Янв","Фев","Мар","Апр","Май","Июн","Июл","Авг","Сен","Окт","Ноя","Дек"];
  const selStyle = {
    padding:"0.3rem 0.45rem", background:"var(--bg2)",
    border:"1px solid var(--border2)", borderRadius:"var(--radius)",
    color:"var(--text)", fontSize:"0.8rem", outline:"none", cursor:"pointer",
  };
  const hasSomething = val.y || val.m || val.d;
  const daysInMonth = (val.y && val.m)
    ? new Date(parseInt(val.y), parseInt(val.m), 0).getDate()
    : 31;
  const preview = [
    val.d ? val.d : null,
    val.m ? months[parseInt(val.m)-1] : null,
    val.y ? val.y : null,
  ].filter(Boolean).join(" ");
  return (
    <div>
      <div style={{fontSize:"0.72rem",color:"var(--text3)",marginBottom:"0.4rem",fontFamily:"var(--font-mono)"}}>{label}</div>
      <div style={{display:"flex",gap:"0.35rem",alignItems:"center",flexWrap:"wrap"}}>
        <select value={val.d} onChange={e=>onChange({...val,d:e.target.value})} style={selStyle}>
          <option value="">День</option>
          {Array.from({length:daysInMonth},(_,i)=>i+1).map(d=>(
            <option key={d} value={String(d).padStart(2,"0")}>{d}</option>
          ))}
        </select>
        <select value={val.m} onChange={e=>onChange({...val,m:e.target.value})} style={selStyle}>
          <option value="">Месяц</option>
          {months.map((m,i)=><option key={i+1} value={String(i+1).padStart(2,"0")}>{m}</option>)}
        </select>
        <input type="number" placeholder="Год" value={val.y}
          min={1997} max={2027} step={1}
          onChange={e=>{
            const v = e.target.value;
            if(v===""||(/^\d{0,4}$/.test(v)&&(v===""||parseInt(v)<=2027)))
              onChange({...val,y:v});
          }}
          style={{...numSt,width:"76px"}}
          onFocus={e=>e.target.style.borderColor="var(--accent)"}
          onBlur={e=>{
            e.target.style.borderColor="var(--border2)";
            const v=parseInt(val.y);
            if(!isNaN(v)) onChange({...val,y:String(Math.max(1997,Math.min(2027,v)))});
          }}/>
        {/* Быстрые кнопки часто используемых годов */}
        <div style={{display:"flex",gap:"0.2rem",flexWrap:"wrap"}}>
          {[2000,2010,2015,2020,2024].map(y=>(
            <button key={y} onClick={()=>onChange({...val,y:String(y)})}
              style={{padding:"0.15rem 0.35rem",borderRadius:"4px",border:"1px solid var(--border)",
                background:val.y===String(y)?"var(--accent)":"transparent",
                color:val.y===String(y)?"var(--bg)":"var(--text3)",
                fontSize:"0.62rem",fontFamily:"var(--font-mono)",cursor:"pointer"}}>
              {y}
            </button>
          ))}
        </div>
        {hasSomething && (
          <button onClick={()=>onChange({y:"",m:"",d:""})}
            style={{background:"none",border:"none",color:"var(--text3)",cursor:"pointer",fontSize:"0.85rem",lineHeight:1}}>✕</button>
        )}
      </div>
      {hasSomething && (
        <div style={{marginTop:"0.25rem",fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--accent)",opacity:0.8}}>{preview}</div>
      )}
    </div>
  );
};

const Row = ({label, hint, children}) => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"1rem",padding:"0.75rem 0",borderBottom:"1px solid var(--border)"}}>
    <div>
      <div style={{fontSize:"0.9rem",color:"var(--text)"}}>{label}</div>
      {hint && <div style={{fontSize:"0.72rem",color:"var(--text3)",marginTop:"0.15rem"}}>{hint}</div>}
    </div>
    <div style={{display:"flex",alignItems:"center",gap:"0.75rem",flexShrink:0}}>{children}</div>
  </div>
);



const ModeSwitch = ({mode, setMode, labelAnd="все", labelOr="хотя бы один"}) => (
  <div style={{display:"flex",gap:"0.4rem",alignItems:"center",marginBottom:"0.6rem"}}>
    {["and","or"].map(m=>(
      <button key={m} onClick={()=>setMode(m)}
        style={{padding:"0.2rem 0.65rem",borderRadius:"20px",fontSize:"0.7rem",
          border:"1px solid",fontFamily:"var(--font-mono)",cursor:"pointer",transition:"all .15s",
          background:mode===m?"var(--accent)":"transparent",
          borderColor:mode===m?"var(--accent)":"var(--border2)",
          color:mode===m?"var(--bg)":"var(--text3)"}}>
        {m.toUpperCase()}
      </button>
    ))}
    <span style={{fontSize:"0.62rem",color:"var(--text3)"}}>{mode==="and"?labelAnd:labelOr}</span>
  </div>
);

const TagCloud = ({items, stateOf, onToggle}) => (
  <div style={{display:"flex",flexWrap:"wrap",gap:"0.25rem"}}>
    {items.map(item=>{
      const st=stateOf(item);
      return (
        <button key={item} onClick={()=>onToggle(item)}
          style={{padding:"0.2rem 0.55rem",borderRadius:"20px",fontSize:"0.72rem",
            cursor:"pointer",border:"1px solid",transition:"all .12s",fontFamily:"var(--font-body)",
            background:st==="and"?"var(--accent)":st==="or"?"var(--green)":"transparent",
            borderColor:st==="and"?"var(--accent)":st==="or"?"var(--green)":"var(--border)",
            color:st?"var(--bg)":"var(--text2)"}}>
          {item}
        </button>
      );
    })}
  </div>
);

const AutocompleteField = ({label, selected, onClear, query, setQuery, results, onSelect}) => (
  <div>
    <FL>{label}</FL>
    {selected ? (
      <div style={{display:"flex",alignItems:"center",gap:"0.4rem",padding:"0.4rem 0.7rem",
        background:"var(--blue-bg)",border:"1px solid var(--accent)",borderRadius:"var(--radius)"}}>
        <span style={{flex:1,fontSize:"0.85rem",color:"var(--accent)",overflow:"hidden",
          textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{selected}</span>
        <button onClick={onClear}
          style={{background:"none",border:"none",color:"var(--text3)",cursor:"pointer",fontSize:"1rem"}}>✕</button>
      </div>
    ) : (
      <div style={{position:"relative"}}>
        <input placeholder={`поиск ${label.toLowerCase()}…`} value={query}
          onChange={e=>setQuery(e.target.value)} style={inpSt}
          onFocus={e=>e.target.style.borderColor="var(--accent)"}
          onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
        {results.length>0 && (
          <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:10,
            background:"var(--card)",border:BORDER,borderRadius:"var(--radius)",
            maxHeight:"200px",overflowY:"auto",boxShadow:"var(--shadow-md)"}}>
            {results.map(r=>(
              <div key={r} onClick={()=>onSelect(r)}
                style={{padding:"0.5rem 0.75rem",fontSize:"0.82rem",cursor:"pointer",borderBottom:BORDER}}
                onMouseEnter={e=>e.currentTarget.style.background="var(--bg2)"}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>{r}</div>
            ))}
          </div>
        )}
      </div>
    )}
  </div>
);

// ─── DualRangeSlider — кастомный двойной слайдер через drag ─────────────────
function DualRangeSlider({min=0, max=100, step=5, valMin, valMax, onChangeMin, onChangeMax, unit="%", formatMax, formatMin}) {
  const trackRef    = useRef(null);
  const dragging    = useRef(null);   // 'min' | 'max' | null
  // Актуальные значения в ref — чтобы onMove не имел stale closure
  const valMinRef   = useRef(valMin);
  const valMaxRef   = useRef(valMax);
  const onMinRef    = useRef(onChangeMin);
  const onMaxRef    = useRef(onChangeMax);
  useEffect(() => { valMinRef.current = valMin; }, [valMin]);
  useEffect(() => { valMaxRef.current = valMax; }, [valMax]);
  useEffect(() => { onMinRef.current  = onChangeMin; }, [onChangeMin]);
  useEffect(() => { onMaxRef.current  = onChangeMax; }, [onChangeMax]);

  const snap  = v => Math.round(v / step) * step;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function getPct(clientX) {
    const rect = trackRef.current.getBoundingClientRect();
    return clamp((clientX - rect.left) / rect.width, 0, 1);
  }

  function pickHandle(clientX) {
    const pct = getPct(clientX);
    const val = min + pct * (max - min);
    const dMin = Math.abs(val - valMinRef.current);
    const dMax = Math.abs(val - valMaxRef.current);
    // При равном расстоянии: если тянем вправо от обеих — берём max, влево — min
    if (dMin === dMax) return val > valMinRef.current ? 'max' : 'min';
    return dMin < dMax ? 'min' : 'max';
  }

  function startDrag(e) {
    e.preventDefault();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    dragging.current = pickHandle(clientX);

    const onMove = ev => {
      const cx  = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const raw = snap(clamp(min + getPct(cx) * (max - min), min, max));
      if (dragging.current === 'min') {
        onMinRef.current(clamp(raw, min, valMaxRef.current));
      } else {
        onMaxRef.current(clamp(raw, valMinRef.current, max));
      }
    };
    const onUp = () => {
      dragging.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup',   onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend',  onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
    window.addEventListener('touchmove', onMove, {passive:false});
    window.addEventListener('touchend',  onUp);
  }

  const pctMin = (valMin - min) / (max - min) * 100;
  const pctMax = (valMax - min) / (max - min) * 100;

  const thumbStyle = {
    position:'absolute', top:'50%', transform:'translate(-50%,-50%)',
    width:'16px', height:'16px', borderRadius:'50%',
    background:'var(--accent)',
    border:'2px solid var(--bg)',
    boxShadow:'0 0 0 2px var(--accent)',
    cursor:'grab', userSelect:'none', touchAction:'none',
    zIndex:2,
  };

  const fmtMax = formatMax ? formatMax(valMax) : (valMax >= max ? '∞' : valMax + unit);
  const fmtMin = formatMin ? formatMin(valMin) : valMin + unit;

  return (
    <div>
      {/* Значения */}
      <div style={{display:'flex', justifyContent:'space-between', marginBottom:'0.6rem'}}>
        <span style={{fontFamily:'var(--font-mono)', fontSize:'0.82rem', color:'var(--accent)', fontWeight:600}}>{fmtMin}</span>
        <span style={{fontFamily:'var(--font-mono)', fontSize:'0.82rem', color:valMax>=max?'var(--text3)':'var(--accent)', fontWeight:600}}>{fmtMax}</span>
      </div>
      {/* Трек */}
      <div ref={trackRef} onMouseDown={startDrag} onTouchStart={startDrag}
        style={{position:'relative', height:'20px', display:'flex', alignItems:'center', cursor:'pointer'}}>
        <div style={{position:'absolute', left:0, right:0, height:'4px', background:'var(--border2)', borderRadius:'2px'}}/>
        <div style={{position:'absolute', left:`${pctMin}%`, width:`${pctMax-pctMin}%`, height:'4px', background:'var(--accent)', borderRadius:'2px'}}/>
        <div style={{...thumbStyle, left:`${pctMin}%`}}/>
        <div style={{...thumbStyle, left:`${pctMax}%`}}/>
      </div>
      {/* Шкала */}
      <div style={{display:'flex', justifyContent:'space-between', fontFamily:'var(--font-mono)', fontSize:'0.58rem', color:'var(--text3)', marginTop:'0.35rem'}}>
        <span>{min}</span>
        <span>{Math.round((min+max)/4)}</span>
        <span>{Math.round((min+max)/2)}</span>
        <span>{Math.round((min+max)*3/4)}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

function FiltersModal({
  onClose, onApply, loading,
  // Теги
  tags, tagSearch, setTagSearch, tagMode, setTagMode, selTags, setSelTags, selTagsOr, setSelTagsOr,
  // Жанры
  genres, genreSearch, setGenreSearch, genreMode, setGenreMode, selGenres, setSelGenres, selGenresOr, setSelGenresOr,
  // Языки
  languages, langSearch, setLangSearch, selLanguages, setSelLanguages, filterJunkLangs, setFilterJunkLangs,
  // Диапазоны
  yearFrom, setYearFrom, yearTo, setYearTo,
  reviewMin, setReviewMin, reviewMax, setReviewMax, hltbMin, setHltbMin, hltbMax, setHltbMax,
  priceMin, setPriceMin, priceMax, setPriceMax,
  // Авторы (selDevs/selPub — из родителя, query/results — локальные)
  selDevs, setSelDevs, selPub, setSelPub,
  // Исключённые теги
  excludeTags, setExcludeTags,
  // Количество отзывов
  reviewsMin, setReviewsMin, reviewsMax, setReviewsMax,
  // Галки
  requireHltb, setRequireHltb, requireReview, setRequireReview,
  excludeFree, setExcludeFree, pureRandom, setPureRandom,
  // Количество игр в колесе
  wheelSize, setWheelSize,
  // Состояние
  filterTab, setFilterTab, activeFilterCount, clearAllFilters,
  // JSON-вкладка
  buildConfig, onApplyJson,
}) {
  const BORDER = "1px solid var(--border)";

  // Локальный state для автодополнения — не поднимаем наверх,
  // чтобы ввод в input не вызывал ре-рендер родителя и не сбрасывал фокус
  const [devQuery,   setDevQuery]   = useState("");
  const [devResults, setDevResults] = useState([]);
  const [pubQuery,   setPubQuery]   = useState("");
  const [pubResults, setPubResults] = useState([]);
  // Локальный поиск для exclude_tags
  const [exTagSearch, setExTagSearch] = useState("");
  const devTimerRef = useRef(null);
  const pubTimerRef = useRef(null);

  // ── JSON-вкладка: вставленный текст + статус применения ─────────────────
  const [jsonInput,   setJsonInput]   = useState("");
  const [jsonStatus,  setJsonStatus]  = useState(null); // {ok:bool, msg:string} | null
  const [jsonCopied,  setJsonCopied]  = useState(false);

  const currentConfigStr = filterTab === "json" && buildConfig
    ? JSON.stringify(buildConfig(), null, 2)
    : "";

  function handleCopyConfig() {
    if (!currentConfigStr) return;
    navigator.clipboard?.writeText(currentConfigStr).then(() => {
      setJsonCopied(true);
      setTimeout(() => setJsonCopied(false), 1500);
    }).catch(() => {});
  }

  function handleApplyJson() {
    if (!jsonInput.trim()) { setJsonStatus({ok:false, msg:"Вставь JSON в поле выше"}); return; }
    try {
      const parsed = JSON.parse(jsonInput);
      onApplyJson?.(parsed);
      setJsonStatus({ok:true, msg:"Фильтры обновлены из JSON"});
    } catch (e) {
      setJsonStatus({ok:false, msg:"Невалидный JSON: " + e.message});
    }
  }

  useEffect(() => {
    clearTimeout(devTimerRef.current);
    if (!devQuery.trim()) { setDevResults([]); return; }
    devTimerRef.current = setTimeout(async () => {
      const res = await api("GET", `/game/meta/search_developers?q=${encodeURIComponent(devQuery)}&limit=30`).catch(()=>[]);
      setDevResults(res);
    }, 300);
  }, [devQuery]);

  useEffect(() => {
    clearTimeout(pubTimerRef.current);
    if (!pubQuery.trim()) { setPubResults([]); return; }
    pubTimerRef.current = setTimeout(async () => {
      const res = await api("GET", `/game/meta/search_publishers?q=${encodeURIComponent(pubQuery)}&limit=30`).catch(()=>[]);
      setPubResults(res);
    }, 300);
  }, [pubQuery]);

  useEffect(() => {
    const fn = e => { if(e.key==="Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [onClose]);

  const filteredTags   = tags.filter(t=>t.toLowerCase().includes(tagSearch.toLowerCase()));
  const filteredGenres = genres.filter(g=>g.toLowerCase().includes(genreSearch.toLowerCase()));
  const filteredLangs  = languages.filter(l=>l.toLowerCase().includes(langSearch.toLowerCase()));

  function toggleTag(tag) {
    if (tagMode==="and") {
      setSelTags(p=>p.includes(tag)?p.filter(t=>t!==tag):[...p,tag]);
      setSelTagsOr(p=>p.filter(t=>t!==tag));
    } else {
      setSelTagsOr(p=>p.includes(tag)?p.filter(t=>t!==tag):[...p,tag]);
      setSelTags(p=>p.filter(t=>t!==tag));
    }
  }
  function tagState(tag) {
    if (selTags.includes(tag))   return "and";
    if (selTagsOr.includes(tag)) return "or";
    return null;
  }
  function toggleGenre(g) {
    if (genreMode==="and") {
      setSelGenres(p=>p.includes(g)?p.filter(x=>x!==g):[...p,g]);
      setSelGenresOr(p=>p.filter(x=>x!==g));
    } else {
      setSelGenresOr(p=>p.includes(g)?p.filter(x=>x!==g):[...p,g]);
      setSelGenres(p=>p.filter(x=>x!==g));
    }
  }
  function genreState(g) {
    if (selGenres.includes(g))   return "and";
    if (selGenresOr.includes(g)) return "or";
    return null;
  }

  const TABS = [
    {id:"ranges",label:"Числа"},
    {id:"tags",  label:"Теги"},
    {id:"genres",label:"Жанры"},
    {id:"langs", label:"Языки"},
    {id:"devpub",label:"Авторы"},
    {id:"extra", label:"Прочее"},
    {id:"json",  label:"JSON"},
  ];
  return (
    <div onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}
      style={{position:"fixed",inset:0,background:"var(--overlay)",zIndex:2000,
        display:"flex",alignItems:"center",justifyContent:"center",padding:"1.5rem",animation:"fadeIn .2s ease"}}>
      <div onMouseDown={e=>e.stopPropagation()}
        style={{width:"100%",maxWidth:"720px",height:"82vh",background:"var(--card)",
          border:"1px solid var(--border2)",borderRadius:"calc(var(--radius)*1.5)",
          display:"flex",flexDirection:"column",boxShadow:"var(--shadow-md)",animation:"modalIn .25s ease"}}>

        {/* Шапка */}
        <div style={{padding:"1rem 1.25rem",borderBottom:BORDER,flexShrink:0,
          display:"flex",alignItems:"center",justifyContent:"space-between",gap:"1rem"}}>
          <div style={{display:"flex",alignItems:"center",gap:"0.75rem"}}>
            <span style={{fontFamily:"var(--font-head)",fontSize:"1.1rem",fontWeight:600}}>Фильтры</span>
            {activeFilterCount>0 && (
              <span style={{padding:"0.15rem 0.5rem",background:"var(--accent)",color:"var(--bg)",
                borderRadius:"10px",fontFamily:"var(--font-mono)",fontSize:"0.62rem",fontWeight:600}}>
                {activeFilterCount}
              </span>
            )}
          </div>
          <div style={{display:"flex",gap:"0.6rem",alignItems:"center"}}>
            {activeFilterCount>0 && (
              <button onClick={clearAllFilters}
                style={{background:"none",border:"none",color:"var(--accent2)",fontSize:"0.78rem",cursor:"pointer",fontFamily:"var(--font-body)"}}>
                Сбросить всё
              </button>
            )}
            <button onClick={onClose}
              style={{background:"none",border:"none",color:"var(--text3)",fontSize:"1.2rem",cursor:"pointer",lineHeight:1}}>✕</button>
          </div>
        </div>

        {/* Вкладки */}
        <div style={{display:"flex",borderBottom:BORDER,flexShrink:0,overflowX:"auto"}}>
          {TABS.map(tab=>(
            <button key={tab.id} onClick={()=>setFilterTab(tab.id)}
              style={{padding:"0.6rem 1rem",border:"none",background:"none",
                fontFamily:"var(--font-mono)",fontSize:"0.72rem",cursor:"pointer",whiteSpace:"nowrap",
                borderBottom:`2px solid ${filterTab===tab.id?"var(--accent)":"transparent"}`,
                color:filterTab===tab.id?"var(--accent)":"var(--text3)",transition:"all .15s"}}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Содержимое */}
        <div style={{flex:1,overflowY:"auto",padding:"1.1rem 1.25rem",display:"flex",flexDirection:"column",gap:"1.2rem"}}>

          {filterTab==="ranges" && (<>
            <div>
              <FL>Игр в колесе — {wheelSize}</FL>
              <input type="range" min={4} max={32} step={2} value={wheelSize}
                onChange={e=>setWheelSize(parseInt(e.target.value))}
                style={{width:"100%",accentColor:"var(--accent)",marginBottom:"0.2rem"}}/>
              <div style={{display:"flex",justifyContent:"space-between",fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--text3)"}}>
                <span>4</span><span>32</span>
              </div>
              <div style={{fontSize:"0.62rem",color:"var(--text3)",marginTop:"0.3rem",fontFamily:"var(--font-mono)"}}>
                Защита от неудач работает при любом значении
              </div>
            </div>
            <div>
              <FL>Дата выпуска — от</FL>
              <DatePicker label="От" val={yearFrom} onChange={setYearFrom}/>
            </div>
            <div>
              <FL>Дата выпуска — до</FL>
              <DatePicker label="До" val={yearTo} onChange={setYearTo}/>
            </div>
            <div>
              <FL>Оценка Steam, %</FL>
              <DualRangeSlider
                min={0} max={100} step={5}
                valMin={parseInt(reviewMin||0)}
                valMax={parseInt(reviewMax||100)}
                onChangeMin={v=>setReviewMin(v===0?"":String(v))}
                onChangeMax={v=>setReviewMax(v===100?"":String(v))}
                unit="%"
                formatMax={v=>v>=100?"∞":v+"%"}/>
              {(reviewMin||reviewMax) && (
                <button onClick={()=>{setReviewMin("");setReviewMax("");}}
                  style={{marginTop:"0.25rem",background:"none",border:"none",color:"var(--text3)",
                    fontSize:"0.65rem",cursor:"pointer",fontFamily:"var(--font-mono)",padding:0}}>
                  сбросить
                </button>
              )}
            </div>
            <div>
              <FL>Количество отзывов Steam</FL>
              <div style={{display:"flex",gap:"0.5rem",alignItems:"center",flexWrap:"wrap"}}>
                <input type="number" min="0" placeholder="от"
                  value={reviewsMin} onChange={e=>setReviewsMin(e.target.value)}
                  style={{...numSt,width:"90px"}}
                  onFocus={e=>e.target.style.borderColor="var(--accent)"}
                  onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
                <span style={{color:"var(--text3)",fontSize:"0.8rem"}}>—</span>
                <input type="number" min="0" placeholder="до"
                  value={reviewsMax} onChange={e=>setReviewsMax(e.target.value)}
                  style={{...numSt,width:"90px"}}
                  onFocus={e=>e.target.style.borderColor="var(--accent)"}
                  onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
                {(reviewsMin||reviewsMax) && (
                  <button onClick={()=>{setReviewsMin("");setReviewsMax("");}}
                    style={{background:"none",border:"none",color:"var(--text3)",fontSize:"0.85rem",cursor:"pointer",lineHeight:1}}>✕</button>
                )}
              </div>
              <div style={{fontSize:"0.6rem",color:"var(--text3)",marginTop:"0.3rem",fontFamily:"var(--font-mono)"}}>
                Пусто = без ограничений. Пример: от 10 до 500 — нишевые игры
              </div>
            </div>
            <div>
              <FL>Время прохождения HLTB, ч</FL>
              <DualRangeSlider
                min={0} max={200} step={1}
                valMin={parseInt(hltbMin||0)}
                valMax={parseInt(hltbMax||200)}
                onChangeMin={v=>setHltbMin(v===0?"":String(v))}
                onChangeMax={v=>setHltbMax(v===200?"":String(v))}
                unit="ч"
                formatMax={v=>v>=200?"∞":v+"ч"}/>
              {(hltbMin||hltbMax) && (
                <button onClick={()=>{setHltbMin("");setHltbMax("");}}
                  style={{marginTop:"0.25rem",background:"none",border:"none",color:"var(--text3)",
                    fontSize:"0.65rem",cursor:"pointer",fontFamily:"var(--font-mono)",padding:0}}>
                  сбросить
                </button>
              )}
              <div style={{fontSize:"0.6rem",color:"var(--text3)",marginTop:"0.3rem",fontFamily:"var(--font-mono)"}}>
                «до» — строгий: игры без данных HLTB не пройдут
              </div>
            </div>
            <div>
              <FL>Цена, USD</FL>
              <DualRangeSlider
                min={0} max={100} step={1}
                valMin={parseInt(priceMin||0)}
                valMax={parseInt(priceMax||100)}
                onChangeMin={v=>setPriceMin(v===0?"":String(v))}
                onChangeMax={v=>setPriceMax(v===100?"":String(v))}
                unit="$"
                formatMin={v=>"$"+v}
                formatMax={v=>v>=100?"∞":"$"+v}/>
              {(priceMin||priceMax) && (
                <button onClick={()=>{setPriceMin("");setPriceMax("");}}
                  style={{marginTop:"0.25rem",background:"none",border:"none",color:"var(--text3)",
                    fontSize:"0.65rem",cursor:"pointer",fontFamily:"var(--font-mono)",padding:0}}>
                  сбросить
                </button>
              )}
            </div>
          </>)}

          {filterTab==="tags" && (<>
            <ModeSwitch mode={tagMode} setMode={setTagMode}/>
            <input placeholder="поиск тега…" value={tagSearch}
              onChange={e=>setTagSearch(e.target.value)} style={inpSt}
              onFocus={e=>e.target.style.borderColor="var(--accent)"}
              onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
            {(selTags.length>0||selTagsOr.length>0) && (
              <div style={{fontSize:"0.66rem",color:"var(--text3)",fontFamily:"var(--font-mono)",lineHeight:1.7}}>
                {selTags.length>0   && <div>AND: {selTags.join(", ")}</div>}
                {selTagsOr.length>0 && <div style={{color:"var(--green)"}}>OR: {selTagsOr.join(", ")}</div>}
              </div>
            )}
            <TagCloud items={filteredTags} stateOf={tagState} onToggle={toggleTag}/>
            {/* Исключить теги */}
            <div style={{borderTop:"1px solid var(--border)",paddingTop:"0.75rem",display:"flex",flexDirection:"column",gap:"0.5rem"}}>
              <div style={{fontFamily:"var(--font-mono)",fontSize:"0.55rem",letterSpacing:"0.2em",color:"var(--accent2)",textTransform:"uppercase"}}>Исключить теги</div>
              <input placeholder="поиск тега для исключения…" value={exTagSearch}
                onChange={e=>setExTagSearch(e.target.value)} style={inpSt}
                onFocus={e=>e.target.style.borderColor="var(--accent2)"}
                onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
              {excludeTags.length>0 && (
                <div style={{display:"flex",flexWrap:"wrap",gap:"0.25rem"}}>
                  {excludeTags.map(t=>(
                    <button key={t} onClick={()=>setExcludeTags(p=>p.filter(x=>x!==t))}
                      style={{padding:"0.2rem 0.55rem",borderRadius:"20px",fontSize:"0.72rem",cursor:"pointer",
                        border:"1px solid var(--accent2)",background:"var(--red-bg)",color:"var(--accent2)",
                        display:"flex",alignItems:"center",gap:"0.3rem"}}>
                      ✕ {t}
                    </button>
                  ))}
                </div>
              )}
              <TagCloud
                items={tags.filter(t=>t.toLowerCase().includes(exTagSearch.toLowerCase())&&!excludeTags.includes(t))}
                stateOf={t=>excludeTags.includes(t)?"and":null}
                onToggle={t=>setExcludeTags(p=>p.includes(t)?p.filter(x=>x!==t):[...p,t])}/>
            </div>
          </>)}

          {filterTab==="genres" && (<>
            <ModeSwitch mode={genreMode} setMode={setGenreMode}/>
            <input placeholder="поиск жанра…" value={genreSearch}
              onChange={e=>setGenreSearch(e.target.value)} style={inpSt}
              onFocus={e=>e.target.style.borderColor="var(--accent)"}
              onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
            {(selGenres.length>0||selGenresOr.length>0) && (
              <div style={{fontSize:"0.66rem",color:"var(--text3)",fontFamily:"var(--font-mono)",lineHeight:1.7}}>
                {selGenres.length>0   && <div>AND: {selGenres.join(", ")}</div>}
                {selGenresOr.length>0 && <div style={{color:"var(--green)"}}>OR: {selGenresOr.join(", ")}</div>}
              </div>
            )}
            <TagCloud items={filteredGenres} stateOf={genreState} onToggle={toggleGenre}/>
          </>)}

          {filterTab==="langs" && (<>
            <input placeholder="поиск языка…" value={langSearch}
              onChange={e=>setLangSearch(e.target.value)} style={inpSt}
              onFocus={e=>e.target.style.borderColor="var(--accent)"}
              onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
            <TagCloud
              items={filteredLangs}
              stateOf={l=>selLanguages.includes(l)?"and":null}
              onToggle={l=>setSelLanguages(p=>p.includes(l)?p.filter(x=>x!==l):[...p,l])}/>
            <div style={{borderTop:BORDER,paddingTop:"0.75rem"}}>
              <Tog label="Фильтр мусора"
                hint="Исключить игры с более чем 40 языками"
                checked={filterJunkLangs} onChange={()=>setFilterJunkLangs(v=>!v)}/>
            </div>
          </>)}

          {filterTab==="devpub" && (
            <div style={{display:"flex",flexDirection:"column",gap:"1.2rem"}}>
              {/* Несколько разработчиков */}
              <div>
                <FL>Разработчики (OR — игра хотя бы от одного)</FL>
                {selDevs.length>0 && (
                  <div style={{display:"flex",flexWrap:"wrap",gap:"0.25rem",marginBottom:"0.5rem"}}>
                    {selDevs.map(d=>(
                      <button key={d} onClick={()=>setSelDevs(p=>p.filter(x=>x!==d))}
                        style={{padding:"0.2rem 0.55rem",borderRadius:"20px",fontSize:"0.72rem",cursor:"pointer",
                          border:"1px solid var(--accent)",background:"var(--blue-bg)",color:"var(--accent)",
                          display:"flex",alignItems:"center",gap:"0.3rem"}}>
                        ✕ {d}
                      </button>
                    ))}
                  </div>
                )}
                <div style={{position:"relative"}}>
                  <input placeholder="поиск разработчика…" value={devQuery}
                    onChange={e=>setDevQuery(e.target.value)} style={inpSt}
                    onFocus={e=>e.target.style.borderColor="var(--accent)"}
                    onBlur={e=>e.target.style.borderColor="var(--border2)"}/>
                  {devResults.length>0 && (
                    <div style={{position:"absolute",top:"100%",left:0,right:0,zIndex:10,
                      background:"var(--card)",border:"1px solid var(--border)",borderRadius:"var(--radius)",
                      maxHeight:"200px",overflowY:"auto",boxShadow:"var(--shadow-md)"}}>
                      {devResults.filter(r=>!selDevs.includes(r)).map(r=>(
                        <div key={r} onClick={()=>{setSelDevs(p=>[...p,r]);setDevQuery("");setDevResults([]);}}
                          style={{padding:"0.5rem 0.75rem",fontSize:"0.82rem",cursor:"pointer",borderBottom:"1px solid var(--border)"}}
                          onMouseEnter={e=>e.currentTarget.style.background="var(--bg2)"}
                          onMouseLeave={e=>e.currentTarget.style.background="transparent"}>{r}</div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <AutocompleteField
                label="Издатель"
                selected={selPub} onClear={()=>{setSelPub("");setPubQuery("");}}
                query={pubQuery} setQuery={setPubQuery}
                results={pubResults}
                onSelect={p=>{setSelPub(p);setPubQuery("");setPubResults([]);}}/>
            </div>
          )}

          {filterTab==="extra" && (
            <div style={{display:"flex",flexDirection:"column"}}>
              <Tog label="Только с данными HLTB"    hint="Исключить игры без времени прохождения" checked={requireHltb}   onChange={()=>setRequireHltb(v=>!v)}/>
              <Tog label="Только с оценкой Steam"   hint="Исключить игры без рейтинга"            checked={requireReview} onChange={()=>setRequireReview(v=>!v)}/>
              <Tog label="Только платные"            hint="Исключить бесплатные и F2P игры"        checked={excludeFree}   onChange={()=>setExcludeFree(v=>!v)}/>
              <Tog label="Чистый рандом"             hint="Отключает защиту от неудач"             checked={pureRandom}    onChange={()=>setPureRandom(v=>!v)}/>
            </div>
          )}

          {filterTab==="json" && (
            <div style={{display:"flex",flexDirection:"column",gap:"1.2rem"}}>
              <div>
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"0.45rem"}}>
                  <FL>Текущий roll_config</FL>
                  <button onClick={handleCopyConfig}
                    style={{background:"none",border:"1px solid var(--border2)",borderRadius:"var(--radius)",
                      padding:"0.2rem 0.6rem",fontSize:"0.68rem",color:jsonCopied?"var(--green)":"var(--text2)",
                      cursor:"pointer",fontFamily:"var(--font-mono)",transition:"all .15s"}}>
                    {jsonCopied?"✓ Скопировано":"⧉ Копировать"}
                  </button>
                </div>
                <textarea readOnly value={currentConfigStr} rows={10}
                  style={{width:"100%",padding:"0.65rem 0.8rem",background:"var(--bg2)",
                    border:"1px solid var(--border2)",borderRadius:"var(--radius)",color:"var(--text2)",
                    fontFamily:"var(--font-mono)",fontSize:"0.74rem",lineHeight:1.6,resize:"vertical",outline:"none"}}/>
                <div style={{fontSize:"0.6rem",color:"var(--text3)",marginTop:"0.3rem",fontFamily:"var(--font-mono)"}}>
                  Обновляется в реальном времени по текущим фильтрам
                </div>
              </div>

              <div style={{borderTop:"1px solid var(--border)",paddingTop:"1rem"}}>
                <FL>Вставить свой JSON</FL>
                <textarea value={jsonInput} onChange={e=>{setJsonInput(e.target.value);setJsonStatus(null);}}
                  rows={10} placeholder='{ "type": "auto", "tags": ["Шутер от первого лица"], "review_min": 70 }'
                  style={{width:"100%",padding:"0.65rem 0.8rem",background:"var(--bg2)",
                    border:`1px solid ${jsonStatus&&!jsonStatus.ok?"var(--accent2)":"var(--border2)"}`,
                    borderRadius:"var(--radius)",color:"var(--text)",
                    fontFamily:"var(--font-mono)",fontSize:"0.74rem",lineHeight:1.6,resize:"vertical",outline:"none"}}
                  onFocus={e=>{if(!(jsonStatus&&!jsonStatus.ok))e.target.style.borderColor="var(--accent)";}}
                  onBlur={e=>{if(!(jsonStatus&&!jsonStatus.ok))e.target.style.borderColor="var(--border2)";}}/>
                <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginTop:"0.5rem"}}>
                  <Btn onClick={handleApplyJson} color="ghostBlue" style={{padding:"0.55rem 1.1rem"}}>
                    ↻ Применить JSON к фильтрам
                  </Btn>
                  {jsonStatus && (
                    <span style={{fontFamily:"var(--font-mono)",fontSize:"0.68rem",
                      color:jsonStatus.ok?"var(--green)":"var(--accent2)"}}>
                      {jsonStatus.ok?"✓ ":"✕ "}{jsonStatus.msg}
                    </span>
                  )}
                </div>
                <div style={{fontSize:"0.6rem",color:"var(--text3)",marginTop:"0.5rem",fontFamily:"var(--font-mono)",lineHeight:1.6}}>
                  Применённый JSON заменит все текущие фильтры (теги, жанры, диапазоны и т.д.).
                  Нажми «Применить и перемешать» внизу чтобы запустить ролл с новыми фильтрами.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Подвал */}
        <div style={{padding:"0.9rem 1.25rem",borderTop:BORDER,flexShrink:0,display:"flex",gap:"0.65rem"}}>
          <Btn onClick={onApply} disabled={loading} style={{flex:1,padding:"0.8rem"}}>
            {loading?"Загрузка…":"🎲 Применить и перемешать"}
          </Btn>
          <Btn onClick={onClose} color="ghost" style={{padding:"0.8rem 1.1rem"}}>Закрыть</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── FreeWheelScreen — колесо на весь экран + модальные фильтры ──────────────
function FreeWheelScreen({onBack, dark, theme, setTheme, settings, updateSettings}) {
  // ── Мета ──
  const [tags,      setTags]      = useState([]);
  const [genres,    setGenres]    = useState([]);
  const [languages, setLanguages] = useState([]);
  const [metaReady, setMetaReady] = useState(false);

  // ── UI ──
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterTab,   setFilterTab]   = useState("ranges"); // ranges | tags | genres | langs | devpub | extra

  // ── Фильтры ──
  // Диапазоны
  const [yearFrom,   setYearFrom]   = useState({y:"",m:"",d:""});
  const [yearTo,     setYearTo]     = useState({y:"",m:"",d:""});
  const [reviewMin,  setReviewMin]  = useState("");
  const [reviewMax,  setReviewMax]  = useState("");
  const [hltbMin,    setHltbMin]    = useState("");
  const [hltbMax,    setHltbMax]    = useState("");
  const [priceMin,   setPriceMin]   = useState("");
  const [priceMax,   setPriceMax]   = useState("");
  // Теги
  const [tagSearch,  setTagSearch]  = useState("");
  const [tagMode,    setTagMode]    = useState("and");
  const [selTags,    setSelTags]    = useState([]);
  const [selTagsOr,  setSelTagsOr]  = useState([]);
  // Жанры
  const [genreSearch,  setGenreSearch]  = useState("");
  const [genreMode,    setGenreMode]    = useState("and");
  const [selGenres,    setSelGenres]    = useState([]);
  const [selGenresOr,  setSelGenresOr]  = useState([]);
  // Языки
  const [langSearch,      setLangSearch]      = useState("");
  const [selLanguages,    setSelLanguages]    = useState([]);
  const [filterJunkLangs, setFilterJunkLangs] = useState(false);
  // Разработчики (список) / издатель / исключённые теги / фильтр по количеству отзывов
  const [selDevs,     setSelDevs]    = useState([]);
  const [selPub,      setSelPub]     = useState("");
  const [excludeTags, setExcludeTags] = useState([]);
  const [reviewsMin,  setReviewsMin]  = useState("");
  const [reviewsMax,  setReviewsMax]  = useState("");
  // Доп. галки
  const [requireHltb,   setRequireHltb]   = useState(false);
  const [requireReview, setRequireReview] = useState(false);
  const [excludeFree,   setExcludeFree]   = useState(false);
  const [pureRandom,    setPureRandom]    = useState(false);

  // ── Колесо ──
  const [items,      setItems]      = useState([]);
  const [winner,     setWinner]     = useState(null);
  const [spinning,   setSpinning]   = useState(false);
  const [activeIdx,  setActiveIdx]  = useState(null);
  const [peekedItem, setPeekedItem] = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [gameCount,  setGameCount]  = useState(null);
  const [wheelSize,   setWheelSize]  = useState(16);
  const SW = theme === "synthwave";
  const isSlot = settings?.wheelStyle === "slot";
  const [leftPanelOpen, setLeftPanelOpen] = useState(!isSlot);
  const showLeftPanel = leftPanelOpen;

  const containerRef = useRef(null);
  const spinCtrlRef  = useRef(null);
  const [svgSize, setSvgSize] = useState(520);
  // Prefetch: пока крутится колесо, запрашиваем следующий список в фоне
  const prefetchRef  = useRef(null); // Promise | null

  // ── Загрузка мета ──
  useEffect(() => {
    Promise.all([
      api("GET", "/game/meta/tags").catch(()=>[]),
      api("GET", "/game/meta/genres").catch(()=>[]),
      api("GET", "/game/meta/languages").catch(()=>[]),
    ]).then(([t,g,l]) => { setTags(t); setGenres(g); setLanguages(l); setMetaReady(true); });
  }, []);

  // ── Размер колеса ──
  useEffect(() => {
    function measure() {
      if (!containerRef.current) return;
      const {width, height} = containerRef.current.getBoundingClientRect();
      // Шапка ~52px + SpinButton+bar+hint ~115px + padding ~20px = ~187px
      const availH = height - 187;
      // Левая (220) + правая (360) + отступы (20)
      const availW = width - 600;
      setSvgSize(Math.max(180, Math.min(availW, availH, 660)));
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);



  // ── Строим roll_config ──
  function buildConfig() {
    const cfg = { type: "auto" };
    if (selTags.length)      cfg.tags     = selTags;
    if (selTagsOr.length)    cfg.tags_or  = selTagsOr;
    // Жанры: AND через genres[], OR эмулируем tags_or-аналогом через genres массив (бэк поддерживает genres как AND)
    // Для OR жанров передаём их как genres_or — бэк не поддерживает, пока передаём как genres (AND поведение)
    if (selGenres.length)    cfg.genres   = selGenres;
    if (selGenresOr.length)  cfg.genres_or = selGenresOr;
    // Дата "от"
    // Дата "от" — каждый компонент независим
    if (yearFrom.y) cfg.year_min  = parseInt(yearFrom.y);
    if (yearFrom.m) cfg.month_min = parseInt(yearFrom.m);
    if (yearFrom.d) cfg.day_min   = parseInt(yearFrom.d);
    // Дата "до" — каждый компонент независим
    if (yearTo.y) cfg.year_max  = parseInt(yearTo.y);
    if (yearTo.m) cfg.month_max = parseInt(yearTo.m);
    if (yearTo.d) cfg.day_max   = parseInt(yearTo.d);
    if (reviewMin !== "")    cfg.review_min        = parseInt(reviewMin);
    if (reviewMax !== "")    cfg.review_max        = parseInt(reviewMax);
    if (hltbMin !== "")      cfg.hltb_min          = parseFloat(hltbMin);
    if (hltbMax !== "")      cfg.hltb_max          = parseFloat(hltbMax);
    if (priceMin !== "")     cfg.price_min         = parseFloat(priceMin);
    if (priceMax !== "")     cfg.price_max         = parseFloat(priceMax);
    if (selLanguages.length) cfg.languages         = selLanguages;
    if (filterJunkLangs)     cfg.max_language_count = 40;
    if (selDevs.length === 1) cfg.developer        = selDevs[0];
    if (selDevs.length > 1)  cfg.developers        = selDevs;
    if (selPub)              cfg.publisher          = selPub;
    if (excludeTags.length)  cfg.exclude_tags       = excludeTags;
    if (reviewsMin !== "")   cfg.total_reviews_min  = parseInt(reviewsMin);
    if (reviewsMax !== "")   cfg.total_reviews_max  = parseInt(reviewsMax);
    if (requireHltb)         cfg.require_hltb      = true;
    if (requireReview)       cfg.require_review    = true;
    if (excludeFree)         cfg.exclude_free      = true;
    if (pureRandom)          cfg.pure_random       = true;
    cfg.limit = wheelSize;
    return cfg;
  }

  // ── Применить вставленный JSON к фильтрам (обратное к buildConfig) ──────
  function applyConfigToFilters(cfg) {
    if (!cfg || typeof cfg !== "object") return;

    setSelTags(Array.isArray(cfg.tags) ? cfg.tags : []);
    setSelTagsOr(Array.isArray(cfg.tags_or) ? cfg.tags_or : []);
    setSelGenres(Array.isArray(cfg.genres) ? cfg.genres : []);
    setSelGenresOr(Array.isArray(cfg.genres_or) ? cfg.genres_or : []);

    setYearFrom({
      y: cfg.year_min  != null ? String(cfg.year_min)  : "",
      m: cfg.month_min != null ? String(cfg.month_min) : "",
      d: cfg.day_min   != null ? String(cfg.day_min)   : "",
    });
    setYearTo({
      y: cfg.year_max  != null ? String(cfg.year_max)  : "",
      m: cfg.month_max != null ? String(cfg.month_max) : "",
      d: cfg.day_max   != null ? String(cfg.day_max)   : "",
    });

    setReviewMin(cfg.review_min != null ? String(cfg.review_min) : "");
    setReviewMax(cfg.review_max != null ? String(cfg.review_max) : "");
    setHltbMin(cfg.hltb_min != null ? String(cfg.hltb_min) : "");
    setHltbMax(cfg.hltb_max != null ? String(cfg.hltb_max) : "");
    setPriceMin(cfg.price_min != null ? String(cfg.price_min) : "");
    setPriceMax(cfg.price_max != null ? String(cfg.price_max) : "");

    setSelLanguages(Array.isArray(cfg.languages) ? cfg.languages : []);
    setFilterJunkLangs(!!cfg.max_language_count);

    if (Array.isArray(cfg.developers)) setSelDevs(cfg.developers);
    else if (cfg.developer) setSelDevs([cfg.developer]);
    else setSelDevs([]);
    setSelPub(cfg.publisher || "");

    setExcludeTags(Array.isArray(cfg.exclude_tags) ? cfg.exclude_tags : []);
    setReviewsMin(cfg.total_reviews_min != null ? String(cfg.total_reviews_min) : "");
    setReviewsMax(cfg.total_reviews_max != null ? String(cfg.total_reviews_max) : "");

    setRequireHltb(!!cfg.require_hltb);
    setRequireReview(!!cfg.require_review);
    setExcludeFree(!!cfg.exclude_free);
    setPureRandom(!!cfg.pure_random);

    if (cfg.limit != null) setWheelSize(Math.max(4, Math.min(32, parseInt(cfg.limit))));
  }

  // Запускает фоновый prefetch следующего списка (во время кручения колеса)
  function startPrefetch() {
    if (prefetchRef.current) return; // уже запущен
    prefetchRef.current = api("POST", "/game/free_roll", { roll_config: buildConfig() })
      .then(result => rollToItems(result.rolls?.[0]))
      .catch(() => null);
  }

  // rollGenRef — счётчик поколений ролла. Если запущен новый ролл пока старый ещё грузится,
  // старый увидит что его поколение устарело и не будет применять результат.
  const rollGenRef = useRef(0);

  async function doRoll(usePrefetch = false) {
    setFiltersOpen(false);
    setWinner(null);
    setPeekedItem(null);
    setGameCount(null);
    const gen = ++rollGenRef.current;

    // Сохраняем prefetch до обнуления
    const savedPrefetch = usePrefetch ? prefetchRef.current : null;
    prefetchRef.current = null;
    // Пробуем использовать prefetch (может быть уже готов — тогда без задержки)
    if (savedPrefetch) {
      try {
        const prefetched = await savedPrefetch;
        if (gen !== rollGenRef.current) return; // устарело
        if (prefetched && prefetched.length > 0) {
          setItems(prefetched);
          setGameCount(prefetched.length);
          return; // мгновенно, loading не показываем
        }
      } catch {}
    }
    if (gen !== rollGenRef.current) return;
    setLoading(true);
    try {
      const result = await api("POST", "/game/free_roll", { roll_config: buildConfig() });
      if (gen !== rollGenRef.current) return; // устарело
      const resolved = rollToItems(result.rolls?.[0]);
      setItems(resolved || []);
      setGameCount((resolved || []).length);
    } catch {
      if (gen !== rollGenRef.current) return;
      setItems([]);
      setGameCount(0);
    }
    setLoading(false);
  }

  useEffect(() => { doRoll(); }, []);


  function clearAllFilters() {
    setSelTags([]); setSelTagsOr([]);
    setSelGenres([]); setSelGenresOr([]);
    setSelLanguages([]);
    setYearFrom({y:"",m:"",d:""}); setYearTo({y:"",m:"",d:""});
    setReviewMin(""); setReviewMax(""); setHltbMin(""); setHltbMax(""); setPriceMin(""); setPriceMax("");
    setSelDevs([]); setSelPub("");
    setExcludeTags([]); setReviewsMin(""); setReviewsMax("");
    setFilterJunkLangs(false); setRequireHltb(false); setRequireReview(false);
    setExcludeFree(false); setPureRandom(false);
  }

  const activeFilterCount = [
    selTags.length>0, selTagsOr.length>0, selGenres.length>0, selGenresOr.length>0,
    selLanguages.length>0,
    yearFrom.y, yearFrom.m, yearFrom.d,
    yearTo.y,   yearTo.m,   yearTo.d,
    reviewMin, reviewMax, hltbMin, hltbMax,
    priceMin, priceMax, selDevs.length>0, selPub,
    excludeTags.length>0, reviewsMin, reviewsMax,
    filterJunkLangs, requireHltb, requireReview, excludeFree, pureRandom,
  ].filter(Boolean).length;

  const BORDER = SW ? "1px solid rgba(180,0,255,0.35)" : "1px solid var(--border)";
  const SW_ACCS = ['#e040fb','#ff4081','#7c4dff','#40c4ff','#ff6d00','#d500f9','#00e5ff','#ff1744','#651fff','#ff9100'];
  const ACCS   = SW ? SW_ACCS : ['#4a90d9','#3aaa72','#d4880a','#8866cc','#2aaa9a','#cc7722','#6655bb','#3388cc','#bb4466','#33aa66','#cc3344'];
  const displayItem       = peekedItem || winner;
  const isCurrentlyPeeking = !!peekedItem && !!winner && peekedItem !== winner;
  const hasSpun           = !!winner;

  // ── Основной layout ──
  return (
    <div ref={containerRef} style={{height:"100vh",display:"flex",overflow:"hidden",background:SW?"transparent":"var(--bg)",position:"relative"}}>

      {/* Колесо — центральная зона */}
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"stretch",
        overflow:"hidden",position:"relative",isolation:"isolate",zIndex:1}}>

        {/* Шапка */}
        <div style={{flexShrink:0,padding:"0.75rem 1.25rem",
          display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:10}}>
          <div style={{display:"flex",flexDirection:"column",gap:"0.3rem",alignItems:"flex-start"}}>
            <BackBtn onClick={onBack} synthwave={SW}/>
            <button onClick={()=>setLeftPanelOpen(v=>!v)} title={leftPanelOpen?"Скрыть список":"Показать список"}
              style={{background:SW?"rgba(5,0,20,0.7)":"var(--card)",border:BORDER,borderRadius:"var(--radius)",
                padding:"0.25rem 0.65rem",fontSize:"0.72rem",color:"var(--text)",cursor:"pointer",
                fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-body)",lineHeight:1,boxShadow:SW?"0 0 10px rgba(180,0,255,0.3)":"none",
                transition:"all .15s"}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor="var(--accent)";e.currentTarget.style.color="var(--accent)";}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor=BORDER.replace("1px solid ","");e.currentTarget.style.color="var(--text)";}}>
              {leftPanelOpen ? "◀ Список" : "Список ▶"}
            </button>
          </div>
          <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
            {pureRandom && (
              <span style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--amber)",
                background:"var(--amber-bg)",padding:"0.2rem 0.55rem",borderRadius:"10px"}}>
                чистый рандом
              </span>
            )}
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
            <button onClick={()=>setFiltersOpen(true)}
              style={{display:"flex",alignItems:"center",gap:"0.45rem",
                background:SW?"rgba(5,0,20,0.7)":"var(--card)",border:`1px solid ${activeFilterCount>0?"var(--accent)":"var(--border)"}`,
                borderRadius:"var(--radius)",padding:"0.4rem 0.85rem",
                fontSize:"0.82rem",color:activeFilterCount>0?"var(--accent)":"var(--text2)",
                cursor:"pointer",fontFamily:"var(--font-body)",transition:"all .15s",
                boxShadow:SW&&activeFilterCount>0?"0 0 10px rgba(224,64,251,0.35)":"none"}}>
              ⚙ Фильтры
              {activeFilterCount>0 && (
                <span style={{background:"var(--accent)",color:"var(--bg)",borderRadius:"10px",
                  padding:"0.05rem 0.4rem",fontSize:"0.65rem",fontWeight:600,fontFamily:"var(--font-mono)"}}>
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Область колеса — занимает всё оставшееся место */}
        <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",overflow:"hidden",padding:"0.5rem"}}>
          {loading ? (
            <div style={{width:"40px",height:"40px",border:`2px solid ${SW?"rgba(180,0,255,0.4)":"var(--border)"}`,
              borderTop:`2px solid ${SW?"#e040fb":"var(--accent)"}`,borderRadius:"50%",animation:"spin .75s linear infinite",
              boxShadow:SW?"0 0 16px rgba(224,64,251,0.5)":"none"}}/>
          ) : items.length>0 ? (
            <WheelOrSlot
              items={items}
              onWinner={(item,isSpin)=>{setWinner(item);setSpinning(isSpin);setPeekedItem(null);if(isSpin)startPrefetch();}}
              onActiveIdx={setActiveIdx}
              svgSize={svgSize}
              spinCtrlRef={spinCtrlRef}
              spinDuration={settings?.spinDuration}
              synthwave={SW}
              wheelStyle={settings?.wheelStyle}
              spinning={spinning}
              hasSpun={!!winner}/>
          ) : (
            <div style={{color:SW?"#9040cc":"var(--text3)",fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",fontSize:"0.9rem",textAlign:"center"}}>
              {gameCount===0?"Нет игр по выбранным фильтрам":"Настрой фильтры и нажми «Применить»"}
            </div>
          )}
        </div>
      </div>

      {/* Левая панель — список игр */}
      {showLeftPanel && <div style={{width:"220px",flexShrink:0,display:"flex",flexDirection:"column",
        borderRight:BORDER,background:SW?"rgba(5,0,20,0.82)":"var(--card)",overflow:"hidden",order:-1,
        backdropFilter:SW?"blur(12px)":"none",zIndex:1}}>

        {/* Шапка */}
        <div style={{padding:"0.6rem 1rem",fontFamily:"var(--font-mono)",fontSize:"0.56rem",
          letterSpacing:"0.2em",color:SW?"#9040cc":"var(--text2)",textTransform:"uppercase",
          borderBottom:BORDER,flexShrink:0,display:"flex",
          alignItems:"center",justifyContent:"space-between"}}>
          <span style={SW?{color:"#c080ff",fontFamily:"'Share Tech Mono',monospace"}:{}}>В колесе — {items.length}</span>
          {loading && <span style={{color:SW?"#e040fb":"var(--accent)",animation:"softPulse 1s ease infinite"}}>загрузка…</span>}
        </div>

        {/* Список игр */}
        <div style={{overflowY:"auto",flex:1}}>
          {items.map((item,i)=>{
            const isActive = activeIdx===i;
            const isPeeked = peekedItem===item;
            const isHL = isActive||isPeeked;
            const acc = ACCS[i%ACCS.length];
            return (
              <div key={i} onClick={()=>{if(!spinning)setPeekedItem(item===peekedItem?null:item);}}
                style={{display:"flex",alignItems:"center",gap:"0.6rem",padding:"0.5rem 1rem",
                  borderLeft:`2px solid ${isHL?acc:"transparent"}`,
                  borderBottom:i<items.length-1?BORDER:"none",
                  background:isHL?acc+(SW?"30":"18"):"transparent",
                  cursor:spinning?"default":"pointer",transition:"all .12s"}}>
                <div style={{width:"5px",height:"5px",borderRadius:"50%",flexShrink:0,
                  background:isHL?acc:(SW?"#4a1a66":"var(--text3)"),
                  boxShadow:isHL?`0 0 ${SW?"8":"5"}px ${acc}`:"none",transition:"all .25s"}}/>
                <div style={{fontSize:"0.76rem",color:isHL?acc:(SW?"#8040aa":"var(--text2)"),fontWeight:isHL?500:400,
                  fontFamily:SW?"'Share Tech Mono',monospace":"inherit",
                  whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",transition:"color .15s"}}>
                  {item.name}
                </div>
                {item.review_percent&&(
                  <span style={{marginLeft:"auto",fontFamily:"var(--font-mono)",fontSize:"0.62rem",
                    color:SW?"#40c4ff":"var(--green)",flexShrink:0,opacity:0.7}}>
                    {item.review_percent}%
                  </span>
                )}
              </div>
            );
          })}
        </div>

      </div>}

      {/* Правая панель — карточка выпавшей игры */}
      <div style={{width:"360px",flexShrink:0,display:"flex",flexDirection:"column",
        borderLeft:BORDER,background:SW?"rgba(5,0,20,0.82)":"var(--card)",overflow:"hidden",
        backdropFilter:SW?"blur(12px)":"none",zIndex:1}}>
        <div style={{flex:1,overflowY:"auto",padding:"1rem"}}>
          {displayItem ? (
            <WinnerCard
              winner={displayItem}
              isPeek={isCurrentlyPeeking||(!winner&&!!peekedItem)}
              onConfirm={winner?()=>{setWinner(null);setPeekedItem(null);}:null}
              onReroll={async()=>{setWinner(null);setPeekedItem(null);await doRoll(true);}}
              rerolling={loading}
              onBackToWinner={isCurrentlyPeeking?()=>setPeekedItem(null):null}
              hasSpun={hasSpun}/>
          ) : items.length>0&&winner===null ? (
            <div style={{padding:"1rem",fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",fontSize:"0.7rem",color:SW?"#9040cc":"var(--text3)",lineHeight:1.65}}>
              {spinning
                ? <span style={{animation:"softPulse 0.8s ease infinite",display:"inline-block",color:SW?"#e040fb":"var(--accent)"}}>Выбираем…</span>
                : (SW?"КРУТИ КОЛЕСО — ЗДЕСЬ ПОЯВИТСЯ КАРТОЧКА":"Крути колесо — здесь появится карточка игры")}
            </div>
          ) : null}
        </div>
      </div>

      {/* Модальное окно фильтров */}
      {filtersOpen && (
        <FiltersModal
          onClose={()=>setFiltersOpen(false)}
          onApply={doRoll}
          loading={loading}
          tags={tags} tagSearch={tagSearch} setTagSearch={setTagSearch}
          tagMode={tagMode} setTagMode={setTagMode}
          selTags={selTags} setSelTags={setSelTags}
          selTagsOr={selTagsOr} setSelTagsOr={setSelTagsOr}
          genres={genres} genreSearch={genreSearch} setGenreSearch={setGenreSearch}
          genreMode={genreMode} setGenreMode={setGenreMode}
          selGenres={selGenres} setSelGenres={setSelGenres}
          selGenresOr={selGenresOr} setSelGenresOr={setSelGenresOr}
          languages={languages} langSearch={langSearch} setLangSearch={setLangSearch}
          selLanguages={selLanguages} setSelLanguages={setSelLanguages}
          filterJunkLangs={filterJunkLangs} setFilterJunkLangs={setFilterJunkLangs}
          yearFrom={yearFrom} setYearFrom={setYearFrom}
          yearTo={yearTo} setYearTo={setYearTo}
          reviewMin={reviewMin} setReviewMin={setReviewMin}
          reviewMax={reviewMax} setReviewMax={setReviewMax}
          hltbMin={hltbMin} setHltbMin={setHltbMin}
          hltbMax={hltbMax} setHltbMax={setHltbMax}
          priceMin={priceMin} setPriceMin={setPriceMin}
          priceMax={priceMax} setPriceMax={setPriceMax}
          selDevs={selDevs} setSelDevs={setSelDevs}
          selPub={selPub} setSelPub={setSelPub}
          excludeTags={excludeTags} setExcludeTags={setExcludeTags}
          reviewsMin={reviewsMin} setReviewsMin={setReviewsMin}
          reviewsMax={reviewsMax} setReviewsMax={setReviewsMax}
          wheelSize={wheelSize} setWheelSize={setWheelSize}
          requireHltb={requireHltb} setRequireHltb={setRequireHltb}
          requireReview={requireReview} setRequireReview={setRequireReview}
          excludeFree={excludeFree} setExcludeFree={setExcludeFree}
          pureRandom={pureRandom} setPureRandom={setPureRandom}
          filterTab={filterTab} setFilterTab={setFilterTab}
          activeFilterCount={activeFilterCount}
          clearAllFilters={clearAllFilters}
          buildConfig={buildConfig}
          onApplyJson={applyConfigToFilters}
        />
      )}
    </div>
  );
}


// ─── WelcomeModal — попап для нового игрока ───────────────────────────────────
function WelcomeModal({playerName, onClose}) {
  const [spoilerOpen, setSpoilerOpen] = useState(false);

  useEffect(() => {
    const fn = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  return (
    <div onClick={onClose} style={{
      position:"fixed", inset:0, background:"var(--overlay)", zIndex:3000,
      display:"flex", alignItems:"center", justifyContent:"center",
      padding:"1.5rem", animation:"fadeIn .2s ease",
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width:"100%", maxWidth:"620px", maxHeight:"88vh", overflowY:"auto",
        background:"var(--card)", border:"1px solid var(--border2)",
        borderRadius:"calc(var(--radius)*1.5)", padding:"2rem",
        display:"flex", flexDirection:"column", gap:"1rem",
        boxShadow:"var(--shadow-md)", animation:"modalIn .25s ease",
      }}>
        {/* Шапка */}
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:"1rem"}}>
          <div style={{fontFamily:"var(--font-head)", fontSize:"1.25rem", fontWeight:700, lineHeight:1.35, color:"var(--accent)"}}>
            Добро пожаловать в<br/>POVSTANCI GOVNA GAUNTLET ZXC
          </div>
          <button onClick={onClose} style={{
            background:"none", border:"none", color:"var(--text3)",
            fontSize:"1.3rem", cursor:"pointer", lineHeight:1, flexShrink:0,
          }}>✕</button>
        </div>

        {/* Цитата курсивом по правому краю */}
        <div style={{
          fontFamily:"var(--font-head)", fontSize:"0.9rem", fontStyle:"italic",
          color:"var(--text2)", textAlign:"right", lineHeight:1.7,
          borderTop:"1px solid var(--border)", paddingTop:"0.75rem",
        }}>
          Выролил {playerName} игру, а она ему как раз.
        </div>

        {/* Основной текст */}
        <RulesText/>

        {/* Спойлер с правилами */}
        <div style={{borderTop:"1px solid var(--border)", paddingTop:"0.75rem"}}>
          <button onClick={() => setSpoilerOpen(o => !o)} style={{
            background:"none", border:"none", cursor:"pointer",
            color:"var(--accent)", fontFamily:"var(--font-mono)", fontSize:"0.72rem",
            display:"flex", alignItems:"center", gap:"0.5rem", padding:0,
            letterSpacing:"0.05em",
          }}>
            <span style={{
              display:"inline-block", transition:"transform .2s",
              transform: spoilerOpen ? "rotate(90deg)" : "rotate(0deg)",
            }}>▶</span>
            {spoilerOpen ? "Скрыть подробные правила" : "Подробные правила (реролл, сложность, прохождение)"}
          </button>

          {spoilerOpen && (
            <div style={{
              marginTop:"0.85rem", fontSize:"0.82rem", color:"var(--text2)",
              lineHeight:1.9, display:"flex", flexDirection:"column", gap:"0.75rem",
              animation:"fadeUp .2s ease",
            }}>
              <DetailedRules/>
            </div>
          )}
        </div>

        {/* Кнопка */}
        <Btn onClick={onClose} style={{width:"100%", padding:"0.9rem", marginTop:"0.25rem"}}>
          Понял, поехали!
        </Btn>
      </div>
    </div>
  );
}

// ─── RulesText / DetailedRules — переиспользуемый контент справки ─────────────
function RulesText() {
  return (
    <div style={{fontSize:"0.88rem", color:"var(--text)", lineHeight:1.85, display:"flex", flexDirection:"column", gap:"0.65rem"}}>
      <p><strong style={{color:"var(--text)"}}>Цель</strong> испытания — собрать бинго из пройденных по горизонтали, вертикали или диагонали. Поле не линейно, и можно самому решать, какие клетки с какими условиями проходить. Для того, чтобы узнать условия клетки, нужно провести разведку за токены. Разведывать можно только соседние к уже известным клеткам. Токены выдаются за закрытые игры, количество зависит от сложности клетки.</p>
      <p><strong style={{color:"var(--text)"}}>Дроп</strong> игры выдаёт токены так же, как за прохождение игры, но закрывает возможность собрать бинго на этой линии.</p>
    </div>
  );
}

function DetailedRules() {
  return (
    <>
      <p>
        <strong style={{color:"var(--text)"}}>Реролл</strong> — если игра не имеет концовки,
        технически непроходима, не запускается, нет возможности приобрести (скачать или купить),
        визуальная новелла, викторина, не имеет русского или английского интерфейса, VR,
        в раннем доступе или DLC с обязательным требованием основной игры.
        Если игра не подходит под условия клетки, спортивный/гоночный симулятор или для запуска требуются эмулятор — на
        выбор игрока.
      </p>
      <p>
        В случае, если игрок проходил игру на прошлых ПГГ — обязательный реролл.
        Если проходил вообще когда-то в жизни или дропал на прошлых ПГГ — добровольный реролл.
      </p>
      <p>
        <strong style={{color:"var(--text)"}}>Сложность</strong> — средняя.
        В случае, если явной средней сложности нет, то при выборе из двух сложностей:
        лёгкая и нормальная — нормальная;
        нормальная и сложная — нормальная; лёгкая и сложная — лёгкая.
        В крайнем случае по договорённости с другими участниками.
      </p>
      <p>
        <strong style={{color:"var(--text)"}}>Прохождение</strong> — увидеть финальные титры.
        Шуточные не считаются. Если в конце есть выбор между условно плохой и хорошей концовкой — считаются обе.
        Если плохая концовка завершает игру сильно раньше хорошей — она не считается.
        В спорных случаях по договорённости с другими участниками.
      </p>
      <p>
        Если титров нет — пройти все доступные уровни или сценарии.
        В рогаликах прохождением считается первый завершённый ран.
        Если в игре несколько кампаний или другие спорные случаи — по договорённости с другими участниками.
      </p>
    </>
  );
}

// ─── HelpModal — справка с правилами (вызывается с поля) ─────────────────────
function HelpModal({onClose}) {
  const [spoilerOpen, setSpoilerOpen] = useState(false);

  useEffect(() => {
    const fn = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  return (
    <div onClick={onClose} style={{
      position:"fixed", inset:0, background:"var(--overlay)", zIndex:3000,
      display:"flex", alignItems:"center", justifyContent:"center",
      padding:"1.5rem", animation:"fadeIn .2s ease",
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        width:"100%", maxWidth:"600px", maxHeight:"88vh", overflowY:"auto",
        background:"var(--card)", border:"1px solid var(--border2)",
        borderRadius:"calc(var(--radius)*1.5)", padding:"2rem",
        display:"flex", flexDirection:"column", gap:"1rem",
        boxShadow:"var(--shadow-md)", animation:"modalIn .25s ease",
      }}>
        {/* Шапка */}
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", gap:"1rem"}}>
          <div style={{fontFamily:"var(--font-head)", fontSize:"1.15rem", fontWeight:700}}>
            Справка
          </div>
          <button onClick={onClose} style={{
            background:"none", border:"none", color:"var(--text3)",
            fontSize:"1.3rem", cursor:"pointer", lineHeight:1, flexShrink:0,
          }}>✕</button>
        </div>

        {/* Основные правила */}
        <RulesText/>

        {/* Спойлер подробных правил */}
        <div style={{borderTop:"1px solid var(--border)", paddingTop:"0.75rem"}}>
          <button onClick={() => setSpoilerOpen(o => !o)} style={{
            background:"none", border:"none", cursor:"pointer",
            color:"var(--accent)", fontFamily:"var(--font-mono)", fontSize:"0.72rem",
            display:"flex", alignItems:"center", gap:"0.5rem", padding:0,
            letterSpacing:"0.05em",
          }}>
            <span style={{
              display:"inline-block", transition:"transform .2s",
              transform: spoilerOpen ? "rotate(90deg)" : "rotate(0deg)",
            }}>▶</span>
            {spoilerOpen ? "Скрыть подробные правила" : "Подробные правила (реролл, сложность, прохождение)"}
          </button>

          {spoilerOpen && (
            <div style={{
              marginTop:"0.85rem", fontSize:"0.82rem", color:"var(--text2)",
              lineHeight:1.9, display:"flex", flexDirection:"column", gap:"0.75rem",
              animation:"fadeUp .2s ease",
            }}>
              <DetailedRules/>
            </div>
          )}
        </div>

        <Btn onClick={onClose} color="ghost" style={{width:"100%", padding:"0.8rem", marginTop:"0.25rem"}}>
          Закрыть
        </Btn>
      </div>
    </div>
  );
}

function HelpBtnInHeader() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} title="Справка"
        style={{background:"var(--bg3)", border:"1px solid var(--border2)", borderRadius:"var(--radius)",
          padding:"0.35rem 0.65rem", fontSize:"1rem", color:"var(--text2)",
          transition:"all .2s", lineHeight:1, cursor:"pointer"}}
        onMouseEnter={e => { e.currentTarget.style.borderColor="var(--accent)"; e.currentTarget.style.color="var(--accent)"; }}
        onMouseLeave={e => { e.currentTarget.style.borderColor="var(--border2)"; e.currentTarget.style.color="var(--text2)"; }}>
        ?
      </button>
      {open && <HelpModal onClose={() => setOpen(false)}/>}
    </>
  );
}

// ─── MainMenu ─────────────────────────────────────────────────────────────────
function MainMenu({onPlay, onStats, onWheel, onPresets, dark, theme, setTheme, settings, updateSettings}) {
  const [name, setName]       = useState(() => localStorage.getItem("pgg_last_player") || "");
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  useEffect(()=>{api("GET","/players/").then(setPlayers).catch(()=>{});},[]);
  async function handleStart() {
    if (!name.trim()) return;
    setLoading(true); setError("");
    try {
      const p = await api("POST","/players/start",{player_name:name.trim()});
      localStorage.setItem("pgg_last_player", name.trim().toLowerCase());
      onPlay(p);
    }
    catch(e) { setError(e.message); }
    finally { setLoading(false); }
  }
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",animation:"fadeUp .5s ease"}}>
      <div style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)"}}>
        <div className="wrap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 2rem"}}>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600,color:(dark||theme==="synthwave")?"var(--accent)":"var(--text)",animation:(dark||theme==="synthwave")?"glowText 3s ease-in-out infinite":"none"}}>PGG</div>
          <div style={{display:"flex",gap:"0.5rem"}}>
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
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
            <Btn onClick={onWheel} color="ghost" style={{flex:1}}>Колесо</Btn>
          </div>
          <Btn onClick={onPresets} color="ghost" style={{width:"100%"}}>Пресеты</Btn>
        </div>
      </div>
    </div>
  );
}

// ─── Difficulty helpers ───────────────────────────────────────────────────────
function difficultyReward(difficulty) {
  return {start: 5, easy: 2, medium: 3, hard: 4}[difficulty] ?? 3;
}

function DifficultyBadge({difficulty}) {
  if (!difficulty) return null;
  const cfg = {
    start:  {label: 'Старт',    bg: 'var(--blue-bg)',   color: 'var(--accent)',  border: 'rgba(74,127,165,0.35)'},
    easy:   {label: 'Лёгкая',   bg: 'var(--green-bg)',  color: 'var(--green)',   border: 'rgba(61,122,92,0.35)'},
    medium: {label: 'Средняя',  bg: 'var(--amber-bg)',  color: 'var(--amber)',   border: 'rgba(176,112,32,0.35)'},
    hard:   {label: 'Сложная',  bg: 'var(--red-bg)',    color: 'var(--accent2)', border: 'rgba(184,84,72,0.35)'},
  }[difficulty];
  if (!cfg) return null;
  const reward = difficultyReward(difficulty);
  return (
    <span style={{
      display:'inline-flex', alignItems:'center', gap:'0.3rem',
      padding:'0.15rem 0.55rem', borderRadius:'20px',
      background: cfg.bg, border: `1px solid ${cfg.border}`,
      fontFamily:'var(--font-mono)', fontSize:'0.65rem', color: cfg.color,
      fontWeight: 600, letterSpacing:'0.04em',
    }}>
      {difficulty === 'start' ? '★' : difficulty === 'easy' ? '◇' : difficulty === 'medium' ? '◈' : '◆'} {cfg.label} · +{reward} ток.
    </span>
  );
}

// ─── GameBoard ────────────────────────────────────────────────────────────────
function GameBoard({player:init, onBack, dark, theme, setTheme, settings, updateSettings}) {
  const [player, setPlayer]     = useState(init);
  const [showWelcome, setShowWelcome] = useState(!!init.is_new);
  const [selected, setSelected] = useState(null);
  const [phase, setPhase]       = useState("board");
  const [rollResult, setRollResult] = useState(null);
  const [pendingReview, setPendingReview] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [toast, setToast]       = useState("");
  const [modal, setModal]       = useState(null);
  const [datePick, setDatePick] = useState(null); // {row,col} — ожидаем выбор даты
  const infoCache               = useRef({});
  const [infoCacheVer, setInfoCacheVer] = useState(0);
  const SQ = theme === "synthwave" ? SQ_SYNTH : (dark ? SQ_DARK : SQ_LIGHT);

  const showToast = msg=>{setToast(msg);setTimeout(()=>setToast(""),2500)};
  const sq = selected ? player.field[selected.row][selected.col] : null;

  // Хелпер: записать в кэш и форсировать ре-рендер
  function setCacheEntry(key, data) {
    infoCache.current[key] = data;
    setInfoCacheVer(v => v + 1);
  }

  useEffect(()=>{
    player.field.forEach((row,ri)=>row.forEach((s,ci)=>{
      if (s.status==="closed") return;
      const key=`${ri}_${ci}`;
      if (!infoCache.current[key])
        api("GET",`/game/${player.name}/square_info?row=${ri}&col=${ci}`)
          .then(d=>setCacheEntry(key, d)).catch(()=>{});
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
          .then(d=>setCacheEntry(key, d)).catch(()=>{});
    } catch(e){setError(e.message);}
    finally{setLoading(false);}
  }

  async function handleRoll(selectedDay, selectedMonth) {
    setError("");
    // Немедленно переходим на экран колеса — результат загружается там
    setRollResult(null);
    setPhase("roll");
    try {
      const body = {row:selected.row, col:selected.col};
      if (selectedDay   != null) body.selected_day   = selectedDay;
      if (selectedMonth != null) body.selected_month = selectedMonth;
      const r = await api("POST", `/game/${player.name}/roll`, body);
      if (r.type === "date" && r.rolls.length === 0) {
        setPhase("board");
        setRollResult(null);
        setDatePick({row: selected.row, col: selected.col});
        return;
      }
      setRollResult(r);
    }
    catch(e){ setError(e.message); setPhase("board"); setRollResult(null); }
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
  async function doRollForReroll(selectedDay, selectedMonth) {
    setError("");
    // Немедленно переходим на экран колеса — результат загружается там
    setRollResult(null);
    setPhase("reroll_pick");
    try {
      const body = {row:selected.row, col:selected.col};
      if (selectedDay   != null) body.selected_day   = selectedDay;
      if (selectedMonth != null) body.selected_month = selectedMonth;
      const r = await api("POST", `/game/${player.name}/roll`, body);
      if (r.type === "date" && r.rolls.length === 0) {
        setPhase("board");
        setRollResult(null);
        setDatePick({row: selected.row, col: selected.col, forReroll: true});
        return;
      }
      setRollResult(r);
    }
    catch(e){ setError(e.message); setPhase("board"); setRollResult(null); }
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
    setModal({action:"drop",gameName:sq?.current_game?.name||"",tokens:2,
      onConfirm:async(review)=>{
        setLoading(true);setError("");
        try{const p=await api("POST",`/game/${player.name}/drop`,{row:selected.row,col:selected.col,review});setPlayer(p);setModal(null);setSelected(null);showToast("✗ Брошено, +2 токена");}
        catch(e){setError(e.message);setModal(null);}finally{setLoading(false);}
      }});
  }
  function openCompleteModal() {
    const reward = difficultyReward(sq?.difficulty);
    setModal({action:"completed",gameName:sq?.current_game?.name||"",tokens:reward,
      onConfirm:async(review)=>{
        setLoading(true);setError("");
        try{const p=await api("POST",`/game/${player.name}/close`,{row:selected.row,col:selected.col,reason:"completed",review});setPlayer(p);setModal(null);setSelected(null);showToast(`✓ Пройдено! +${reward} токена`);}
        catch(e){setError(e.message);setModal(null);}finally{setLoading(false);}
      }});
  }

  async function fetchNewRoll(callback, selectedName) {
    setLoading(true); setError("");
    try {
      const body = {row: selected.row, col: selected.col};
      if (selectedName) body.selected = selectedName;
      const r = await api("POST", `/game/${player.name}/roll`, body);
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
      spinDuration={settings.spinDuration}
      theme={theme} setTheme={setTheme} settings={settings} updateSettings={updateSettings}/>
  );

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",animation:"fadeUp .4s ease"}}>
      <div style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)"}}>
        <div className="wrap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 2rem"}}>
          <BackBtn onClick={onBack} label="← Меню"/>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600,color:dark?"var(--accent)":"var(--text)"}}>{player.name}</div>
          <div style={{display:"flex",alignItems:"center",gap:"0.75rem"}}>
            <div style={{fontFamily:"var(--font-mono)",fontSize:"0.8rem",color:"var(--amber)",background:"var(--amber-bg)",padding:"0.3rem 0.75rem",borderRadius:"20px"}}>◆ {player.tokens}</div>
            <HelpBtnInHeader/>
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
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
                          <DifficultyBadge difficulty={sq.difficulty}/>
                          {infoCache.current[`${sq.row}_${sq.column}`].condition&&<div style={{fontFamily:"var(--font-mono)",fontSize:"0.72rem",color:"var(--text2)",lineHeight:1.75,whiteSpace:"pre-wrap"}}>{infoCache.current[`${sq.row}_${sq.column}`].condition}</div>}
                        </div>
                      ) : <div style={{fontFamily:"var(--font-mono)",fontSize:"0.75rem",color:"var(--text3)",animation:"softPulse 1.5s ease infinite"}}>загрузка…</div>}
                    </div>
                    <Btn onClick={()=>handleRoll()} disabled={loading} style={{width:"100%"}}>
                      {sq.difficulty === "start" ? "🎮 Выбрать игру" : "▶ Роллить"}
                    </Btn>
                  </div>
                )}
                {sq.status==="in_progress"&&(
                  <div style={{display:"flex",flexDirection:"column",gap:"0.65rem"}}>
                    {sq.current_game&&(
                      <div style={{padding:"0.85rem",background:"var(--card)",border:"1px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow)"}}>
                        {(() => {
                            const g = sq.current_game;
                             const coverUrl = g.header_image || (g.appid ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${g.appid}/header.jpg` : null);
                             return coverUrl ? <img src={coverUrl} alt="" referrerPolicy="no-referrer" style={{width:"100%",aspectRatio:"460/215",objectFit:"cover",borderRadius:"6px",marginBottom:"0.6rem",display:"block"}} onError={e=>e.target.style.display="none"}/> : null;
                        })()}
                        <div style={{display:"flex",alignItems:"center",gap:"0.5rem",flexWrap:"wrap"}}>
                          <div style={{fontFamily:"var(--font-head)",fontSize:"0.95rem",fontWeight:600,lineHeight:1.3}}>{sq.current_game.name}</div>
                          {sq.current_game.appid && (
                            <a href={`https://store.steampowered.com/app/${sq.current_game.appid}`}
                              target="_blank" rel="noreferrer"
                              style={{opacity:0.5,fontSize:"0.85rem",textDecoration:"none",transition:"opacity .15s",flexShrink:0}}
                              onMouseEnter={e=>e.currentTarget.style.opacity="1"}
                              onMouseLeave={e=>e.currentTarget.style.opacity="0.5"}>🔗</a>
                          )}
                        </div>
                        <div style={{display:"flex",gap:"0.5rem",marginTop:"0.45rem",flexWrap:"wrap",alignItems:"center"}}>
                          <DifficultyBadge difficulty={sq.difficulty}/>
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
      {modal&&<ReviewModal action={modal.action} gameName={modal.gameName} tokens={modal.tokens} onConfirm={modal.onConfirm} onCancel={()=>setModal(null)} loading={loading}/>}
      {datePick&&<DatePickModal
        onConfirm={(d,m)=>{
          setDatePick(null);
          if (datePick.forReroll) doRollForReroll(d, m);
          else handleRoll(d, m);
        }}
        onCancel={()=>setDatePick(null)}/>}
      {showWelcome&&<WelcomeModal playerName={player.name} onClose={()=>setShowWelcome(false)}/>}
    </div>
  );
}

// ─── rollToItems — нормализует объект ролла в массив items для FortuneWheel ──
//
// Приоритет источников:
//   1. game_entries  — полные записи пресета {name, appid, hltb_id, image}
//   2. games         — объекты из БД (appid, header_image, review_percent, …)
//   3. game_names    — только строки (устаревший fallback)
//
function rollToItems(roll) {
  if (!roll) return [];

  if (roll.game_entries?.length > 0) {
    return roll.game_entries.map(e => ({
      name:         e.name,
      appid:        e.appid    ?? null,
      hltb_id:      e.hltb_id  ?? null,
      header_image: e.image    ?? null,
      url:          e.url      ?? null,   // произвольная ссылка (GOG, itch.io, …)
      isPreset:     true,
    }));
  }

  if (roll.games?.length > 0) {
    return roll.games;
  }

  // Старый формат — только имена (если бэк не обновлён)
  if (roll.game_names?.length > 0) {
    return roll.game_names.map(n => ({ name: n, isName: true }));
  }

  return [];
}

// ─── ChoiceScreen — выбор игры из карточек (type='choice') ──────────────────
function ChoiceScreen({items, onActivate, onBack, loading, error, dark, theme, settings, updateSettings}) {
  const [selected, setSelected] = useState(null);
  const [hovered,  setHovered]  = useState(null);
  const SW = theme === "synthwave";
  const isDark = dark;
  const PANEL_W     = "360px";
  const cardBg      = SW ? "rgba(8,0,28,0.92)"    : (isDark ? "#1e2838" : "#faf7f2");
  const borderBase  = SW ? "rgba(160,0,255,0.28)"  : (isDark ? "#2a3848" : "#d8cfc0");
  const borderSel   = SW ? "#e040fb"               : "var(--accent)";
  const accentColor = SW ? "#e040fb"               : "var(--accent)";
  const BORDER      = SW ? "1px solid rgba(180,0,255,0.35)" : "1px solid var(--border)";
  const panelBg     = SW ? "rgba(5,0,20,0.82)"     : "var(--card)";

  function handleConfirm() {
    if (!selected) return;
    onActivate(selected);
  }

  return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column",background:SW?"transparent":"var(--bg)",position:"relative",animation:"fadeUp .3s ease"}}>

      {/* Шапка */}
      <div style={{flexShrink:0,padding:"0.75rem 1.25rem",borderBottom:BORDER,
        background:panelBg,backdropFilter:SW?"blur(12px)":"none",
        display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:10}}>
        <div style={{display:"flex",alignItems:"center",gap:"0.75rem"}}>
          <BackBtn onClick={onBack} synthwave={SW}/>
          <div style={{fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-head)",
            fontSize:"0.9rem",fontWeight:600,color:accentColor,letterSpacing:SW?"0.12em":"0"}}>
            {SW?"ВЫБЕРИ ИГРУ":"Выбери игру"}
          </div>
        </div>
        <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
          <span style={{fontFamily:"var(--font-mono)",fontSize:"0.65rem",color:"var(--text3)"}}>
            {"Количество игр:"} {items.length}
          </span>
          <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={()=>{}}/>
        </div>
      </div>

      {/* Трёхколоночный body */}
      <div style={{flex:1,minHeight:0,display:"flex",overflow:"hidden"}}>

        {/* Левый отступ — зеркало правой панели */}
        <div style={{width:PANEL_W,flexShrink:0,borderRight:BORDER,background:panelBg,
          backdropFilter:SW?"blur(12px)":"none"}}/>

        {/* Центр — грид карточек */}
        <div style={{flex:1,overflowY:"auto",padding:"1.25rem 1.5rem"}}>
          {error && (
            <div style={{marginBottom:"1rem",padding:"0.65rem 0.85rem",background:"var(--red-bg)",
              border:"1px solid var(--accent2)",borderRadius:"var(--radius)",
              fontFamily:"var(--font-mono)",fontSize:"0.75rem",color:"var(--accent2)"}}>
              {error}
            </div>
          )}
          <div style={{
            display:"grid",
            gridTemplateColumns:"repeat(auto-fill, minmax(200px, 1fr))",
            gap:"0.75rem",
          }}>
            {items.map((item, i) => {
              const isSel = selected === item;
              const isHov = hovered === i;
              const coverUrl = item.header_image ||
                (item.appid ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.appid}/header.jpg` : null);
              const glowColor = SW ? "#e040fb" : (isDark ? "#00d4f0" : "#4a7fa5");
              return (
                <div key={i}
                  onClick={() => setSelected(isSel ? null : item)}
                  onMouseEnter={() => setHovered(i)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    background: isSel
                      ? (SW ? "rgba(224,64,251,0.15)" : "var(--blue-bg)")
                      : (isHov ? (SW ? "rgba(160,0,255,0.12)" : "var(--bg3)") : cardBg),
                    border: `2px solid ${isSel ? borderSel : (isHov ? (SW?"rgba(180,0,255,0.6)":"var(--border2)") : borderBase)}`,
                    borderRadius:"var(--radius)",
                    cursor:"pointer",
                    overflow:"hidden",
                    transition:"all .15s",
                    boxShadow: isSel ? `0 0 0 2px ${glowColor}44, var(--shadow-md)` : (isHov?"var(--shadow)":"none"),
                    transform: isSel ? "translateY(-2px)" : (isHov?"translateY(-1px)":"none"),
                    position:"relative",
                  }}>
                  {isSel && (
                    <div style={{position:"absolute",top:"0.5rem",right:"0.5rem",zIndex:2,
                      width:"22px",height:"22px",borderRadius:"50%",
                      background:accentColor,display:"flex",alignItems:"center",justifyContent:"center",
                      boxShadow:SW?`0 0 10px ${accentColor}`:"none",
                      fontSize:"0.75rem",color:"#fff",fontWeight:700}}>✓</div>
                  )}
                  {coverUrl && (
                    <div style={{width:"100%",aspectRatio:"460/215",background:"var(--bg3)",overflow:"hidden"}}>
                      <img src={coverUrl} alt={item.name}
                        style={{width:"100%",height:"100%",objectFit:"cover",display:"block",
                          filter:isSel?(SW?"brightness(1.1) saturate(1.2)":"brightness(1.05)"):"none",transition:"filter .15s"}}
                        onError={e=>e.target.style.display="none"}/>
                    </div>
                  )}
                  <div style={{padding:"0.6rem 0.75rem"}}>
                    <div style={{
                      fontSize:"0.82rem",fontWeight:600,lineHeight:1.3,
                      color: isSel ? accentColor : "var(--text)",
                      fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-body)",
                      marginBottom:"0.3rem",
                      whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",
                      transition:"color .15s",
                    }}>{item.name}</div>
                    <div style={{display:"flex",gap:"0.3rem",flexWrap:"wrap"}}>
                      {item.review_percent&&<span style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--green)"}}>★ {item.review_percent}%</span>}
                      {item.release_year &&<span style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--text3)"}}>{item.release_year}</span>}
                      {item.hltb_main   &&<span style={{fontFamily:"var(--font-mono)",fontSize:"0.6rem",color:"var(--amber)"}}>⏱ {item.hltb_main}ч</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Правая панель — карточка выбранной игры */}
        <div style={{width:PANEL_W,flexShrink:0,display:"flex",flexDirection:"column",
          borderLeft:BORDER,background:panelBg,backdropFilter:SW?"blur(12px)":"none",overflow:"hidden"}}>
          <div style={{flex:1,overflowY:"auto",padding:"1rem"}}>
            {selected ? (
              <WinnerCard
                winner={selected}
                isPeek={false}
                onConfirm={handleConfirm}
                onReroll={null}
                rerolling={false}
                onBackToWinner={null}
                hasSpun={true}/>
            ) : (
              <div style={{padding:"1rem",fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",
                fontSize:"0.7rem",color:SW?"#9040cc":"var(--text3)",lineHeight:1.65}}>
                {SW?"НАЖМИ НА КАРТОЧКУ — ЗДЕСЬ ПОЯВИТСЯ ИГРА":"Нажми на карточку — здесь появится выбранная игра"}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── WheelScreen — layout по образцу FreeWheelScreen ────────────────────────
// ─── WheelScreen — layout по образцу FreeWheelScreen ────────────────────────

function WheelScreen({result, selected, player, onActivate, onBack, isRerollPick, loading, error, dark, SQ, spinDuration, onFetchNewRoll, theme, setTheme, settings, updateSettings}) {
  const [rollIdx,    setRollIdx]    = useState(0);
  const [winner,     setWinner]     = useState(null);
  const [spinning,   setSpinning]   = useState(false);
  const [activeIdx,  setActiveIdx]  = useState(null);
  const [peekedItem, setPeekedItem] = useState(null);
  const [rerolling,  setRerolling]  = useState(false);
  const containerRef = useRef(null);
  const spinCtrlRef  = useRef(null);
  const [svgSize, setSvgSize] = useState(320);
  const [svgReady, setSvgReady] = useState(false);
  // Prefetch следующего списка во время вращения
  const prefetchRef  = useRef(null);

  const SW = theme === "synthwave";
  const SW_ACCS = ['#e040fb','#ff4081','#7c4dff','#40c4ff','#ff6d00','#d500f9','#00e5ff','#ff1744','#651fff','#ff9100'];
  const ACCS   = SW ? SW_ACCS : ['#4a90d9','#3aaa72','#d4880a','#8866cc','#2aaa9a','#cc7722','#6655bb','#3388cc','#bb4466','#33aa66','#cc3344'];
  const BORDER = SW ? "1px solid rgba(180,0,255,0.35)" : "1px solid var(--border)";
  const isSlot = settings?.wheelStyle === "slot";
  const [leftPanelOpen, setLeftPanelOpen] = useState(!isSlot);
  const showLeftPanel = leftPanelOpen;

  // Двухэтапный флоу для developer_roll / publisher_roll
  // Все вычисления защищены от result=null через ?.
  const [stage, setStage] = useState('games');
  const hasPreWheel = !!(result?.pre_wheel && result.pre_wheel.length > 0);
  const [preWinner, setPreWinner]     = useState(null);
  const [preSpinning, setPreSpinning] = useState(false);
  const [loadingGames, setLoadingGames] = useState(false);
  const [currentNote, setCurrentNote]   = useState(null);
  const [selectedDate, setSelectedDate] = useState(() => {
    if (result?.type === 'date' && result.selected) {
      const [d, m] = result.selected.split('.').map(Number);
      if (d && m) return {day: d, month: m};
    }
    return null;
  });
  const [datePicking, setDatePicking] = useState(false);
  const preSpinCtrlRef = useRef(null);

  const currentRoll = result?.rolls?.[rollIdx];
  const [items, setItems] = useState(() => result ? rollToItems(result.rolls[rollIdx]) : []);

   // Когда result появляется (был null → стал объектом) — загружаем items
  useEffect(() => {
    if (!result) return;
    const hasPre = !!(result.pre_wheel && result.pre_wheel.length > 0);
    setStage(hasPre ? 'pre' : 'games');
    setItems(rollToItems(result.rolls[rollIdx]));
    setWinner(null);
    setPeekedItem(null);
    setActiveIdx(null);
  }, [result]);

  // Запрашиваем игры для выбранного победителя первого колеса
  async function fetchGamesForSelected(winnerName) {
    if (!onFetchNewRoll) return;
    setLoadingGames(true);
    console.log('[WheelScreen] fetchGamesForSelected:', winnerName);
    onFetchNewRoll(newResult => {
      console.log('[WheelScreen] got result, type:', newResult.type, 'selected:', newResult.selected, 'games:', newResult.rolls?.[0]?.games?.length);
      const newRoll = newResult.rolls?.[0];
      if (newRoll) {
        setItems(rollToItems(newRoll));
        setCurrentNote(newRoll.note ?? null);
      }
      setLoadingGames(false);
      setStage('games');
      setWinner(null);
      setPeekedItem(null);
      setActiveIdx(null);
    }, winnerName);
  }

  // При смене ролла — обновляем список
  useEffect(() => {
    if (!result) return;
    setItems(rollToItems(result.rolls[rollIdx]));
    setWinner(null);
    setPeekedItem(null);
    setActiveIdx(null);
  }, [rollIdx]);

  // При «Крутить ещё раз» — сначала пробуем prefetch, иначе прямой запрос
  async function handleReroll() {
    setWinner(null);
    setPeekedItem(null);
    setActiveIdx(null);
    setRerolling(true);

    // Для type=date prefetch не делается (дата известна, но нужно её передать),
    // поэтому сразу идём в прямой запрос. Для остальных — пробуем prefetch.
    const savedPrefetch = (!selectedDate) ? prefetchRef.current : null;
    prefetchRef.current = null;

    if (savedPrefetch) {
      try {
        const prefetched = await savedPrefetch;
        if (prefetched && prefetched.length > 0) {
          setItems(prefetched);
          setCurrentNote(null);
          setRerolling(false);
          return; // мгновенно — список уже готов
        }
      } catch {}
    }

    // Fallback: прямой запрос
    if (player && selected) {
      try {
        const body = {row: selected.row, col: selected.col};
        if (preWinner?.name) body.selected = preWinner.name;
        // Для type=date передаём сохранённую дату
        if (selectedDate) {
          body.selected_day   = selectedDate.day;
          body.selected_month = selectedDate.month;
        }
        const newResult = await api('POST', `/game/${player.name}/roll`, body);
        // Бэкенд просит выбрать дату заново (дата не была сохранена)
        if (newResult.type === 'date' && newResult.rolls.length === 0) {
          setRerolling(false);
          setDatePicking(true);
          return;
        }
        const newRoll = newResult.rolls?.[rollIdx] ?? newResult.rolls?.[0];
        if (newRoll) {
          setItems(rollToItems(newRoll));
          setCurrentNote(newRoll.note ?? null);
        }
      } catch(e) { console.error(e); }
    }
    setRerolling(false);
  }

  // Размер колеса
  useEffect(() => {
    function measure() {
      if (!containerRef.current) return;
      const {width, height} = containerRef.current.getBoundingClientRect();
      if (!width || !height) return;
      const availH = height - 187;
      const availW = width - 600;
      setSvgSize(Math.max(180, Math.min(availW, availH, 660)));
      setSvgReady(true);
    }
    measure();
    const t = setTimeout(measure, 50);
    const ro = new ResizeObserver(measure);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [stage, result]);

  const displayItem        = peekedItem || winner;
  const isCurrentlyPeeking = !!peekedItem && !!winner && peekedItem !== winner;
  const hasSpun            = !!winner;

  // Пока результат ролла ещё грузится — показываем спиннер
  if (!result) return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column",background:SW?"transparent":"var(--bg)"}}>
      <div style={{flexShrink:0,padding:"0.75rem 1.25rem",display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:10}}>
        <BackBtn onClick={onBack} synthwave={SW}/>
        <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
      </div>
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:"1rem"}}>
        <div style={{width:"40px",height:"40px",border:`2px solid ${SW?"rgba(180,0,255,0.4)":"var(--border)"}`,
          borderTop:`2px solid ${SW?"#e040fb":"var(--accent)"}`,borderRadius:"50%",animation:"spin .75s linear infinite",
          boxShadow:SW?"0 0 16px rgba(224,64,251,0.5)":"none"}}/>
        <div style={{fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",fontSize:"0.72rem",
          color:SW?"#9040cc":"var(--text3)",letterSpacing:"0.1em",animation:"softPulse 1.5s ease infinite"}}>
          {SW?"ЗАГРУЖАЕМ СПИСОК ИГР…":"Загружаем список игр…"}
        </div>
      </div>
    </div>
  );

  if (result.type === "preset_manual") return (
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

  // ── type=choice: показываем грид карточек для выбора ────────────────────────
  if (result.type === "choice") {
    const choiceItems = rollToItems(result.rolls[0]);
    // Если items пустые, но есть note — это manual-инструкция
    if (choiceItems.length === 0 && result.rolls[0]?.note) return (
      <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:"2rem"}}>
        <div className="wrap" style={{display:"flex",flexDirection:"column",gap:"1.5rem",alignItems:"center"}}>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.65rem",color:"var(--text3)",letterSpacing:"0.3em"}}>ВЫБЕРИ ИГРУ</div>
          <div style={{padding:"1.75rem",background:"var(--card)",border:"1px solid var(--border)",borderRadius:"var(--radius)",fontSize:"1rem",lineHeight:1.9,boxShadow:"var(--shadow-md)",width:"100%"}}>
            {result.rolls[0].note}
          </div>
          <Btn onClick={onBack} color="ghost" style={{padding:"0.75rem 2rem"}}>← Назад</Btn>
        </div>
      </div>
    );
    return (
      <ChoiceScreen
        items={choiceItems}
        onActivate={onActivate}
        onBack={onBack}
        loading={loading}
        error={error}
        dark={dark}
        theme={theme}
        settings={settings}
        updateSettings={updateSettings}/>
    );
  }

  // ── Стадия 1: колесо разработчиков / издателей ──────────────────────────────
  if (stage === 'pre') {
    const preItems  = result.pre_wheel;
    const typeLabel = result.type === 'developer_roll' ? 'РАЗРАБОТЧИК' : 'ИЗДАТЕЛЬ';
    const typeLow   = result.type === 'developer_roll' ? 'разработчика' : 'издателя';
    const typeLow2  = result.type === 'developer_roll' ? 'разработчик' : 'издатель';

    return (
      <div ref={containerRef} style={{height:"100vh",display:"flex",overflow:"hidden",background:SW?"transparent":"var(--bg)",position:"relative"}}>

        {/* Левая панель — список кандидатов */}
        <div style={{width:"220px",flexShrink:0,display:"flex",flexDirection:"column",
          borderRight:BORDER,background:SW?"rgba(5,0,20,0.82)":"var(--card)",overflow:"hidden",order:-1,
          backdropFilter:SW?"blur(12px)":"none",zIndex:1}}>
          <div style={{padding:"0.6rem 1rem",fontFamily:"var(--font-mono)",fontSize:"0.56rem",
            letterSpacing:"0.2em",color:SW?"#c080ff":"var(--text3)",textTransform:"uppercase",
            borderBottom:BORDER,flexShrink:0}}>
            <span style={SW?{fontFamily:"'Share Tech Mono',monospace"}:{}}>{typeLabel}Ы — {preItems.length}</span>
          </div>
          <div style={{overflowY:"auto",flex:1}}>
            {preItems.map((item, i) => {
              const isHL  = preWinner?.name === item.name;
              const acc   = ACCS[i % ACCS.length];
              return (
                <div key={i} style={{display:"flex",alignItems:"center",gap:"0.6rem",padding:"0.5rem 1rem",
                  borderLeft:`2px solid ${isHL ? acc : "transparent"}`,
                  borderBottom: i < preItems.length-1 ? BORDER : "none",
                  background: isHL ? acc+(SW?"30":"18") : "transparent",
                  transition:"all .12s"}}>
                  <div style={{width:"5px",height:"5px",borderRadius:"50%",flexShrink:0,
                    background: isHL ? acc : (SW?"#4a1a66":"var(--text3)"),
                    boxShadow: isHL ? `0 0 ${SW?"8":"5"}px ${acc}` : "none", transition:"all .25s"}}/>
                  <div style={{fontSize:"0.76rem",color: isHL ? acc : (SW?"#8040aa":"var(--text2)"),
                    fontWeight: isHL ? 500 : 400,
                    fontFamily:SW?"'Share Tech Mono',monospace":"inherit",
                    whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",transition:"color .15s"}}>
                    {item.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Центр — колесо */}
        <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"stretch",
          overflow:"hidden",position:"relative",isolation:"isolate",zIndex:1}}>

          {/* Шапка */}
          <div style={{flexShrink:0,padding:"0.75rem 1.25rem",
            display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:10}}>
            <BackBtn onClick={onBack} synthwave={SW}/>
            <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
              <span style={{fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",
                fontSize:"0.6rem",color:SW?"#c080ff":"var(--text2)",
                background:SW?"rgba(120,0,200,0.25)":"var(--bg2)",
                padding:"0.2rem 0.55rem",borderRadius:"10px",border:BORDER,
                boxShadow:SW?"0 0 8px rgba(180,0,255,0.2)":"none"}}>
                Шаг 1 из 2 — {typeLow}
              </span>
              <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
            </div>
          </div>

          <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",overflow:"hidden",padding:"0.5rem"}}>
          <WheelOrSlot
            items={preItems}
            onWinner={(item, isSpin) => { setPreWinner(item); setPreSpinning(isSpin); }}
            onActiveIdx={() => {}}
            svgSize={svgSize}
            spinCtrlRef={preSpinCtrlRef}
            spinDuration={settings?.spinDuration}
            synthwave={SW}
            wheelStyle={settings?.wheelStyle}
            spinning={preSpinning}
            hasSpun={!!preWinner}/>
          </div>
        </div>

        {/* Правая панель — победитель + кнопка перехода */}
        <div style={{width:"360px",flexShrink:0,display:"flex",flexDirection:"column",
          borderLeft:BORDER,background:SW?"rgba(5,0,20,0.82)":"var(--card)",overflow:"hidden",
          backdropFilter:SW?"blur(12px)":"none",zIndex:1}}>
          <div style={{flex:1,overflowY:"auto",padding:"1rem",display:"flex",flexDirection:"column",gap:"0.75rem"}}>
            {preWinner ? (
              <div style={{display:"flex",flexDirection:"column",gap:"1rem",animation:"fadeUp .35s cubic-bezier(.34,1.56,.64,1)"}}>
                {/* Карточка победителя */}
                <div style={{background:"var(--card)",border:"1px solid var(--accent)",
                  borderRadius:"calc(var(--radius)*1.4)",overflow:"hidden",
                  boxShadow:"var(--shadow-md)"}}>
                  <div style={{padding:"1rem 1.1rem",
                    background:SW
                      ?"linear-gradient(135deg,rgba(224,64,251,0.1),rgba(64,196,255,0.05))"
                      :"linear-gradient(135deg,rgba(0,212,240,0.07),rgba(128,96,255,0.04))"}}>
                    <div style={{fontFamily:"var(--font-mono)",fontSize:"0.55rem",letterSpacing:"0.22em",
                      color:"var(--text3)",textTransform:"uppercase",marginBottom:"0.5rem"}}>
                      {typeLabel} ВЫБРАН
                    </div>
                    <div style={{fontFamily:"var(--font-head)",fontSize:"1.2rem",fontWeight:700,
                      color:"var(--accent)",
                      textShadow:SW?`0 0 16px var(--accent)`:"none"}}>
                      {preWinner.name}
                    </div>
                  </div>
                </div>

                <Btn onClick={() => fetchGamesForSelected(preWinner.name)}
                  disabled={loadingGames} color="green"
                  style={{width:"100%",padding:"0.9rem",fontWeight:600,fontSize:"0.95rem"}}>
                  {loadingGames ? "Загрузка…" : "▶ Роллить игры →"}
                </Btn>

                <Btn onClick={() => { setPreWinner(null); }} color="ghost"
                  style={{width:"100%",padding:"0.65rem"}}>
                  ↺ Перекрутить
                </Btn>
              </div>
            ) : (
              <div style={{padding:"1rem",
                fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",
                fontSize:"0.7rem",color:SW?"#9040cc":"var(--text3)",lineHeight:1.65}}>
                {preSpinning
                  ? <span style={{animation:"softPulse 0.8s ease infinite",display:"inline-block",
                      color:SW?"#e040fb":"var(--accent)"}}>
                      Выбираем {typeLow}…
                    </span>
                  : `Крути колесо — выбери ${typeLow2}`}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Стадия 2: колесо игр ─────────────────────────────────────────────────────
  if (items.length === 0) return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{textAlign:"center",color:"var(--text3)"}}>
        <div style={{marginBottom:"1rem"}}>Нет игр для ролла</div>
        <Btn onClick={onBack} color="ghost">← Назад</Btn>
      </div>
    </div>
  );

  return (
    <>
    <div ref={containerRef} style={{height:"100vh",display:"flex",overflow:"hidden",background:SW?"transparent":"var(--bg)",position:"relative"}}>

      {/* ── Левая панель: список игр ─────────────────────────────────────── */}
      {showLeftPanel && <div style={{width:"220px",flexShrink:0,display:"flex",flexDirection:"column",
        borderRight:BORDER,background:SW?"rgba(5,0,20,0.82)":"var(--card)",overflow:"hidden",order:-1,
        backdropFilter:SW?"blur(12px)":"none",zIndex:1}}>

        <div style={{padding:"0.6rem 1rem",fontFamily:"var(--font-mono)",fontSize:"0.56rem",
          letterSpacing:"0.2em",color:SW?"#c080ff":"var(--text2)",textTransform:"uppercase",
          borderBottom:BORDER,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
          <span style={SW?{fontFamily:"'Share Tech Mono',monospace"}:{}}>В колесе — {items.length}</span>
          {loading && <span style={{color:SW?"#e040fb":"var(--accent)",animation:"softPulse 1s ease infinite"}}>загрузка…</span>}
        </div>

        <div style={{overflowY:"auto",flex:1}}>
          {items.map((item, i) => {
            const isActive = activeIdx === i;
            const isPeeked = peekedItem === item;
            const isHL     = isActive || isPeeked;
            const acc      = ACCS[i % ACCS.length];
            return (
              <div key={i} onClick={() => { if (!spinning) setPeekedItem(item === peekedItem ? null : item); }}
                style={{display:"flex",alignItems:"center",gap:"0.6rem",padding:"0.5rem 1rem",
                  borderLeft:`2px solid ${isHL ? acc : "transparent"}`,
                  borderBottom: i < items.length-1 ? BORDER : "none",
                  background: isHL ? acc+(SW?"30":"18") : "transparent",
                  cursor: spinning ? "default" : "pointer", transition:"all .12s"}}>
                <div style={{width:"5px",height:"5px",borderRadius:"50%",flexShrink:0,
                  background: isHL ? acc : (SW?"#4a1a66":"var(--text3)"),
                  boxShadow: isHL ? `0 0 ${SW?"8":"5"}px ${acc}` : "none", transition:"all .25s"}}/>
                <div style={{fontSize:"0.76rem",color: isHL ? acc : (SW?"#8040aa":"var(--text2)"),fontWeight: isHL ? 500 : 400,
                  fontFamily:SW?"'Share Tech Mono',monospace":"inherit",
                  whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",transition:"color .15s"}}>
                  {item.name}
                </div>
                {item.review_percent && (
                  <span style={{marginLeft:"auto",fontFamily:"var(--font-mono)",fontSize:"0.62rem",
                    color:SW?"#40c4ff":"var(--green)",flexShrink:0,opacity:0.7}}>
                    {item.review_percent}%
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {result.rolls.length > 1 && (
          <div style={{padding:"0.75rem 1rem",borderTop:BORDER,display:"flex",gap:"0.4rem",alignItems:"center",flexShrink:0}}>
            <span style={{fontFamily:"var(--font-mono)",fontSize:"0.58rem",color:SW?"#9040cc":"var(--text3)",letterSpacing:"0.12em",flex:1}}>РОЛЛ</span>
            {result.rolls.map((_, i) => (
              <button key={i} onClick={() => { setRollIdx(i); setWinner(null); setPeekedItem(null); }}
                style={{width:"22px",height:"5px",borderRadius:"3px",border:"none",
                  background: i===rollIdx ? (SW?"#e040fb":"var(--accent)") : (SW?"rgba(180,0,255,0.2)":"var(--border2)"),
                  cursor:"pointer",transition:"background .2s",
                  boxShadow:i===rollIdx&&SW?"0 0 8px #e040fb":"none"}}/>
            ))}
          </div>
        )}
      </div>}

      {/* ── Центр: колесо ──────────────────────────────────────────────────── */}
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"stretch",
        overflow:"hidden",position:"relative",isolation:"isolate",zIndex:1}}>

        <div style={{flexShrink:0,padding:"0.75rem 1.25rem",
          display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:10}}>
          {/* Назад — к шагу 1 если был pre_wheel, иначе к доске */}
          <div style={{display:"flex",flexDirection:"column",gap:"0.3rem",alignItems:"flex-start"}}>
            <BackBtn
              onClick={hasPreWheel ? () => { setStage('pre'); setWinner(null); setPeekedItem(null); } : onBack}
              label={hasPreWheel ? `← ${preWinner?.name ?? 'Назад'}` : '← Назад'}
              synthwave={SW}/>
            <button onClick={()=>setLeftPanelOpen(v=>!v)} title={leftPanelOpen?"Скрыть список":"Показать список"}
              style={{background:SW?"rgba(5,0,20,0.7)":"var(--card)",border:BORDER,borderRadius:"var(--radius)",
                padding:"0.25rem 0.65rem",fontSize:"0.72rem",color:"var(--text)",cursor:"pointer",
                lineHeight:1,boxShadow:SW?"0 0 10px rgba(180,0,255,0.3)":"none",
                fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-body)",transition:"all .15s"}}
              onMouseEnter={e=>{e.currentTarget.style.borderColor="var(--accent)";e.currentTarget.style.color="var(--accent)";}}
              onMouseLeave={e=>{e.currentTarget.style.borderColor="var(--border2)";e.currentTarget.style.color="var(--text)";}}>
              {leftPanelOpen ? "◀ Список" : "Список ▶"}
            </button>
          </div>
          <div style={{display:"flex",gap:"0.5rem",alignItems:"center"}}>
            {(currentNote ?? currentRoll.note) && (
              <span style={{fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",fontSize:"0.6rem",color:SW?"#c080ff":"var(--text2)",
                background:SW?"rgba(120,0,200,0.25)":"var(--bg2)",padding:"0.2rem 0.55rem",borderRadius:"10px",
                border:BORDER,maxWidth:"260px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",
                boxShadow:SW?"0 0 8px rgba(180,0,255,0.2)":"none"}}>
                {currentNote ?? currentRoll.note}
              </span>
            )}
            {hasPreWheel && (
              <span style={{fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",
                fontSize:"0.6rem",color:"var(--green)",background:"var(--green-bg)",
                padding:"0.2rem 0.55rem",borderRadius:"10px",border:"1px solid var(--green)"}}>
                Шаг 2 из 2
              </span>
            )}
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
          </div>
        </div>

        <div style={{flex:1,minHeight:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",overflow:"hidden",padding:"0.5rem",opacity:svgReady?1:0,transition:"opacity 0.15s ease"}}>
        <WheelOrSlot
          items={items}
          onWinner={(item, isSpin) => {
            setWinner(item); setSpinning(isSpin); setPeekedItem(null);
            // Prefetch следующего списка пока колесо крутится (прямой запрос, без setLoading)
            // Для type=date prefetch не делаем — дата уже известна, запрос быстрый
            if (isSpin && player && selected && !prefetchRef.current && result.type !== 'date') {
              const body = {row: selected.row, col: selected.col};
              if (preWinner?.name) body.selected = preWinner.name;
              prefetchRef.current = api('POST', `/game/${player.name}/roll`, body)
                .then(newResult => {
                  const newRoll = newResult.rolls?.[rollIdx] ?? newResult.rolls?.[0];
                  return newRoll ? rollToItems(newRoll) : null;
                })
                .catch(() => null);
            }
          }}
          onActiveIdx={setActiveIdx}
          svgSize={svgSize}
          spinCtrlRef={spinCtrlRef}
          spinDuration={spinDuration}
          synthwave={SW}
          wheelStyle={settings?.wheelStyle}
          spinning={spinning}
          hasSpun={!!winner}/>
        </div>
      </div>

      {/* ── Правая панель: карточка ──────────────────────────────────────── */}
      <div style={{width:"360px",flexShrink:0,display:"flex",flexDirection:"column",
        borderLeft:BORDER,background:SW?"rgba(5,0,20,0.82)":"var(--card)",overflow:"hidden",
        backdropFilter:SW?"blur(12px)":"none",zIndex:1}}>
        <div style={{flex:1,overflowY:"auto",padding:"1rem"}}>
          {displayItem ? (() => {
            const isChoiceType = result.type === "choice" || result.type === "preset_list";
            return (
            <WinnerCard
              winner={displayItem}
              isPeek={isCurrentlyPeeking || (!winner && !!peekedItem)}
              onConfirm={winner ? () => onActivate(winner) : null}
              onReroll={isChoiceType ? null : handleReroll}
              onRerollDev={isChoiceType ? null : ((result.type === 'developer_roll' || result.type === 'publisher_roll') && hasPreWheel
                ? () => { setStage('pre'); setWinner(null); setPeekedItem(null); setActiveIdx(null); setPreWinner(null); setPreSpinning(false); prefetchRef.current = null; }
                : null)}
              devLabel={result.type === 'publisher_roll' ? 'издателя' : 'разработчика'}
              rerolling={rerolling}
              onBackToWinner={isCurrentlyPeeking ? () => setPeekedItem(null) : null}
              hasSpun={hasSpun}/>
            );
          })() : null}
          {!displayItem && items.length > 0 && winner === null ? (
            <div style={{padding:"1rem",fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",fontSize:"0.7rem",color:SW?"#9040cc":"var(--text3)",lineHeight:1.65}}>
              {spinning
                ? <span style={{animation:"softPulse 0.8s ease infinite",display:"inline-block",color:SW?"#e040fb":"var(--accent)"}}>Выбираем…</span>
                : (SW?"КРУТИ КОЛЕСО — ЗДЕСЬ ПОЯВИТСЯ КАРТОЧКА":"Крути колесо — здесь появится карточка игры")}
            </div>
          ) : null}
          {error && <div style={{marginTop:"0.75rem",color:"var(--accent2)",fontFamily:"var(--font-mono)",fontSize:"0.75rem"}}>{error}</div>}
        </div>
      </div>
    </div>
    {datePicking && <DatePickModal
      onConfirm={async (d, m) => {
        setSelectedDate({day: d, month: m});
        setDatePicking(false);
        setRerolling(true);
        try {
          const body = {row: selected.row, col: selected.col, selected_day: d, selected_month: m};
          if (preWinner?.name) body.selected = preWinner.name;
          const newResult = await api('POST', `/game/${player.name}/roll`, body);
          const newRoll = newResult.rolls?.[rollIdx] ?? newResult.rolls?.[0];
          if (newRoll) { setItems(rollToItems(newRoll)); setCurrentNote(newRoll.note ?? null); }
        } catch(e) { console.error(e); }
        setRerolling(false);
      }}
      onCancel={() => setDatePicking(false)}/>}
    </>
  );
}

// ─── StatsScreen ──────────────────────────────────────────────────────────────
// ─── ActivityFeed — общая лента событий всех игроков ─────────────────────────
function ActivityFeed({stats}) {
  const sIcon  = s=>s==="completed"?"✓":s==="dropped"?"✗":s===""?"▶":"↺";
  const sColor = s=>s==="completed"?"var(--green)":s==="dropped"?"var(--accent2)":s===""?"var(--accent)":"var(--amber)";
  const sBg    = s=>s==="completed"?"var(--green-bg)":s==="dropped"?"var(--red-bg)":s===""?"var(--blue-bg)":"var(--amber-bg)";

  function formatTime(ts) {
    if (!ts) return "";
    const iso = ts.includes("T") ? ts : ts.replace(" ", "T") + "Z";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return ts;
    return d.toLocaleString("ru-RU", {day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});
  }

  const events = stats
    .flatMap(p => (p.records||[]).map(r => ({...r, player: p.name})))
    .sort((a,b) => {
      const ta = a.updated_at || a.created_at || "";
      const tb = b.updated_at || b.created_at || "";
      if (ta !== tb) return tb.localeCompare(ta);
      return (b.id||0) - (a.id||0);
    });

  if (events.length === 0) return <div style={{color:"var(--text3)",fontSize:"0.85rem"}}>Пока нет событий</div>;

  return (
    <div>
      <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"0.5rem"}}>
        <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.2em"}}>
          ВСЕ СОБЫТИЯ — {events.length}
        </div>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:"0.4rem"}}>
        {events.map((e,i)=>(
          <div key={e.id ?? i} style={{padding:"0.7rem 0.9rem",background:`color-mix(in srgb, ${sBg(e.status)} 50%, var(--card))`,border:"1px solid var(--border)",borderRadius:"var(--radius)",boxShadow:"var(--shadow)"}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.75rem"}}>
              <div style={{display:"flex",alignItems:"center",gap:"0.5rem",minWidth:0,flex:1}}>
                <span style={{fontFamily:"var(--font-mono)",fontSize:"0.8rem",fontWeight:600,color:"var(--accent)",flexShrink:0}}>{e.player}</span>
                {e.appid && (
                  <a href={`https://store.steampowered.com/app/${e.appid}`} target="_blank" rel="noreferrer"
                    style={{flexShrink:0,opacity:0.45,transition:"opacity .15s",fontSize:"0.8rem",textDecoration:"none"}}
                    onMouseEnter={ev=>ev.currentTarget.style.opacity="1"} onMouseLeave={ev=>ev.currentTarget.style.opacity="0.45"}>🔗</a>
                )}
                <div style={{fontSize:"0.88rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{e.game_name||"—"}</div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:"0.5rem",flexShrink:0}}>
                <span style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)"}}>{formatTime(e.updated_at||e.created_at)}</span>
                <div style={{padding:"0.15rem 0.5rem",background:"var(--card)",borderRadius:"12px",fontFamily:"var(--font-mono)",fontSize:"0.72rem",color:sColor(e.status)}}>
                  {sIcon(e.status)}
                </div>
              </div>
            </div>
            {e.review && <div style={{fontSize:"0.82rem",color:"var(--text)",lineHeight:1.55,marginTop:"0.35rem",padding:"0.3rem 0.5rem",background:"rgba(0,0,0,0.04)",borderRadius:"4px",whiteSpace:"pre-wrap"}}>{e.review}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── StatsScreen ──────────────────────────────────────────────────────────────
function StatsScreen({onBack, dark, theme, setTheme, settings, updateSettings}) {
  const [stats,setStats]   = useState([]);
  const [loading,setLoading] = useState(true);
  // view: "activity" (общая лента, открывается по умолчанию) | числовой индекс игрока в stats
  const [view,setView]     = useState("activity");
  // Лок клетки на карте
  const [hovCell,setHovCell]   = useState(null); // {ri,ci}
  const [lockedCell,setLockedCell] = useState(null); // {ri,ci} | null
  const interactive_statuses = ["in_progress", "dropped", "opened", "cleared"];
  // all_square_info кэш
  const infoCache = useRef({});

  useEffect(()=>{api("GET","/stats/").then(s=>{setStats(s);setLoading(false);}).catch(()=>setLoading(false));}, []);

  // Загружаем square info при выборе игрока
  useEffect(()=>{
    if (typeof view !== "number") return;
    const pName = stats[view]?.name;
    if (!pName) return;
    api("GET",`/game/${pName}/all_square_info`)
      .then(items=>{items.forEach(({row,col,name,condition})=>{infoCache.current[`${row}_${col}`]={name,condition};});})
      .catch(()=>{});
  },[view]);

  if (loading) return <Loader/>;
  const p = typeof view === "number" ? stats[view] : null;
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
          <BackBtn onClick={onBack} label="← Меню"/>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600}}>Статистика</div>
          <div style={{display:"flex",gap:"0.5rem"}}>
            <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
          </div>
        </div>
      </div>
      <div style={{flex:1,overflowY:"auto"}}>
        <div className="wrap" style={{padding:"1.5rem 2rem",display:"flex",gap:"1.5rem",alignItems:"flex-start"}}>
          {/* Players */}
          <div style={{flex:"0 0 160px",display:"flex",flexDirection:"column",gap:"0.25rem"}}>
            <button onClick={()=>{setView("activity");setLockedCell(null);setHovCell(null);}}
              style={{width:"100%",padding:"0.65rem 0.9rem",background:view==="activity"?"var(--blue-bg)":"transparent",border:"none",borderLeft:`3px solid ${view==="activity"?"var(--accent)":"transparent"}`,borderRadius:"0 var(--radius) var(--radius) 0",color:view==="activity"?"var(--accent)":"var(--text2)",fontSize:"0.9rem",textAlign:"left",cursor:"pointer",transition:"all .15s"}}>
              🕐 Общая активность
            </button>
            <div style={{height:"1px",background:"var(--border)",margin:"0.35rem 0"}}/>
            {stats.map((s,i)=>(
              <button key={s.name} onClick={()=>{setView(i);setLockedCell(null);setHovCell(null);}}
                style={{width:"100%",padding:"0.65rem 0.9rem",background:view===i?"var(--blue-bg)":"transparent",border:"none",borderLeft:`3px solid ${view===i?"var(--accent)":"transparent"}`,borderRadius:`0 var(--radius) var(--radius) 0`,color:view===i?"var(--accent)":"var(--text2)",fontSize:"0.9rem",textAlign:"left",cursor:"pointer",transition:"all .15s"}}>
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
            {view==="activity" ? (
              <ActivityFeed stats={stats}/>
            ) : p ? (
              <>
                {/* Мини-карта с ховером и локом */}
                {p.field && (
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:"0.75rem",marginBottom:"0.5rem",minHeight:"24px"}}>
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
                          const palette = theme==="synthwave" ? SQ_SYNTH : (dark ? SQ_MINI_DARK : SQ_MINI);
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
                    {label:"Пройдено",  val:p.completed,              bg:"var(--green-bg)", color:"var(--green)"},
                    {label:"Брошено",   val:p.dropped,                bg:"var(--red-bg)",   color:"var(--accent2)"},
                    {label:"Реролл",    val:p.rerolled,               bg:"var(--amber-bg)", color:"var(--amber)"},
                    {label:"В процессе",val:p.in_progress?.length||0, bg:"var(--blue-bg)",  color:"var(--accent)"},
                    {label:"Токены",    val:p.tokens,                 bg:"var(--bg3)",      color:"var(--text)"},
                    {label:"🎉 Бинго",  val:p.bingo_count||0,         bg:"var(--green-bg)", color:"var(--green)", hide:!(p.bingo_count>0)},
                  ].map(({label,val,bg,color,hide})=> hide ? null : (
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
                          <div key={i} style={{padding:"0.7rem 0.9rem",background:`color-mix(in srgb, ${sBg(r.status)} 50%, var(--card))`,border:`1px solid ${isFromLocked?"var(--accent)":"var(--border)"}`,borderRadius:"var(--radius)",boxShadow:"var(--shadow)"}}>
                            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.75rem"}}>
                              <div style={{display:"flex",alignItems:"center",gap:"0.5rem",minWidth:0}}>
                                {r.appid&&<a href={`https://store.steampowered.com/app/${r.appid}`} target="_blank" rel="noreferrer" style={{flexShrink:0,opacity:0.45,transition:"opacity .15s",fontSize:"0.8rem",textDecoration:"none"}} onMouseEnter={e=>e.currentTarget.style.opacity="1"} onMouseLeave={e=>e.currentTarget.style.opacity="0.45"}>🔗</a>}
                                <div style={{fontSize:"0.88rem",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.game_name}</div>
                              </div>
                              <div style={{flexShrink:0,padding:"0.15rem 0.5rem",background:"var(--card)",borderRadius:"12px",fontFamily:"var(--font-mono)",fontSize:"0.72rem",color:sColor(r.status)}}>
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

// ─── PRESETS_META — описания пресетов для энциклопедии ────────────────────────
const PRESETS_META = {
  'Я ХОЧУ СОСА(ть)ЛИК':             {emoji:"⚔️",  desc:"Соулслайки от Холипая"},
  'Le Spook':                        {emoji:"👻",  desc:"Хорроры"},
  'Зулин без бороды ЧТО?':          {emoji:"🤔",  desc:"Игры из обзоров Зулина (не все)"},
  'Бумерок':                         {emoji:"💥",  desc:"Бумершутеры от Омгмакса"},
  'Игры по фильмам и мультфильмам':  {emoji:"🎬",  desc:"Многие из этих игр надо еще постараться запустить"},
  'Ха-ха, я в это играл':            {emoji:"😂",  desc:"Игры, пройденные участниками ПГГ на прошлых эвентах"},
  'Первые игры':                     {emoji:"🕹️",  desc:"Самые первые игры участников"},
  'Выбор редакции':                  {emoji:"✍️",  desc:"Любимы и нелюбимые игры от участников"},
  'Старт':                           {emoji:"🚀",  desc:"Лучшие игры по версии Povstancev Govna"},
};

// ─── PresetsScreen — список пресетов ──────────────────────────────────────────
function PresetsScreen({onBack, onOpen, dark, theme, setTheme, settings, updateSettings}) {
  const SW = theme === "synthwave";
  const isDark = dark;

  // Получаем список пресетов с их играми через бэкенд
  const PRESET_NAMES = Object.keys(PRESETS_META);

  const cardBg     = SW ? "rgba(8,0,28,0.92)" : (isDark ? "#1e2838" : "#faf7f2");
  const borderBase = SW ? "rgba(160,0,255,0.28)" : (isDark ? "#2a3848" : "#d8cfc0");
  const BORDER     = SW ? "1px solid rgba(180,0,255,0.35)" : "1px solid var(--border)";

  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",animation:"fadeUp .4s ease"}}>
      {/* Шапка */}
      <div style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)",flexShrink:0}}>
        <div className="wrap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 2rem"}}>
          <BackBtn onClick={onBack} synthwave={SW}/>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600,color:SW?"var(--accent)":"var(--text)"}}>
            Пресеты
          </div>
          <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
        </div>
      </div>

      {/* Грид пресетов */}
      <div style={{flex:1,overflowY:"auto"}}>
        <div className="wrap" style={{padding:"1.75rem 2rem"}}>
          <div style={{
            fontFamily:"var(--font-mono)",fontSize:"0.6rem",letterSpacing:"0.22em",
            color:"var(--text3)",textTransform:"uppercase",marginBottom:"1.25rem",
          }}>
            {PRESET_NAMES.length} пресетов — нажми для просмотра игр
          </div>
          <div style={{
            display:"grid",
            gridTemplateColumns:"repeat(auto-fill, minmax(280px, 1fr))",
            gap:"0.85rem",
          }}>
            {PRESET_NAMES.map(name => {
              const meta = PRESETS_META[name] || {emoji:"🎮", desc:""};
              return (
                <PresetCard
                  key={name}
                  name={name}
                  meta={meta}
                  cardBg={cardBg}
                  borderBase={borderBase}
                  SW={SW}
                  isDark={isDark}
                  onClick={() => onOpen(name)}/>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function PresetCard({name, meta, cardBg, borderBase, SW, isDark, onClick}) {
  const [hov, setHov] = useState(false);
  const accentColor = SW ? "#e040fb" : (isDark ? "#00d4f0" : "#4a7fa5");

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? (SW ? "rgba(224,64,251,0.12)" : "var(--bg3)") : cardBg,
        border: `2px solid ${hov ? accentColor : borderBase}`,
        borderRadius:"var(--radius)",
        padding:"1.1rem 1.25rem",
        cursor:"pointer",
        transition:"all .15s",
        transform: hov ? "translateY(-2px)" : "none",
        boxShadow: hov ? (SW ? `0 0 20px rgba(224,64,251,0.25), var(--shadow-md)` : "var(--shadow-md)") : "none",
        display:"flex",
        flexDirection:"column",
        gap:"0.5rem",
      }}
    >
      <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",gap:"0.75rem"}}>
        <div style={{display:"flex",alignItems:"center",gap:"0.6rem",minWidth:0,flex:1}}>
          <span style={{fontSize:"1.4rem",flexShrink:0,lineHeight:1}}>{meta.emoji}</span>
          <div style={{
            fontFamily: SW ? "'Share Tech Mono',monospace" : "var(--font-head)",
            fontSize:"0.95rem",fontWeight:700,lineHeight:1.3,
            color: hov ? accentColor : "var(--text)",
            transition:"color .15s",
            wordBreak:"break-word",
          }}>
            {name}
          </div>
        </div>
        <span style={{
          flexShrink:0,
          fontFamily:"var(--font-mono)",fontSize:"0.65rem",
          color: hov ? accentColor : "var(--text3)",
          transition:"color .15s",
          paddingTop:"0.1rem",
        }}>→</span>
      </div>
      {meta.desc && (
        <div style={{
          fontSize:"0.78rem",color:"var(--text2)",lineHeight:1.6,
          fontFamily:"var(--font-body)",
        }}>
          {meta.desc}
        </div>
      )}
    </div>
  );
}

// ─── PresetGamesScreen — список всех игр одного пресета ───────────────────────
function PresetGamesScreen({presetName, onBack, dark, theme, setTheme, settings, updateSettings}) {
  const SW = theme === "synthwave";
  const isDark = dark;

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [search, setSearch] = useState("");

  const meta = PRESETS_META[presetName] || {emoji:"🎮", desc:""};
  const PANEL_W = "360px";
  const cardBg = SW ? "rgba(8,0,28,0.92)" : (isDark ? "#1e2838" : "#faf7f2");
  const borderBase = SW ? "rgba(160,0,255,0.28)" : (isDark ? "#2a3848" : "#d8cfc0");
  const accentColor = SW ? "#e040fb" : (isDark ? "#00d4f0" : "#4a7fa5");
  const BORDER = SW ? "1px solid rgba(180,0,255,0.35)" : "1px solid var(--border)";
  const panelBg = SW ? "rgba(5,0,20,0.82)" : "var(--card)";

  useEffect(() => {
    // Запрашиваем все игры пресета без рандома и без обрезки по лимиту
    api("POST", "/game/free_roll", {
      roll_config: {type: "preset", preset: presetName, all: true}
    }).then(result => {
      const roll = result.rolls?.[0];
      if (roll) {
        setItems(rollToItems(roll));
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [presetName]);

  const filtered = search.trim()
    ? items.filter(item => item.name.toLowerCase().includes(search.trim().toLowerCase()))
    : items;

  return (
    <div style={{height:"100vh",display:"flex",flexDirection:"column",background:SW?"transparent":"var(--bg)",position:"relative",animation:"fadeUp .3s ease"}}>

      {/* Шапка */}
      <div style={{flexShrink:0,padding:"0.75rem 1.25rem",borderBottom:BORDER,
        background:panelBg,backdropFilter:SW?"blur(12px)":"none",
        display:"flex",alignItems:"center",justifyContent:"space-between",zIndex:10}}>
        <div style={{display:"flex",alignItems:"center",gap:"0.75rem",minWidth:0,flex:1}}>
          <BackBtn onClick={onBack} synthwave={SW}/>
          <div style={{display:"flex",alignItems:"center",gap:"0.5rem",minWidth:0}}>
            <span style={{fontSize:"1.1rem",flexShrink:0}}>{meta.emoji}</span>
            <div style={{
              fontFamily: SW ? "'Share Tech Mono',monospace" : "var(--font-head)",
              fontSize:"0.95rem",fontWeight:700,
              color:accentColor,
              overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",
            }}>{presetName}</div>
          </div>
        </div>
        <div style={{display:"flex",gap:"0.5rem",alignItems:"center",flexShrink:0}}>
          {!loading && (
            <span style={{fontFamily:"var(--font-mono)",fontSize:"0.65rem",color:"var(--text3)"}}>
              {filtered.length}{filtered.length !== items.length ? `/${items.length}` : ""} игр
            </span>
          )}
          <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={()=>{}}/>
        </div>
      </div>

      {/* Трёхколоночный body */}
      <div style={{flex:1,minHeight:0,display:"flex",overflow:"hidden"}}>

        {/* Левый столбец — заглушка (зеркало правой панели) */}
        <div style={{width:PANEL_W,flexShrink:0,borderRight:BORDER,background:panelBg,
          backdropFilter:SW?"blur(12px)":"none",
          display:"flex",flexDirection:"column",overflow:"hidden"}}>
          {/* Поиск */}
          <div style={{padding:"0.85rem 1rem",borderBottom:BORDER,flexShrink:0}}>
            <input
              placeholder="Поиск по названию…"
              value={search}
              onChange={e => { setSearch(e.target.value); setSelected(null); }}
              style={{
                width:"100%",padding:"0.45rem 0.75rem",
                background:"var(--bg2)",border:"1px solid var(--border2)",
                borderRadius:"var(--radius)",color:"var(--text)",
                fontSize:"0.82rem",outline:"none",fontFamily:"var(--font-body)",
              }}
              onFocus={e => e.target.style.borderColor = accentColor}
              onBlur={e  => e.target.style.borderColor = "var(--border2)"}/>
          </div>
          {/* Мета-описание пресета */}
          {meta.desc && (
            <div style={{padding:"0.85rem 1rem",borderBottom:BORDER,flexShrink:0}}>
              <div style={{fontSize:"0.78rem",color:"var(--text2)",lineHeight:1.6}}>{meta.desc}</div>
            </div>
          )}
          <div style={{flex:1,overflowY:"auto",padding:"0.5rem 0"}}>
            {loading ? (
              <div style={{padding:"1rem",fontFamily:"var(--font-mono)",fontSize:"0.7rem",
                color:"var(--text3)",animation:"softPulse 1.5s ease infinite"}}>загрузка…</div>
            ) : filtered.length === 0 ? (
              <div style={{padding:"1rem",fontFamily:"var(--font-mono)",fontSize:"0.7rem",color:"var(--text3)"}}>
                {search ? "Ничего не найдено" : "Нет игр"}
              </div>
            ) : (
              filtered.map((item, i) => {
                const isSel = selected === item;
                return (
                  <div key={i}
                    onClick={() => setSelected(isSel ? null : item)}
                    style={{
                      display:"flex",alignItems:"center",gap:"0.6rem",
                      padding:"0.5rem 1rem",
                      borderLeft:`2px solid ${isSel ? accentColor : "transparent"}`,
                      borderBottom: i < filtered.length-1 ? BORDER : "none",
                      background: isSel ? (SW?"rgba(224,64,251,0.15)":"var(--blue-bg)") : "transparent",
                      cursor:"pointer",transition:"all .12s",
                    }}
                    onMouseEnter={e => { if(!isSel) e.currentTarget.style.background="var(--bg3)"; }}
                    onMouseLeave={e => { if(!isSel) e.currentTarget.style.background="transparent"; }}
                  >
                    <div style={{
                      width:"5px",height:"5px",borderRadius:"50%",flexShrink:0,
                      background: isSel ? accentColor : "var(--text3)",
                      transition:"all .2s",
                    }}/>
                    <div style={{
                      fontSize:"0.78rem",
                      color: isSel ? accentColor : "var(--text2)",
                      fontWeight: isSel ? 500 : 400,
                      fontFamily: SW ? "'Share Tech Mono',monospace" : "inherit",
                      whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",
                      flex:1,transition:"color .12s",
                    }}>
                      {item.name}
                    </div>
                    <span style={{
                      fontFamily:"var(--font-mono)",fontSize:"0.6rem",
                      color:"var(--text3)",flexShrink:0,
                    }}>{i+1}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Центр — грид обложек */}
        <div style={{flex:1,overflowY:"auto",padding:"1.1rem 1.25rem"}}>
          {loading ? (
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",height:"200px"}}>
              <div style={{width:"32px",height:"32px",border:`2px solid ${SW?"rgba(180,0,255,0.4)":"var(--border)"}`,
                borderTop:`2px solid ${SW?"#e040fb":"var(--accent)"}`,borderRadius:"50%",animation:"spin .75s linear infinite"}}/>
            </div>
          ) : (
            <div style={{
              display:"grid",
              gridTemplateColumns:"repeat(auto-fill, minmax(180px, 1fr))",
              gap:"0.65rem",
            }}>
              {filtered.map((item, i) => {
                const isSel = selected === item;
                const isHov = hovered === i;
                const coverUrl = item.header_image ||
                  (item.appid ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${item.appid}/header.jpg` : null);
                return (
                  <div key={i}
                    onClick={() => setSelected(isSel ? null : item)}
                    onMouseEnter={() => setHovered(i)}
                    onMouseLeave={() => setHovered(null)}
                    style={{
                      background: isSel
                        ? (SW?"rgba(224,64,251,0.15)":"var(--blue-bg)")
                        : (isHov ? (SW?"rgba(160,0,255,0.12)":"var(--bg3)") : cardBg),
                      border:`2px solid ${isSel ? accentColor : (isHov ? (SW?"rgba(180,0,255,0.6)":"var(--border2)") : borderBase)}`,
                      borderRadius:"var(--radius)",
                      cursor:"pointer",overflow:"hidden",
                      transition:"all .15s",
                      boxShadow: isSel ? `0 0 0 2px ${accentColor}44,var(--shadow-md)` : (isHov?"var(--shadow)":"none"),
                      transform: isSel?"translateY(-2px)":(isHov?"translateY(-1px)":"none"),
                      position:"relative",
                    }}
                  >
                    {isSel && (
                      <div style={{position:"absolute",top:"0.4rem",right:"0.4rem",zIndex:2,
                        width:"20px",height:"20px",borderRadius:"50%",
                        background:accentColor,display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:"0.7rem",color:"#fff",fontWeight:700,
                        boxShadow:SW?`0 0 8px ${accentColor}`:"none"}}>✓</div>
                    )}
                    {coverUrl ? (
                      <div style={{width:"100%",aspectRatio:"460/215",background:"var(--bg3)",overflow:"hidden"}}>
                        <img src={coverUrl} alt={item.name}
                          style={{width:"100%",height:"100%",objectFit:"cover",display:"block",
                            filter:isSel?"brightness(1.08)":"none",transition:"filter .15s"}}
                          onError={e=>e.target.style.display="none"}/>
                      </div>
                    ) : (
                      <div style={{width:"100%",aspectRatio:"460/215",background:"var(--bg2)",
                        display:"flex",alignItems:"center",justifyContent:"center",
                        fontSize:"1.5rem",color:"var(--text3)"}}>
                        🎮
                      </div>
                    )}
                    <div style={{padding:"0.55rem 0.7rem"}}>
                      <div style={{
                        fontSize:"0.78rem",fontWeight:600,lineHeight:1.3,
                        color: isSel ? accentColor : "var(--text)",
                        fontFamily: SW ? "'Share Tech Mono',monospace" : "var(--font-body)",
                        whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",
                        transition:"color .15s",
                      }}>{item.name}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Правая панель — карточка выбранной игры */}
        <div style={{width:PANEL_W,flexShrink:0,display:"flex",flexDirection:"column",
          borderLeft:BORDER,background:panelBg,backdropFilter:SW?"blur(12px)":"none",overflow:"hidden"}}>
          <div style={{flex:1,overflowY:"auto",padding:"1rem"}}>
            {selected ? (
              // WinnerCard без кнопок — только просмотр
              <PresetGameCard winner={selected} dark={isDark} SW={SW}/>
            ) : (
              <div style={{padding:"1rem",fontFamily:SW?"'Share Tech Mono',monospace":"var(--font-mono)",
                fontSize:"0.7rem",color:SW?"#9040cc":"var(--text3)",lineHeight:1.65}}>
                {SW ? "НАЖМИ НА КАРТОЧКУ" : "Нажми на карточку — здесь появится информация об игре"}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PresetGameCard — карточка игры для просмотра (без кнопок активации) ─────
function PresetGameCard({winner, dark, SW}) {
  if (!winner) return null;
  const name = winner.name || "";
  const isDark = dark;

  const hasCustomUrl = !!winner.url;
  const hasSteam = !!winner.appid;
  const steamUrl = hasSteam
    ? `https://store.steampowered.com/app/${winner.appid}`
    : (!hasCustomUrl ? `https://store.steampowered.com/search/?term=${encodeURIComponent(name)}` : null);
  const hltbUrl = winner.hltb_id
    ? `https://howlongtobeat.com/game/${winner.hltb_id}`
    : `https://howlongtobeat.com/?q=${encodeURIComponent(name)}`;
  const wikiUrl = hasSteam
    ? `https://www.pcgamingwiki.com/api/appid.php?appid=${winner.appid}`
    : `https://www.pcgamingwiki.com/w/index.php?search=${encodeURIComponent(name)}`;

  function customLinkMeta(url) {
    if (!url) return {emoji:"🔗", label:"Сайт"};
    if (url.includes("gog.com"))    return {emoji:"👾", label:"GOG"};
    if (url.includes("itch.io"))    return {emoji:"🎮", label:"itch.io"};
    if (url.includes("rutracker"))  return {emoji:"🧲", label:"Rutracker"};
    return {emoji:"🔗", label:"Сайт"};
  }
  const customMeta = customLinkMeta(winner.url);

  const coverUrl = winner.header_image ||
    (hasSteam ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${winner.appid}/header.jpg` : null);

  const accentBg = isDark
    ? "linear-gradient(135deg,rgba(0,212,240,0.07),rgba(128,96,255,0.04))"
    : "linear-gradient(135deg,rgba(74,127,165,0.07),rgba(112,96,180,0.04))";

  const accentColor = SW ? "#e040fb" : (isDark ? "#00d4f0" : "#4a7fa5");

  return (
    <div style={{background:"var(--card)",border:`1px solid ${accentColor}`,
      borderRadius:"calc(var(--radius)*1.4)",overflow:"hidden",
      boxShadow:`0 0 0 1px ${isDark?"rgba(0,212,240,0.12)":"rgba(74,127,165,0.18)"}, var(--shadow-md)`,
      animation:"fadeUp .35s cubic-bezier(.34,1.56,.64,1)"}}>

      {coverUrl && (
        <div style={{width:"100%",aspectRatio:"460/215",overflow:"hidden",position:"relative",background:"var(--bg3)"}}>
          <img key={coverUrl} src={coverUrl} alt={name}
            style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}
            onError={e=>e.target.style.display="none"}/>
          <div style={{position:"absolute",inset:0,
            background:"linear-gradient(to bottom, transparent 40%, rgba(0,0,0,0.65) 100%)"}}/>
        </div>
      )}

      <div style={{padding:"0.9rem 1.1rem 0.8rem",background:accentBg,borderBottom:"1px solid var(--border)"}}>
        <div style={{fontFamily:"var(--font-head)",fontSize:"1.05rem",fontWeight:700,lineHeight:1.25,
          color:"var(--text)",marginBottom:"0.5rem"}}>
          {name}
        </div>
        <div style={{display:"flex",gap:"0.35rem",flexWrap:"wrap"}}>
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
        {winner.short_description && (
          <p style={{fontSize:"0.78rem",color:"var(--text2)",lineHeight:1.6,margin:"0.5rem 0 0",
            display:"-webkit-box",WebkitLineClamp:4,WebkitBoxOrient:"vertical",overflow:"hidden"}}>
            {winner.short_description}
          </p>
        )}
      </div>

      <div style={{padding:"0.65rem 1.1rem",display:"flex",gap:"0.4rem"}}>
        {hasCustomUrl && (
          <LinkBtn href={winner.url} emoji={customMeta.emoji} label={customMeta.label}
            bg={isDark?"rgba(128,96,255,0.08)":"rgba(112,96,180,0.08)"}
            color="var(--accent3)" border={isDark?"rgba(128,96,255,0.25)":"rgba(112,96,180,0.2)"}/>
        )}
        {steamUrl && (
          <LinkBtn href={steamUrl} emoji="🎮" label="Steam"
            bg={isDark?"rgba(0,212,240,0.06)":"rgba(74,127,165,0.07)"}
            color="var(--accent)" border={isDark?"rgba(0,212,240,0.2)":"rgba(74,127,165,0.2)"}/>
        )}
        <LinkBtn href={hltbUrl} emoji="⏱" label="HLTB"
          bg="var(--amber-bg)" color="var(--amber)" border="rgba(176,112,32,0.25)"/>
        <LinkBtn href={wikiUrl} emoji="📖" label="PCGWiki"
          bg="var(--green-bg)" color="var(--green)" border="rgba(61,122,92,0.25)"/>
      </div>
    </div>
  );
}

// ─── LoginScreen ──────────────────────────────────────────────────────────────
function LoginScreen({onAuth, theme}) {
  const [input,  setInput]  = useState("");
  const [error,  setError]  = useState("");
  const [shake,  setShake]  = useState(false);
  const [show,   setShow]   = useState(false);
  const inputRef = useRef(null);
  const SW   = theme === "synthwave";
  const dark = theme === "dark" || theme === "synthwave";

  useEffect(() => { inputRef.current?.focus(); }, []);

  function tryLogin() {
    if (input === AUTH_PASSWORD) {
      localStorage.setItem(AUTH_KEY, "1");
      onAuth();
    } else {
      setError("Неверный пароль");
      setShake(true);
      setInput("");
      setTimeout(() => setShake(false), 500);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  const accentColor = SW ? "#e040fb" : (dark ? "#00d4f0" : "#4a7fa5");
  const panelBg     = SW ? "rgba(8,0,28,0.92)" : (dark ? "var(--card)" : "var(--card)");
  const glowStyle   = SW
    ? {boxShadow: "0 0 40px rgba(180,0,255,0.3), 0 8px 48px rgba(0,0,0,0.6)"}
    : {boxShadow: "var(--shadow-md)"};

  return (
    <div style={{
      minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center",
      background: SW ? "transparent" : "var(--bg)",
      padding: "1.5rem",
    }}>
      <div style={{
        width:"100%", maxWidth:"360px",
        background: panelBg,
        border: `1px solid ${SW ? "rgba(180,0,255,0.45)" : "var(--border2)"}`,
        borderRadius: "calc(var(--radius)*1.5)",
        padding: "2.25rem 2rem",
        display:"flex", flexDirection:"column", gap:"1.5rem",
        animation: shake ? "loginShake 0.45s ease" : "fadeUp .4s ease",
        ...glowStyle,
      }}>
        {/* Лого */}
        <div style={{textAlign:"center"}}>
          <div style={{
            fontFamily:"var(--font-head)", fontSize:"2.8rem", fontWeight:700, lineHeight:1,
            color: accentColor,
            textShadow: SW ? `0 0 20px ${accentColor}` : "none",
          }}>PGG</div>
          <div style={{
            fontFamily:"var(--font-mono)", fontSize:"0.58rem", letterSpacing:"0.35em",
            color:"var(--text3)", marginTop:"0.4rem",
          }}>POVSTANCI GOVNA GAUNTLET</div>
        </div>

        {/* Поле пароля */}
        <div style={{display:"flex", flexDirection:"column", gap:"0.5rem"}}>
          <div style={{
            fontFamily:"var(--font-mono)", fontSize:"0.6rem", letterSpacing:"0.2em",
            color:"var(--text3)", textTransform:"uppercase",
          }}>Пароль</div>
          <div style={{position:"relative"}}>
            <input
              ref={inputRef}
              type={show ? "text" : "password"}
              value={input}
              onChange={e => { setInput(e.target.value); setError(""); }}
              onKeyDown={e => e.key === "Enter" && tryLogin()}
              placeholder="••••••••"
              style={{
                width:"100%", padding:"0.85rem 2.8rem 0.85rem 1rem",
                background:"var(--bg2)", border:`1px solid ${error ? "var(--accent2)" : "var(--border2)"}`,
                borderRadius:"var(--radius)", color:"var(--text)", fontSize:"1rem",
                outline:"none", transition:"border-color .2s",
                fontFamily:"var(--font-mono)", letterSpacing: show ? "0" : "0.2em",
              }}
              onFocus={e => e.target.style.borderColor = accentColor}
              onBlur={e  => e.target.style.borderColor = error ? "var(--accent2)" : "var(--border2)"}
            />
            {/* Показать/скрыть пароль */}
            <button
              onClick={() => setShow(s => !s)}
              tabIndex={-1}
              style={{
                position:"absolute", right:"0.75rem", top:"50%", transform:"translateY(-50%)",
                background:"none", border:"none", cursor:"pointer",
                color:"var(--text3)", fontSize:"1rem", lineHeight:1, padding:"0.25rem",
              }}
              title={show ? "Скрыть" : "Показать"}
            >{show ? "🙈" : "👁"}</button>
          </div>
          {error && (
            <div style={{
              fontFamily:"var(--font-mono)", fontSize:"0.72rem",
              color:"var(--accent2)", animation:"fadeUp .2s ease",
            }}>{error}</div>
          )}
        </div>

        {/* Кнопка */}
        <button
          onClick={tryLogin}
          style={{
            width:"100%", padding:"0.9rem",
            background: SW
              ? "linear-gradient(135deg,#7c00cc,#c030ff,#ff40aa)"
              : `linear-gradient(135deg, ${accentColor}, ${dark?"#0090b8":"#3a6f95"})`,
            color:"#fff", border:"none",
            borderRadius:"var(--radius)",
            fontSize:"0.95rem", fontWeight:600,
            fontFamily: SW ? "'Share Tech Mono',monospace" : "var(--font-body)",
            cursor:"pointer", letterSpacing: SW ? "0.1em" : "0",
            boxShadow: SW ? "0 0 20px rgba(180,0,255,0.4)" : "0 4px 20px rgba(74,144,217,0.3)",
            transition:"filter .15s",
          }}
          onMouseEnter={e => e.currentTarget.style.filter="brightness(1.15)"}
          onMouseLeave={e => e.currentTarget.style.filter=""}
        >{SW ? "ВОЙТИ →" : "Войти"}</button>
      </div>

      {/* Анимация тряски при неверном пароле */}
      <style>{`
        @keyframes loginShake {
          0%,100%{transform:translateX(0)}
          15%{transform:translateX(-10px)}
          30%{transform:translateX(10px)}
          45%{transform:translateX(-8px)}
          60%{transform:translateX(8px)}
          75%{transform:translateX(-4px)}
          90%{transform:translateX(4px)}
        }
      `}</style>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [authed, setAuthed] = useState(() => localStorage.getItem(AUTH_KEY) === "1");
  const [screen,setScreen]=useState("menu");
  const [player,setPlayer]=useState(null);
  const [presetName, setPresetName] = useState(null);
  const [theme,setTheme]=useTheme();
  const [settings,updateSettings]=useSettings();
  const SW = theme === "synthwave";
  const dark = theme === "dark" || theme === "synthwave";
  const tp = {theme, setTheme, settings, updateSettings};

  if (!authed) return (
    <>
      <style>{css}</style>
      {SW && <div style={{position:"fixed",inset:0,zIndex:0,pointerEvents:"none"}}><SynthwaveBackground/></div>}
      <div style={{position:"relative",zIndex:1}}>
        <LoginScreen onAuth={() => setAuthed(true)} theme={theme}/>
      </div>
    </>
  );

  return (
    <>
      <style>{css}</style>
      {/* Глобальный фон Synthwave — под всем остальным */}
      {SW && <div style={{position:"fixed",inset:0,zIndex:0,pointerEvents:"none"}}><SynthwaveBackground/></div>}
      <div style={{position:"relative",zIndex:1,minHeight:"100vh"}}>
        {screen==="menu"         &&<MainMenu onPlay={p=>{setPlayer(p);setScreen("game");}} onStats={()=>setScreen("stats")} onWheel={()=>setScreen("freewheel")} onPresets={()=>setScreen("presets")} dark={dark} {...tp}/>}
        {screen==="game"         &&player&&<GameBoard player={player} onBack={()=>setScreen("menu")} dark={dark} {...tp}/>}
        {screen==="stats"        &&<StatsScreen onBack={()=>setScreen("menu")} dark={dark} {...tp}/>}
        {screen==="freewheel"    &&<FreeWheelScreen onBack={()=>setScreen("menu")} dark={dark} {...tp}/>}
        {screen==="presets"      &&<PresetsScreen onBack={()=>setScreen("menu")} onOpen={n=>{setPresetName(n);setScreen("preset_games");}} dark={dark} {...tp}/>}
        {screen==="preset_games" &&presetName&&<PresetGamesScreen presetName={presetName} onBack={()=>setScreen("presets")} dark={dark} {...tp}/>}
      </div>
    </>
  );
}