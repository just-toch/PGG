import PageHeader from "./PageHeader";
import { Btn } from "./shared";
import Archive2026 from "./Archive_2026";
import ArchivePreview from "./ArchivePreview";
import ArchivePgg2 from "./ArchivePgg2";
import ArchivePgg1 from "./ArchivePgg1";
import ArchiveSgg from "./ArchiveSgg";

// Новый архив = новая строка здесь
export const ARCHIVES = [
  {id:"archive_2026", title:"PGG 2026", Component:Archive2026},
  {id:"archive_preview", title:"PGG 3", Component:ArchivePreview},
  {id:"archive_pgg2", title:"PGG 2.0", Component:ArchivePgg2},
  {id:"archive_pgg1", title:"PGG", Component:ArchivePgg1},
  {id:"archive_sgg", title:"СГГ", Component:ArchiveSgg},
];

export default function ArchiveList({onBack, onOpen, theme, setTheme, settings, updateSettings}) {
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column"}}>
      <PageHeader title="Архив" onBack={onBack} backLabel="← Главная" theme={theme} setTheme={setTheme} settings={settings} updateSettings={updateSettings}/>
      <div className="page-enter" style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"0.6rem",padding:"2rem"}}>
        {ARCHIVES.map(a => (
          <Btn key={a.id} onClick={() => onOpen(a.id)} style={{width:"100%",maxWidth:"380px",padding:"0.9rem"}}>{a.title}</Btn>
        ))}
      </div>
    </div>
  );
}
