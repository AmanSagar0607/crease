import type { Metadata } from 'next';
import Countdown from './Countdown';
import WaitlistForm from './WaitlistForm';
import Cta02 from '@/components/originkit/cta-02';
import s from './waitlist.module.css';

export const metadata: Metadata = {
  title: 'Join the Zappa waitlist',
  description: 'Get early access to Zappa, privacy-conscious analytics for independent developers.',
};

export default function WaitlistPage() {
  const launchDate = process.env.NEXT_PUBLIC_ZAPPA_LAUNCH_DATE;
  const launchAt = launchDate ? new Date(launchDate).getTime() : Number.NaN;
  const badge = Number.isFinite(launchAt) && launchAt > Date.now()
    ? `Coming soon in ${new Date(launchAt).getUTCFullYear()}`
    : 'Early access';

  return <main id="main"><a className={s.skip} href="#waitlist-title">Skip to content</a><Cta02 badge={badge} countdown={<Countdown target={launchDate} />}><WaitlistForm /></Cta02></main>;
}
