import Link from 'next/link';
import PlatformLogo, { platforms } from './platform-logos';
import ZappaWordmark from './zappa-wordmark';
import LandingNav from './landing-nav';
import InstallSnippet from './install-snippet';
import LandingProductPreview from './v0-preview/LandingProductPreview';
import s from './landing.module.css';
import h from './home.module.css';
import TrafficScene from './traffic-scene';
import ThemeToggle from './theme-toggle';
import { clerkConfigured } from '@/lib/clerk-config';

const repo = 'https://github.com/AmanSagar0607/Zappa';


const faqs = [
  {
    q: 'Is Zappa really free?',
    a: 'Yes. Hosted Zappa is free for unlimited projects while it is in early access. If paid plans arrive later, existing projects will hear about it well before anything changes.',
  },
  {
    q: 'Do I have to change my site’s code?',
    a: 'You add one script tag, or connect your GitHub repository and Zappa opens a small, reviewable pull request. Nothing is merged automatically — you review and merge it yourself.',
  },
  {
    q: 'Does it work with Next.js?',
    a: 'Yes. Use the @aman-sagar06077/zappa-analytics/next component, the plain ESM package, or the standalone Zappa.js tracker for any HTML site. The docs show all three.',
  },
  {
    q: 'Where does my data live?',
    a: 'Events are stored in Postgres and scoped to your project. You choose a retention window between 1 and 90 days, and you can delete a project and its data at any time.',
  },
  {
    q: 'Do I need a cookie banner?',
    a: 'Zappa is built to collect as little as possible, but compliance depends on where you and your visitors are. The tracker waits for a Zappa:consent event if you need one, and the docs explain the trade-offs honestly.',
  },
  {
    q: 'Can I use my own domain?',
    a: 'Yes. Zappa checks the hostname configured for your project and accepts its www counterpart. Your site keeps its own domain; the tracker simply sends events to the collector.',
  },
  {
    q: 'Who is building Zappa?',
    a: 'Aman, an independent developer. Zappa is open source on GitHub, and the roadmap is shaped by the people using it.',
  },
];


export default function Home() {
  return (
    <div className={`${s.landing} ${h.site}`}>
      <a className={s.skip} href="#main">
        Skip to content
      </a>

      <Link className={h.announcement} href="/pricing">Zappa is free during early access <span aria-hidden="true">→</span></Link>
      <div className={h.navigation}><LandingNav authEnabled={clerkConfigured} /></div>

      <main id="main" className={h.home} tabIndex={-1}>
        <section className={h.hero}>
          <div>
            <a className={h.heroBadge} href="#preview">Open source web analytics <span aria-hidden="true">↘</span></a>
            <h1>See what happens after you ship.</h1>
            <p>Find out who visits, where they come from, and what they do on your site. Built for independent developers.</p>
            <div className={h.actions}>
              <Link className={h.primary} href="/sign-up">Start free ↗</Link>
              <a className={h.secondary} href="#preview">Explore the demo ↓</a>
            </div>
            <div className={h.compatibility}>
              <span>Works with</span>
              <ul aria-label="Supported platforms">
                {platforms.map(({ id, label }) => (
                  <li key={id} title={label}><span className={s.srOnly}>{label}</span><PlatformLogo id={id} /></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <ul className={h.trust} aria-label="Zappa project facts">
          {['Apache-2.0', 'Cookie-free', 'Self-hostable', 'Postgres', '1–90 day retention'].map(fact => <li key={fact}>{fact}</li>)}
        </ul>
        <section className={h.band} aria-label="Tracker demonstration">
          <div className={h.showcase}>
            <div>
              <p className={h.label}>Interactive preview</p>
              <h2>Follow the traffic.</h2>
              <p>Switch metrics or pick a day to explore a week of sample traffic.</p>
              <InstallSnippet />
            </div>
            <TrafficScene />
          </div>
        </section>
        <figure className={h.quote}>
          <blockquote>“Built in the open, without a growth team.”</blockquote>
          <figcaption>Aman, independent developer</figcaption>
        </figure>
        <section id="preview" className={h.band}>
          <h2>Explore the sample dashboard</h2>
          <LandingProductPreview />
        </section>

        <section id="how" className={h.band}>
          <p className={h.label}>GitHub setup</p>
          <h2>From your first push to your first visit.</h2>
          <ol className={h.steps}>
            <li><strong>Add your domain</strong><p>Create a project for the site you want to measure.</p></li>
            <li><strong>Connect your repo</strong><p>Zappa prepares a pull request to add the tracker.</p></li>
            <li><strong>Review and merge</strong><p>Inspect the diff and merge it when you’re ready.</p></li>
            <li><strong>Verify tracking</strong><p>Deploy and visit the site to verify your tracker.</p></li>
          </ol>
          <div className={h.install}><InstallSnippet /></div>
          <Link href="/docs">Read the installation docs ↗</Link>
        </section>

        <section id="notes" className={h.band}>
          <h2>Your site. Your data.</h2>
          <div className={h.values}>
            <article><h3>Control retention</h3><p>Choose a 1–90 day retention window. Delete a project and its data at any time.</p></article>
            <article><h3>Cookie-free tracking</h3><p>The tracker uses no cookies or fingerprinting. It supports a consent event you control.</p></article>
            <article><h3>Read the source</h3><p>Inspect and self-host the Apache-2.0 core.</p><a href={repo}>View on GitHub ↗</a></article>
          </div>
        </section>

        <section id="pricing" className={`${h.band} ${h.price}`}>
          <span aria-hidden="true">$0</span>
          <div><h2>Free during early access.</h2><p>Unlimited hosted projects. No credit card required.</p><Link href="/pricing">See pricing details ↗</Link></div>
        </section>

        <section id="faq" className={h.band}>
          <div><h2>Frequently asked questions</h2><a href={repo + '/issues'}>Ask on GitHub</a></div>
          <div className={h.faq}>{faqs.map(({ q, a }) => <details key={q}><summary>{q}<span aria-hidden="true" /></summary><p>{a}</p></details>)}</div>
        </section>

        <section className={`${h.band} ${h.close}`}>
          <h2>Ready to see your own traffic?</h2>
          <div className={h.actions}><Link className={h.primary} href="/sign-up">Start free ↗</Link><Link href="/v0-preview">Open the full demo ↗</Link></div>
        </section>
      </main>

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
    </div>
  );
}
