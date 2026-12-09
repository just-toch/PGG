import { useState } from "react";
import { AUTH_KEY, css, useTheme, useSettings, SynthwaveBackground, LoginScreen } from "./shared";
import HomePage from "./HomePage";
import ArchiveList, { ARCHIVES } from "./ArchiveList";
import PageHeader from "./PageHeader";

export default function App() {
  const [authed, setAuthed] = useState(() => localStorage.getItem(AUTH_KEY) === "1");
  const [page, setPage] = useState("home"); // home | archives | id из ARCHIVES
  const [theme, setTheme] = useTheme();
  const [settings, updateSettings] = useSettings();
  const dark = theme === "dark" || theme === "synthwave";
  const shared = {theme, setTheme, settings, updateSettings};
  const Archive = ARCHIVES.find(a => a.id === page)?.Component;

  return (
    <>
      <style>{css}</style>
      {theme === "synthwave" && <div style={{position:"fixed",inset:0,zIndex:0,pointerEvents:"none"}}><SynthwaveBackground/></div>}
      <div style={{position:"relative",zIndex:1,minHeight:"100vh"}}>
        {!authed ? (
          <div style={{minHeight:"100vh",display:"flex",flexDirection:"column"}}>
            <PageHeader title="Вход" {...shared}/>
            <LoginScreen onAuth={() => setAuthed(true)} theme={theme}/>
          </div>
        )
          : page === "home" ? <HomePage onArchive={() => setPage("archives")} dark={dark} {...shared}/>
          : Archive ? <Archive onExit={() => setPage("archives")} dark={dark} {...shared}/>
          : <ArchiveList onBack={() => setPage("home")} onOpen={setPage} {...shared}/>}
      </div>
    </>
  );
}
