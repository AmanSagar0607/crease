import type { Metadata } from 'next';
import Link from 'next/link';
import { SignIn } from '@clerk/nextjs';
import { clerkConfigured } from '@/lib/clerk-config';
import { authAppearance } from '@/app/auth-appearance';

export const metadata: Metadata = {
  title: 'Sign in — Zappa',
  description: 'Sign in to your Zappa analytics workspace.',
};

export default function SignInPage() {
  return (
    <main className="auth-page auth-entry">
      <div className="auth-ramp" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <i key={index} />)}</div>
      <Link className="auth-wordmark" href="/" aria-label="Zappa home">
        <span>z</span>appa
      </Link>
      <section className="auth-entry-card" aria-labelledby="signin-title">
      <h1 id="signin-title">Welcome back</h1>
      <p className="auth-intro">Sign in to see what is working across your sites.</p>
      {clerkConfigured ? (
        <SignIn
          appearance={authAppearance}
          path="/sign-in"
          routing="path"
          signUpUrl="/sign-up"
          forceRedirectUrl="/dashboard/home"
        />
      ) : (
        <p className="auth-intro" role="status">
          Sign-in is unavailable because Clerk authentication is not configured for this environment.
        </p>
      )}
      </section>
      <p className="auth-footnote">See what happens after you ship.</p>
    </main>
  );
}
