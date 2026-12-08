import Link from 'next/link';
import { Check, ArrowUpRight, CreditCard, Infinity as InfinityIcon, Code2 } from 'lucide-react';
import s from './pricing-01.module.css';

type PricingPlan = {
  name: string;
  price: string;
  period: string;
  description: string;
  features: readonly string[];
  action: { label: string; href: string; style: string };
  featured?: boolean;
};

export default function Pricing01({ plans }: { plans: readonly PricingPlan[] }) {
  return (
    <section className={s.section} aria-labelledby="pricing-heading">
      <header className={s.header}>
        <span className={s.badge}>Pricing &amp; plans</span>
        <h1 id="pricing-heading">Room for every idea.<br /><span>Free while it’s early.</span></h1>
        <p>Hosted Zappa is free for unlimited projects during early access.<br /> Prefer to run it yourself? The whole stack is open source.</p>
      </header>
      <div className={s.cards}>
        {plans.map((plan, index) => (
          <article key={plan.name} className={`${s.card} ${plan.featured ? s.featured : ''}`}>
            <div className={s.surface}>
              <div className={s.cardTop}><img src={`/originkit/pricing-01/${['basic','enterprise','pro'][index]}.svg`} width={44} height={44} alt="" />{plan.featured && <span className={s.recommended}>Build with us</span>}</div>
              <div className={s.planIntro}><h2>{plan.name}</h2><p>{plan.description}</p></div>
              <div className={s.price}><strong>{plan.price}</strong><span>{plan.period}</span></div>
              {plan.action.href.startsWith('http') ? <a className={s.action} href={plan.action.href}>{plan.action.label}<ArrowUpRight aria-hidden="true" size={16} /></a> : <Link className={s.action} href={plan.action.href}>{plan.action.label}<ArrowUpRight aria-hidden="true" size={16} /></Link>}
            </div>
            <ul className={s.features}>{plan.features.map(feature => <li key={feature}><Check size={15} aria-hidden="true" /><span>{feature}</span></li>)}</ul>
          </article>
        ))}
      </div>
      <div className={s.notice}><p><strong>Free today. No surprises tomorrow.</strong><br />Paid plans may arrive after early access. Existing projects will hear first.</p><Link href="/dashboard/home">Open dashboard <ArrowUpRight size={15} aria-hidden="true" /></Link></div>
      <ul className={s.benefits}><li><CreditCard size={17} aria-hidden="true" />No credit card</li><li><InfinityIcon size={17} aria-hidden="true" />No trial timer</li><li><Code2 size={17} aria-hidden="true" />Apache-2.0 source</li></ul>
    </section>
  );
}
