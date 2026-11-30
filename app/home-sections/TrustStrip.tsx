import h from '../home.module.css';

export default function TrustStrip() {
  return (
    <ul className={h.trust} aria-label="Zappa project facts">
      {['Apache-2.0', 'Cookie-free', 'Self-hostable', 'Postgres', '1–90 day retention'].map(fact => <li key={fact}>{fact}</li>)}
    </ul>
  );
}
