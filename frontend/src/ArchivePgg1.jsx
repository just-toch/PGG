import { useState } from "react";
import mapImage from "../../data/pgg1/map.png";
import mapCsv from "../../data/pgg1/map.csv?raw";
import resultsCsv from "../../data/pgg1/results.csv?raw";
import { ArchiveCounts, ArchiveStatus, formatArchiveNumber } from "./archiveResults";
import PageHeader from "./PageHeader";
import readArchiveCsv from "./readArchiveCsv";
import "./ArchiveStats.css";

const locations = readArchiveCsv(mapCsv);
const results = readArchiveCsv(resultsCsv);
const players = [...new Set(results.map(([player]) => player))];
const isWebLink = url => /^https?:\/\//i.test(url);

function SeasonMap() {
  const [selected, setSelected] = useState(locations[0]);
  const [number, title, lore, rule] = selected;

  return (
    <>
      <div style={{overflowX:"auto",borderRadius:"var(--radius)"}}>
        <div style={{position:"relative",minWidth:680}}>
          <img src={mapImage} alt="Иллюстрированная карта первого сезона ПГГ с маршрутом из 40 клеток"
            width={1920} height={1080} style={{display:"block",width:"100%",height:"auto"}}/>
          {locations.map(location => {
            const [id, name, , , x, y] = location;
            const active = selected === location;
            return (
              <button key={id} type="button" aria-label={`Клетка ${id}. ${name}`} aria-pressed={active}
                title={`Клетка ${id}. ${name}`} onClick={() => setSelected(location)}
                style={{position:"absolute",left:`${x}%`,top:`${y}%`,transform:"translate(-50%, -50%)",
                  width:"max(3%, 24px)",aspectRatio:1,padding:0,border:0,borderRadius:"50%",cursor:"pointer",
                  background:"transparent",outline:active ? "3px solid #fff" : undefined}}/>
            );
          })}
        </div>
      </div>
      <article className="archive-stats-card" aria-live="polite" style={{marginTop:"0.75rem"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"0.5rem",flexWrap:"wrap"}}>
          <label className="archive-stats-meta">
            Клетка{" "}
            <select value={number} onChange={event => setSelected(locations[Number(event.target.value) - 1])}>
              {locations.map(([id, name]) => <option key={id} value={id}>{id} · {name}</option>)}
            </select>
          </label>
          <a href={mapImage} target="_blank" rel="noreferrer" className="archive-stats-link">Карта в полном размере ↗</a>
        </div>
        <h2 style={{marginTop:"0.65rem"}}>{title}</h2>
        {lore && <p>{lore}</p>}
        <p>{rule}</p>
      </article>
    </>
  );
}

export default function ArchivePgg1({onExit, dark, ...preferences}) {
  const [player, setPlayer] = useState(null);
  return (
    <main>
      <PageHeader title="PGG" onBack={onExit} backLabel="← Архив" {...preferences}/>
      <div className="wrap page-enter archive-stats" style={{padding:"1.5rem 2rem"}}>
        <nav className="archive-stats-nav" aria-label="Разделы PGG">
          <button type="button" aria-pressed={player === null} onClick={() => setPlayer(null)}>Карта</button>
          <hr/>
          {players.map(name => (
            <button key={name} type="button" aria-pressed={player === name} onClick={() => setPlayer(name)}>
                {name}
                <ArchiveCounts statuses={results.filter(([player]) => player === name).map(row => row[5])}/>
              </button>
          ))}
        </nav>
        <section className="archive-stats-content">
          <h1>{player ?? "Карта"}</h1>
          <div style={{color:"var(--text2)",marginBottom:"1rem"}}>
            <a href="https://docs.google.com/spreadsheets/d/1FnukmA-k1XTjGgy10WDH3ItKwy7i9lOJscRf1vgIokg/edit?usp=sharing" target="_blank" rel="noreferrer" className="archive-stats-link">Таблица сезона ↗</a>
          </div>
          {player === null ? <SeasonMap/> : <>
            <h2 className="archive-stats-heading">История игр</h2>
            <ul className="archive-stats-list" aria-label="История игр">
              {results.map(([name, period, game, points, ggp, status, review, cell, gameUrl, reviewUrl], index) => name === player && (
                <li key={index} className="archive-stats-card" data-status={status}>
                  <div className="archive-stats-title">
                    <strong>{isWebLink(gameUrl) ? <a href={gameUrl} target="_blank" rel="noreferrer">{game}</a> : game}</strong>
                    <ArchiveStatus status={status}/>
                  </div>
                  <div className="archive-stats-meta">
                    {[cell && `Клетка ${Number(cell)}`, period, points && `Очки ${formatArchiveNumber(points)}`, ggp && `GGP ${formatArchiveNumber(ggp)}`].filter(Boolean).join(" · ")}
                  </div>
                  {review && <p className="archive-stats-review">{review}</p>}
                  {isWebLink(reviewUrl) && <a href={reviewUrl} target="_blank" rel="noreferrer" className="archive-stats-link">Ссылка из отзыва ↗</a>}
                </li>
              ))}
            </ul>
          </>}
        </section>
      </div>
    </main>
  );
}
