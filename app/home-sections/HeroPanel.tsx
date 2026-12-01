import { Reveal } from '@/components/ui/reveal';
import TrackerCommands from './TrackerCommands';
import h from '../home.module.css';
import TrafficScene from '../traffic-scene';

export default function HeroPanel() {
  return (
    <section className={`${h.band} ${h.trackerSection}`} aria-labelledby="tracker-heading">
      <div className={h.trackerIntro}>
        <p className={h.trackerEyebrow}>Simple web analytics</p>
        <h2 id="tracker-heading">Understand the traffic behind your work.</h2>
        <p>See where visitors come from and what they do, with a tracker you can inspect and control.</p>
      </div>
      <Reveal><div className={h.showcase}>
        <div>
          <p className={h.label}>Interactive preview</p>
          <h3>Follow the traffic.</h3>
          <p>Switch metrics or pick a day to explore a week of sample traffic.</p>
          <TrackerCommands initialMethod="script" methods={['script']} />
        </div>
        <TrafficScene />
      </div></Reveal>
      <div className={h.panelBenefits}>
        <a href="#notes"><strong>Cookie-free tracking</strong><span>Collect useful signals with the consent event you control.</span></a>
        <a href="#notes"><strong>You set retention</strong><span>Choose a 1–90 day window for your project.</span></a>
        <a href="https://github.com/AmanSagar0607/Zappa"><strong>Open source core</strong><span>Inspect the Apache-2.0 source and self-host.</span></a>
      </div>
    </section>
  );
}
