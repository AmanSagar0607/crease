import Link from 'next/link';
import TrackerCommands from './TrackerCommands';
import h from '../home.module.css';

export default function GitHubSetup() {
  return (
    <section id="how" className={`${h.band} ${h.setupSection}`}>
      <p className={h.label}>GitHub setup</p>
      <h2>From your first push to your first visit.</h2>
      <div className={h.setupGrid}>
      <ol className={h.steps}>
        <li><strong>Add your domain</strong><p>Create a project for the site you want to measure.</p></li>
        <li><strong>Connect your repo</strong><p>Zappa prepares a pull request to add the tracker.</p></li>
        <li><strong>Review and merge</strong><p>Inspect the diff and merge it when you’re ready.</p></li>
        <li><strong>Verify tracking</strong><p>Deploy and visit the site to verify your tracker.</p></li>
      </ol>
      <div className={h.install}><TrackerCommands /><Link href="/docs">Read the installation docs</Link></div>
      </div>
    </section>
  );
}
