import { ArchiveStatus } from "./archiveResults";
import { useState } from "react";
import playersCsv from "../../data/sgg/players.csv?raw";
import resultsCsv from "../../data/sgg/results.csv?raw";
import PageHeader from "./PageHeader";
import readArchiveCsv from "./readArchiveCsv";
import "./ArchiveStats.css";

const players = readArchiveCsv(playersCsv);
const results = readArchiveCsv(resultsCsv).filter(row => row[8] !== "Реролл");
const hoursFormat = new Intl.NumberFormat("ru-RU", { style: "unit", unit: "hour", unitDisplay: "short" });
const isWebLink = url => /^https?:\/\//i.test(url);
const formatHours = value => value && Number.isFinite(Number(value)) ? hoursFormat.format(Number(value)) : "";

export default function ArchiveSgg({onExit, dark, ...preferences}) {
  const [player, setPlayer] = useState(players[0]);
  const [name, totalHours] = player;
  const entries = results.filter(([participant]) => participant === name);

  return (
    <main>
      <PageHeader title="СГГ" onBack={onExit} backLabel="← Архив" {...preferences}/>
      <div className="wrap page-enter archive-stats" style={{padding:"1.5rem 2rem"}}>
        <nav className="archive-stats-nav" aria-label="Участники СГГ">
          {players.map(participant => (
            <button key={participant[0]} type="button" aria-pressed={participant === player}
              onClick={() => setPlayer(participant)}>
              {participant[0]}
              <span className="archive-stats-count">Игр · {results.filter(([name]) => name === participant[0]).length}</span>
            </button>
          ))}
        </nav>
        <section className="archive-stats-content">
          <h1>{name}</h1>
          <div style={{color:"var(--text2)",marginBottom:"1rem"}}>
            <a href="https://docs.google.com/spreadsheets/d/1zbNF9pvtiWzlydjkIWBVZYVlpqTphte9Mbf7W2knntM/edit?usp=sharing" target="_blank" rel="noreferrer" className="archive-stats-link">Таблица сезона ↗</a>
          </div>
          {formatHours(totalHours) && <p className="archive-stats-meta" style={{margin:"0 0 0.75rem"}}>Длительность челленджа · {formatHours(totalHours)}</p>}
          <h2 className="archive-stats-heading">История игр</h2>
          <ul className="archive-stats-list" aria-label="История игр">
            {entries.map(([, game, period, review, hours, recording, gameUrl, recordingUrl, status], index) => (
              <li key={index} className="archive-stats-card" data-status={status}>
                <div className="archive-stats-title">
                  <strong>{isWebLink(gameUrl) ? <a href={gameUrl} target="_blank" rel="noreferrer">{game}</a> : game}</strong>
                  <ArchiveStatus status={status}/>
                </div>
                <div className="archive-stats-meta">{[period, formatHours(hours)].filter(Boolean).join(" · ")}</div>
                {review && <p className="archive-stats-review">{review}</p>}
                {isWebLink(recordingUrl)
                  ? <a href={recordingUrl} target="_blank" rel="noreferrer" className="archive-stats-link">{recording === recordingUrl ? "Запись" : recording || "Запись"} ↗</a>
                  : recording && <p className="archive-stats-meta">{recording}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
