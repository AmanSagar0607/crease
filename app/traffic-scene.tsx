'use client';

import { useState } from 'react';
import { createSampleReport } from './v0-preview/sample-report';
import s from './home.module.css';

const report = createSampleReport();
const metrics = ['visitors', 'sessions'] as const;

export default function TrafficScene() {
  const [metric, setMetric] = useState<(typeof metrics)[number]>('visitors');
  const [selected, setSelected] = useState(report.series.length - 1);
  const values = report.series.map((point) => point[metric]);
  const peak = Math.max(...values);


  return (
    <div className={s.scene}>
      <div className={s.terminal}>
        <div className={s.sceneTop}><span>Traffic overview</span><span>Sample data</span></div>
        <div className={s.sceneControls} role="radiogroup" aria-label="Traffic metric" onKeyDown={(event) => { if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return; event.preventDefault(); const next = metric === 'visitors' ? 'sessions' : 'visitors'; setMetric(next); event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next === 'visitors' ? 0 : 1]?.focus(); }}>
          {metrics.map((item) => <button key={item} type="button" role="radio" aria-checked={metric === item} tabIndex={metric === item ? 0 : -1} onClick={() => setMetric(item)}>{item}</button>)}
        </div>
        <p className={s.readout} aria-live="polite"><strong>{values[selected]}</strong> {metric} · Day {selected + 1}</p>
        <div className={s.chart} role="group" aria-label="Daily sample traffic">
          {values.map((value, index) => (
            <button key={index} type="button" aria-pressed={index === selected} aria-label={`Day ${index + 1}, ${value} ${metric}`} onFocus={() => setSelected(index)} onClick={() => setSelected(index)}>
              <span className={s.bar} style={{ height: `${value / peak * 100}%` }} />
              <span className={s.day}>{index + 1}</span>
            </button>
          ))}
        </div>
        <table className={s.srOnly}><caption>Daily sample traffic</caption><thead><tr><th>Day</th><th>Visitors</th><th>Sessions</th></tr></thead><tbody>{report.series.map((point, index) => <tr key={point.date}><th>{index + 1}</th><td>{point.visitors}</td><td>{point.sessions}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
