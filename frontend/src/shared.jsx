import { useState, useEffect, useRef } from "react";

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const AUTH_PASSWORD = "pgg2026"; // ← сменить пароль здесь

export const AUTH_KEY      = "pgg_authed";

// ─── Themes ───────────────────────────────────────────────────────────────────
export const LIGHT_VARS = `
  --bg:#f2ede4; --bg2:#ebe4d8; --bg3:#e2d9cb; --card:#faf7f2;
  --border:#d8cfc0; --border2:#c8bfb0;
  --accent:#4a7fa5; --accent-h:#3a6f95; --accent2:#b85448; --accent3:#7060a0;
  --text:#2a2420; --text2:#6a5e52; --text3:#a89880;
  --green:#3d7a5c; --green-bg:#d4ead8; --amber:#b87020; --amber-bg:#f0e0c0;
  --blue-bg:#ccddf0; --red-bg:#f0d4d0; --overlay:rgba(42,36,32,0.55);
  --radius:10px; --shadow:0 2px 12px rgba(60,40,20,0.08); --shadow-md:0 4px 24px rgba(60,40,20,0.12);
  --font-head:'Fraunces',serif; --font-mono:'DM Mono',monospace; --font-body:'DM Sans',sans-serif;
`;

export const DARK_VARS = `
  --bg:#141820; --bg2:#1a2030; --bg3:#202838; --card:#1e2838;
  --border:#2a3848; --border2:#364858;
  --accent:#00d4f0; --accent-h:#00b8d8; --accent2:#ff4060; --accent3:#8060ff;
  --text:#d0e4f8; --text2:#96b8d0; --text3:#607888;
  --green:#00e878; --green-bg:#003820; --amber:#f0a000; --amber-bg:#282000;
  --blue-bg:#0a2040; --red-bg:#280a18; --overlay:rgba(0,5,20,0.75);
  --radius:6px; --shadow:0 2px 16px rgba(0,180,240,0.07); --shadow-md:0 4px 32px rgba(0,180,240,0.14);
  --font-head:'Share Tech Mono',monospace; --font-mono:'Share Tech Mono',monospace; --font-body:'Exo 2',sans-serif;
`;

export const SYNTHWAVE_VARS = `
  --bg:#04000f; --bg2:#0a0020; --bg3:#120030; --card:rgba(8,0,28,0.92);
  --border:rgba(160,0,255,0.28); --border2:rgba(200,0,255,0.45);
  --accent:#e040fb; --accent-h:#cc20e0; --accent2:#ff4081; --accent3:#40c4ff;
  --text:#f0d8ff; --text2:#c890f0; --text3:#8850b0;
  --green:#00e878; --green-bg:rgba(0,80,40,0.55); --amber:#f0a000; --amber-bg:rgba(60,30,0,0.55);
  --blue-bg:rgba(0,60,120,0.45); --red-bg:rgba(80,0,40,0.45); --overlay:rgba(4,0,20,0.82);
  --radius:6px; --shadow:0 2px 20px rgba(180,0,255,0.15); --shadow-md:0 4px 40px rgba(180,0,255,0.25);
  --font-head:'Share Tech Mono',monospace; --font-mono:'Share Tech Mono',monospace; --font-body:'Exo 2',sans-serif;
`;

export const css = `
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
  .page-enter{animation:fadeUp .4s ease}
  .page-header{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) minmax(0,1fr);align-items:center;gap:.5rem;padding:1rem 2rem;min-height:4.75rem}
  .page-header-start,.page-header-actions{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
  .page-header-actions{justify-content:flex-end}
  .page-header-title{font-family:var(--font-head);font-size:1.3rem;font-weight:600;text-align:center;overflow-wrap:anywhere}
  @media (max-width:600px){.page-header{padding:.75rem 1rem;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr) minmax(0,1fr)}}
  @media (prefers-reduced-motion:reduce){.page-enter{animation:none}}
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

export function useTheme() {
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
export const DEFAULT_SETTINGS = { spinDuration: 4, fontSize: 100, wheelStyle: "wheel" };

export function loadSettings() {
  try { return {...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem("pgg_settings")||"{}")}; }
  catch { return DEFAULT_SETTINGS; }
}

export function saveSettings(s) { localStorage.setItem("pgg_settings", JSON.stringify(s)); }

export function useSettings() {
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
export function SettingsPanel({onClose, settings, updateSettings, theme, setTheme}) {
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

export function SettingsBtnInHeader({settings, updateSettings, theme, setTheme}) {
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

export function Btn({onClick, disabled, color="accent", children, style={}}) {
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

// ─── SynthwaveBackground — ретроволна фон ────────────────────────────────────
export function SynthwaveBackground() {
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

export const Row = ({label, hint, children}) => (
  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"1rem",padding:"0.75rem 0",borderBottom:"1px solid var(--border)"}}>
    <div>
      <div style={{fontSize:"0.9rem",color:"var(--text)"}}>{label}</div>
      {hint && <div style={{fontSize:"0.72rem",color:"var(--text3)",marginTop:"0.15rem"}}>{hint}</div>}
    </div>
    <div style={{display:"flex",alignItems:"center",gap:"0.75rem",flexShrink:0}}>{children}</div>
  </div>
);

// ─── LoginScreen ──────────────────────────────────────────────────────────────
export function LoginScreen({onAuth, theme}) {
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
      flex:1, display:"flex", alignItems:"center", justifyContent:"center",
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
