import { ArchiveStatus } from "./archiveResults";
import PageHeader from "./PageHeader";
import readArchiveCsv from "./readArchiveCsv";
import { useState } from "react";
import resultsCsv from "../../data/pgg3/results.csv?raw";
import presetsCsv from "../../data/pgg3/presets.csv?raw";
import "./ArchiveStats.css";

const sourceUrl = "https://docs.google.com/spreadsheets/d/1Y0oZBtchrmXZjG2E9HY4Tp8wDjka2-ki781IPsN293E/edit?gid=0#gid=0";

const presets = readArchiveCsv(presetsCsv);
const results = readArchiveCsv(resultsCsv)
  .filter(row => row.length === 7)
  .map(([player, challenge, game, result, review, reviewUrl, struckLines], id) => ({
    id, player, challenge, game, result, review,
    reviewUrl: /^https?:\/\//i.test(reviewUrl) ? reviewUrl : "",
    struckLines: struckLines ? struckLines.split(" ").map(Number) : [],
  }));

const players = [...new Set(results.map(record => record.player))];

export default function ArchivePreview({onExit, theme, setTheme, settings, updateSettings}) {
  const [player, setPlayer] = useState(players[0]);
  const [showPresets, setShowPresets] = useState(false);
  const records = results.filter(record => record.player === player);

  return (
    <main style={{minHeight:"100vh"}}>
      <PageHeader title="PGG 3" onBack={onExit} backLabel="← Архив" theme={theme} setTheme={setTheme} settings={settings} updateSettings={updateSettings}/>
      <div className="wrap page-enter archive-stats" style={{padding:"1.5rem 2rem"}}>
        <nav aria-label="Разделы статистики" className="archive-stats-nav">
          {players.map(name => {
            const active = !showPresets && name === player;
            const entries = results.filter(record => record.player === name);
            return (
              <button key={name} type="button" aria-pressed={active} onClick={() => {setPlayer(name); setShowPresets(false);}}>
                {name}
                <div className="archive-stats-count">
                  ✓ {entries.filter(record => record.result === "Пройдено").length} · отложено {entries.filter(record => record.result === "Отложено").length}
                </div>
              </button>
            );
          })}
          <hr/>
          <button type="button" aria-pressed={showPresets} onClick={() => setShowPresets(true)}>
            Пресеты
          </button>
        </nav>
        <section className="archive-stats-content">
          <h1>{showPresets ? "Пресеты" : player}</h1>
          <div style={{color:"var(--text2)",marginBottom:"1rem"}}>
            <a href={sourceUrl} target="_blank" rel="noreferrer" className="archive-stats-link">Таблица сезона ↗</a>
          </div>
          {showPresets ? (
            <ul className="archive-stats-list">
              {presets.map(([title, description, preset, url]) => (
                <li key={title} className="archive-stats-card">
                  <strong>{title}</strong>
                  <p style={{margin:"0.4rem 0 0.65rem",color:"var(--text2)"}}>{description}</p>
                  <a href={url} target="_blank" rel="noreferrer" className="archive-stats-link">{preset} ↗</a>
                </li>
              ))}
            </ul>
          ) : <>
            <h2 className="archive-stats-heading">История игр</h2>
            <ul className="archive-stats-list">
            {records.map(record => {
              const linkedLabel = record.reviewUrl && record.review.length <= 100;
              return (
                <li key={record.id} className="archive-stats-card" data-status={record.result}>
                  <div className="archive-stats-title">
                    <strong>{record.game.split("\n").map((title, index) => (
                      <span key={index} style={{display:"block"}}>
                        {record.struckLines.includes(index) ? <s>{title}</s> : title}
                      </span>
                    ))}</strong>
                    <ArchiveStatus status={record.result}/>
                  </div>
                  <div className="archive-stats-meta">{record.challenge}</div>
                  {record.review && (
                    <p className="archive-stats-review">
                      {linkedLabel
                        ? <a href={record.reviewUrl} target="_blank" rel="noreferrer" className="archive-stats-link">{record.review} ↗</a>
                        : record.review}
                    </p>
                  )}
                  {record.reviewUrl && !linkedLabel && (
                    <a href={record.reviewUrl} target="_blank" rel="noreferrer" className="archive-stats-link">Ссылка из отзыва ↗</a>
                  )}
                </li>
              );
            })}
          </ul></>}
        </section>
      </div>
    </main>
  );
}
