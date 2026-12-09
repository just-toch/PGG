import { Btn } from "./shared";
import PageHeader from "./PageHeader";

export default function HomePage({onArchive, dark, ...preferences}) {
  return (
    <div style={{minHeight:"100vh",display:"flex",flexDirection:"column"}}>
      <PageHeader title="Главная" {...preferences}/>
      <div className="page-enter" style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:"2rem",padding:"2rem"}}>
        <div style={{textAlign:"center"}}>
          <div style={{fontFamily:"var(--font-head)",fontSize:"3.5rem",fontWeight:700,color:dark?"var(--accent)":"var(--text)",lineHeight:1}}>PGG</div>
          <div style={{fontFamily:"var(--font-mono)",fontSize:"0.62rem",color:"var(--text3)",letterSpacing:"0.35em",marginTop:"0.4rem"}}>POVSTANCI GOVNA GAUNTLET</div>
        </div>
        <Btn onClick={onArchive} style={{width:"100%",maxWidth:"380px",padding:"0.9rem"}}>Архив</Btn>
      </div>
    </div>
  );
}
