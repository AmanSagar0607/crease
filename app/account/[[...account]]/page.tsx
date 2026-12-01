import type { Metadata } from 'next';
import Link from 'next/link';
import { UserProfile } from '@clerk/nextjs';

export const metadata: Metadata = {
  title: 'Account settings — Zappa',
  description: 'Manage your Zappa profile, security settings, and account lifecycle.',
};

export default function AccountPage() {
  return (
    <main className="auth-page account-page">
      <Link className="auth-wordmark" href="/dashboard/home" aria-label="Back to Zappa dashboard">
        Zappa<span aria-hidden="true">.</span>
      </Link>
      <p className="auth-eyebrow">ACCOUNT</p>
      <h1>Your account.</h1>
      <p className="auth-intro">Manage your profile, sign-in methods, and security settings.</p>
      <UserProfile path="/account" routing="path" />
      <div className="account-plan">
        <section id="credits">
          <h2>Credits</h2>
          <p>Zappa’s early access plan does not use credits.</p>
        </section>
        <section id="subscription">
          <h2>Subscription</h2>
          <p>Hosted analytics is free during early access.</p>
          <Link href="/pricing">View pricing</Link>
        </section>
        <section id="billing">
          <h2>Billing</h2>
          <p>There are no charges for the current early access plan.</p>
        </section>
      </div>
    </main>
  );
}
