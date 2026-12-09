import { Btn, SettingsBtnInHeader } from "./shared";

export default function PageHeader({title, onBack, backLabel = "← Назад", start, actions, ...preferences}) {
  return (
    <header style={{background:"var(--card)",borderBottom:"1px solid var(--border)",boxShadow:"var(--shadow)",flexShrink:0}}>
      <div className="wrap page-header">
        <div className="page-header-start">
          {onBack && <Btn onClick={onBack} color="ghost" style={{padding:"0.4rem 0.85rem",fontSize:"0.82rem"}}>{backLabel}</Btn>}
          {start}
        </div>
        <div className="page-header-title">{title}</div>
        <div className="page-header-actions">{actions}<SettingsBtnInHeader {...preferences}/></div>
      </div>
    </header>
  );
}
