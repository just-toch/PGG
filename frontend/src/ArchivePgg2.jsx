import { useState } from "react";
import mapCsv from "../../data/pgg2/map.csv?raw";
import resultsCsv from "../../data/pgg2/results.csv?raw";
import { ArchiveCounts, ArchiveStatus, formatArchiveNumber } from "./archiveResults";
import PageHeader from "./PageHeader";
import "./ArchiveStats.css";
import readArchiveCsv from "./readArchiveCsv";
import "./ArchivePgg2.css";

const cells = readArchiveCsv(mapCsv);
const results = readArchiveCsv(resultsCsv).map(([player, period, game, roll, status, review, reviewUrl, cellNumber, gameUrl], id) => ({
  id, player, period, game, roll, status, review, reviewUrl, cellNumber, gameUrl,
}));
const players = [...new Set(results.map(record => record.player))];

const cellOutcomes = {
  completed: "Пройдено",
  dropped: "Дроп",
  mixed: "Пройдено и дроп",
  other: "Другой исход",
};

function getCellOutcome(records) {
  if (!records?.length) return undefined;
  const completed = records.some(record => record.status === "Пройдено");
  const dropped = records.some(record => record.status === "Дроп");
  if (completed && dropped) return "mixed";
  if (completed) return "completed";
  if (dropped) return "dropped";
  return "other";
}

function GameTitle({game, gameUrl}) {
  return /^https?:\/\//i.test(gameUrl)
    ? <a href={gameUrl} target="_blank" rel="noreferrer">{game}</a>
    : game;
}

function ArchiveMap({visits}) {
  const [selected, setSelected] = useState(() => {
    const firstVisited = visits?.keys().next().value;
    return cells.find(([number]) => number === firstVisited) ?? cells[0];
  });
  const [number, title, description] = selected;
  const cellGames = visits?.get(number);

  return (
    <div className="pgg2-map">
      <div className="pgg2-grid" aria-label="Клетки карты">
        {cells.map(cell => {
          const outcome = getCellOutcome(visits?.get(cell[0]));
          return (
            <button key={cell[0]} type="button" title={cell[1]}
              aria-label={`Клетка ${cell[0]}. ${cell[1]}${outcome ? `. ${cellOutcomes[outcome]}` : ""}`}
              data-outcome={outcome}
              className={cell[0] === "0" ? "pgg2-start-cell" : undefined}
              aria-pressed={cell === selected} onClick={() => setSelected(cell)}>
              {cell[0] === "0" ? `0 · ${cell[1]}` : cell[0]}
            </button>
          );
        })}
      </div>
      <article className="archive-stats-card" aria-live="polite">
        <div className="archive-stats-meta">Клетка {number}</div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
        {cellGames && (
          <ul className="pgg2-cell-games" aria-label="Игры на клетке">
            {cellGames.map(record => (
              <li key={record.id}>
                <GameTitle {...record}/> <ArchiveStatus status={record.status}/>
              </li>
            ))}
          </ul>
        )}
      </article>
    </div>
  );
}

export default function ArchivePgg2({onExit, dark, ...preferences}) {
  const [player, setPlayer] = useState(players[0]);
  const playerResults = results.filter(record => record.player === player);
  const visits = new Map();
  for (const record of playerResults) {
    if (!record.cellNumber) continue;
    if (!visits.has(record.cellNumber)) visits.set(record.cellNumber, []);
    visits.get(record.cellNumber).push(record);
  }

  return (
    <main>
      <PageHeader title="PGG 2.0" onBack={onExit} backLabel="← Архив" {...preferences}/>
      <div className="wrap page-enter archive-stats" style={{padding:"1.5rem 2rem"}}>
        <nav className="archive-stats-nav" aria-label="Разделы PGG 2.0">
          {players.map(name => (
            <button key={name} type="button" aria-pressed={player === name}
              onClick={() => setPlayer(name)}>
                {name}
                <ArchiveCounts statuses={results.filter(record => record.player === name).map(record => record.status)}/>
              </button>
          ))}
        </nav>
        <section className="archive-stats-content">
          <h1>{player}</h1>
          <div style={{color:"var(--text2)",marginBottom:"1rem"}}>
            <a href="https://docs.google.com/spreadsheets/d/1l5TBZxTBGPEJBbSxXp8NSSKFmjZkOejthu7psknJEsk/edit?usp=sharing" target="_blank" rel="noreferrer" className="archive-stats-link">Таблица сезона ↗</a>
          </div>
            <div className="pgg2-player-map">
              <h2 className="archive-stats-heading">Поле</h2>
              <p className="archive-stats-meta">Посещённые клетки · {visits.size} из {cells.length}</p>
              <ul className="pgg2-map-legend">
                {Object.entries(cellOutcomes).map(([outcome, label]) => (
                  <li key={outcome}><span aria-hidden="true" data-outcome={outcome}/>{label}</li>
                ))}
              </ul>
              <ArchiveMap key={player} visits={visits}/>
            </div>
            <h2 className="archive-stats-heading">История игр</h2>
            <ul className="archive-stats-list" aria-label="История игр">
              {playerResults.map(record => (
                <li key={record.id} className="archive-stats-card" data-status={record.status}>
                  <div className="archive-stats-title">
                    <strong><GameTitle {...record}/></strong>
                    <ArchiveStatus status={record.status}/>
                  </div>
                  <div className="archive-stats-meta">
                    {record.cellNumber && `Клетка ${record.cellNumber} · `}{record.period}{record.roll && ` · Кубик ${formatArchiveNumber(record.roll)}`}
                  </div>
                  {record.review && <p className="archive-stats-review">{record.review}</p>}
                  {/^https?:\/\//i.test(record.reviewUrl) && <a href={record.reviewUrl} target="_blank" rel="noreferrer" className="archive-stats-link">Ссылка из отзыва ↗</a>}
                </li>
              ))}
            </ul>
        </section>
      </div>
    </main>
  );
}
