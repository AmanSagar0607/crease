'use client';

import { useState, type PointerEvent } from 'react';
import { createSampleReport } from './v0-preview/sample-report';
import s from './home.module.css';

const report = createSampleReport();
const metrics = ['visitors', 'sessions'] as const;

export default function TrafficScene() {
  const [metric, setMetric] = useState<(typeof metrics)[number]>('visitors');
  const [selected, setSelected] = useState(report.series.length - 1);
  const values = report.series.map((point) => point[metric]);
  const peak = Math.max(...values);

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty('--tilt-x', `${-y * 12}deg`);
    event.currentTarget.style.setProperty('--tilt-y', `${x * 16}deg`);
  }

  return (
    <div className={s.scene} onPointerMove={tilt} onPointerLeave={(event) => {
      event.currentTarget.style.removeProperty('--tilt-x');
      event.currentTarget.style.removeProperty('--tilt-y');
    }}>
      <div className={s.terminal}>
        <div className={s.sceneTop}><span>Traffic overview</span><span>Sample data</span></div>
        <div className={s.sceneControls} role="group" aria-label="Traffic metric">
          {metrics.map((item) => <button key={item} type="button" aria-pressed={metric === item} onClick={() => setMetric(item)}>{item}</button>)}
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
      </div>
    </div>
  );
}
