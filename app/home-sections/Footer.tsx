import Link from 'next/link';
import ZappaWordmark from '../zappa-wordmark';
import h from '../home.module.css';
import ThemeToggle from '../theme-toggle';
import FooterWordmark from './FooterWordmark';

const repo = 'https://github.com/AmanSagar0607/Zappa';

export default function Footer() {
  return (
    <footer className={h.siteFooter}>
      <div className={h.footerContent}>
        <div className={h.footerGrid}>
          <div className={h.footerIdentity}>
            <Link href="/" aria-label="Zappa home"><ZappaWordmark variant="footer" /></Link>
            <p>Analytics for the things you make.</p>
            <Link className={h.footerStart} href="/sign-up">Start free <span aria-hidden="true">↗</span></Link>
          </div>
          <nav aria-label="Product links" className={h.footerGroup}>
            <h3>Product</h3>
            <ul>
              <li><a href="/#how">How it works</a></li>
              <li><Link href="/v0-preview">Live preview</Link></li>
              <li><Link href="/pricing">Pricing</Link></li>
              <li><Link href="/dashboard/home">Dashboard</Link></li>
            </ul>
          </nav>
          <nav aria-label="Developer links" className={h.footerGroup}>
            <h3>Developers</h3>
            <ul>
              <li><Link href="/docs">Documentation</Link></li>
              <li><Link href="/docs">Installation</Link></li>
              <li><a href="https://www.npmjs.com/package/@aman-sagar06077/zappa-analytics">npm package ↗</a></li>
            </ul>
          </nav>
          <nav aria-label="Project links" className={h.footerGroup}>
            <h3>Project</h3>
            <ul>
              <li><a href={repo}>GitHub ↗</a></li>
              <li><a href={`${repo}/blob/main/LICENSE`}>Apache-2.0 license ↗</a></li>
              <li><a href={`${repo}/issues`}>Issues ↗</a></li>
              <li><a href="/#faq">FAQ</a></li>
            </ul>
          </nav>
          <nav aria-label="Account links" className={h.footerGroup}>
            <h3>Account</h3>
            <ul>
              <li><Link href="/sign-up">Start free</Link></li>
              <li><Link href="/sign-in">Log in</Link></li>
            </ul>
          </nav>
        </div>
        <div className={h.footerFacts}>
          <a href="/#notes">Cookie-free tracking</a>
          <a href="/#notes">Retention controls</a>
          <Link href="/docs">Self-hosting</Link>
          <Link href="/v0-preview">Explore the dashboard</Link>
        </div>
        <div className={h.footerBar}>
          <div><span>© 2026 Zappa</span><a href={`${repo}/blob/main/LICENSE`}>Apache-2.0</a><span>Cookie-free</span></div>
          <ThemeToggle />
        </div>
        <FooterWordmark />
      </div>
    </footer>
  );
}
