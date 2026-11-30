import Link from 'next/link';
import ZappaWordmark from '../zappa-wordmark';
import s from '../landing.module.css';
import h from '../home.module.css';
import ThemeToggle from '../theme-toggle';

const repo = 'https://github.com/AmanSagar0607/Zappa';

export default function Footer() {
  return (
    <footer className={`${s.footer} ${h.footer}`}>
      <div className={s.footerInner}>
        <div>
          <Link className={s.footerBrand} href="/" aria-label="Zappa home">
            <ZappaWordmark variant="footer" />
          </Link>
          <p className={s.footerTagline}>Analytics for the things you make.</p>
        </div>
        <div className={s.footerCol}>
          <h3>Product</h3>
          <ul>
            <li>
              <a href="#how">How it works</a>
            </li>
            <li>
              <Link href="/pricing">Pricing</Link>
            </li>
            <li>
              <Link href="/docs">Documentation</Link>
            </li>
            <li>
              <Link href="/dashboard">Dashboard</Link>
            </li>
          </ul>
        </div>
        <div className={s.footerCol}>
          <h3>Project</h3>
          <ul>
            <li>
              <a href={repo}>GitHub</a>
            </li>
            <li>
              <a href="https://github.com/AmanSagar0607/Zappa/issues">Issues</a>
            </li>
            <li>
              <a href="#faq">FAQ</a>
            </li>
          </ul>
        </div>
        <div>
          <p className={s.footerLegal}>
            Zappa is an independent project. Your data belongs to you, and you can delete it
            whenever you like. Built in the open, without a growth team.
          </p>
        </div>
      </div>
      <div className={s.footerBottom}>
        <span>© 2026 Zappa</span>
        <ThemeToggle />
      </div>
    </footer>
  );
}
