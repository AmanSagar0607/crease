import TrackerCommands from './TrackerCommands';
import h from '../home.module.css';
import TrafficScene from '../traffic-scene';

export default function HeroPanel() {
  return (
    <section className={h.band} aria-label="Tracker demonstration">
      <div className={h.showcase}>
        <div>
          <p className={h.label}>Interactive preview</p>
          <h2>Follow the traffic.</h2>
          <p>Switch metrics or pick a day to explore a week of sample traffic.</p>
          <TrackerCommands />
        </div>
        <TrafficScene />
      </div>
      <div className={h.panelBenefits}>
        <a href="#notes"><strong>Cookie-free tracking</strong><span>Collect useful signals with the consent event you control.</span></a>
        <a href="#notes"><strong>You set retention</strong><span>Choose a 1–90 day window for your project.</span></a>
        <a href="https://github.com/AmanSagar0607/Zappa"><strong>Open source core</strong><span>Inspect the Apache-2.0 source and self-host.</span></a>
      </div>
    </section>
  );
}
