import h from '../home.module.css';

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

export default function Faq() {
  return (
    <section id="faq" className={`${h.band} ${h.faqSection}`}>
      <div><h2>Frequently asked questions</h2><a href={repo + '/issues'}>Ask on GitHub</a></div>
      <div className={h.faq}>{faqs.map(({ q, a }) => <details key={q}><summary>{q}<span aria-hidden="true" /></summary><p>{a}</p></details>)}</div>
    </section>
  );
}
