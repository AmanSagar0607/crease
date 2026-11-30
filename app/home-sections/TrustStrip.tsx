import h from '../home.module.css';

export default function TrustStrip() {
  return (
    <div className={h.trust}>
      <p>Built in the open for independent developers</p>
      <ul aria-label="Zappa project facts">
        {['Apache-2.0', 'Cookie-free', 'Self-hostable', 'Postgres', '1–90 day retention'].map(fact => <li key={fact}>{fact}</li>)}
        <li><a href="https://github.com/AmanSagar0607/Zappa">GitHub ↗</a></li>
      </ul>
    </div>
  );
}
