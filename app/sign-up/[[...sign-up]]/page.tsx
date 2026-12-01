import type { Metadata } from 'next';
import Link from 'next/link';
import { SignUp } from '@clerk/nextjs';
import { clerkConfigured } from '@/lib/clerk-config';
import { authAppearance } from '@/app/auth-appearance';

export const metadata: Metadata = {
  title: 'Create an account — Zappa',
  description: 'Create a secure account for your Zappa analytics workspace.',
};

export default function SignUpPage() {
  return (
    <main className="auth-page auth-entry">
      <div className="auth-ramp" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <i key={index} />)}</div>
      <Link className="auth-wordmark" href="/" aria-label="Zappa home">
        <span>z</span>appa
      </Link>
      <section className="auth-entry-card" aria-labelledby="signup-title">
      <h1 id="signup-title">Create an account</h1>
      <p className="auth-intro">Your analytics workspace starts here.</p>
      {clerkConfigured ? (
        <SignUp
          appearance={authAppearance}
          path="/sign-up"
          routing="path"
          signInUrl="/sign-in"
          forceRedirectUrl="/dashboard/home"
        />
      ) : (
        <p className="auth-intro" role="status">
          Account creation is unavailable because Clerk authentication is not configured for this environment.
        </p>
      )}
      </section>
      <p className="auth-footnote">Create an account to measure your site with Zappa.</p>
    </main>
  );
}
