import { Reveal } from '@/components/ui/reveal';
import { Code2, Cookie, Database, HardDrive, Timer } from 'lucide-react';
import h from '../home.module.css';

const facts = [
  { label: 'Apache-2.0', Icon: Code2 },
  { label: 'Cookie-free', Icon: Cookie },
  { label: 'Self-hostable', Icon: HardDrive },
  { label: 'Postgres', Icon: Database },
  { label: '1–90 day retention', Icon: Timer },
];

export default function TrustStrip() {
  return (
    <Reveal><section className={h.trust} aria-label="Project facts">
      <p>Built in the open for independent developers</p>
      <ul>
        {facts.map(({ label, Icon }) => <li key={label}><Icon aria-hidden="true" />{label}</li>)}
        <li><a href="https://github.com/AmanSagar0607/Zappa">GitHub ↗</a></li>
      </ul>
    </section></Reveal>
  );
}
