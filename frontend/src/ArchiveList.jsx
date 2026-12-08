import { SettingsBtnInHeader, Btn } from "./shared";
import Archive2026 from "./Archive_2026";

// Новый архив = новая строка здесь
export const ARCHIVES = [
  {id:"archive_2026", title:"ПГГ 2026", Component:Archive2026},
];

export default function ArchiveList({onBack, onOpen, theme, setTheme, settings, updateSettings}) {
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column",animation:"fadeUp .4s ease"}}>
      <div style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)"}}>
        <div className="wrap" style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"1rem 2rem"}}>
          <Btn onClick={onBack} color="ghost" style={{padding:"0.4rem 0.85rem",fontSize:"0.82rem"}}>← Главная</Btn>
          <div style={{fontFamily:"var(--font-head)",fontSize:"1.3rem",fontWeight:600}}>Архив</div>
          <SettingsBtnInHeader settings={settings} updateSettings={updateSettings} theme={theme} setTheme={setTheme}/>
        </div>
      </div>
      <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"0.6rem",padding:"2rem"}}>
        {ARCHIVES.map(a => (
          <Btn key={a.id} onClick={() => onOpen(a.id)} style={{width:"100%",maxWidth:"380px",padding:"0.9rem"}}>{a.title}</Btn>
        ))}
      </div>
    </div>
  );
}
