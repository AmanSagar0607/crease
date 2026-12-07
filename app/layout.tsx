import { ClerkProvider } from '@clerk/nextjs';
import Script from 'next/script';
import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import ThemeProvider from './theme-provider';
import { Toaster } from '@/components/ui/sonner';
import { clerkConfigured } from '@/lib/clerk-config';
import { Analytics } from '@aman-sagar06077/zappa-analytics/next';
import AuthDataCache from './auth-data-cache';
import LoadingProbe from './loading-probe';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: 'Zappa — Calm analytics for independent developers',
  description:
    'A quiet analytics workspace for independent developers. Create an account, connect a site, and see what people actually do — nothing more.',
};

export const viewport: Viewport = { themeColor: '#F0EFEB' };

const clerkAppearance = {
  variables: {
    colorPrimary: '#c12c10',
    colorBackground: 'var(--popover)',
    colorInputBackground: 'var(--popover)',
    colorInputText: 'var(--foreground)',
    colorText: 'var(--foreground)',
    colorTextSecondary: 'var(--muted-foreground)',
    colorNeutral: 'var(--foreground)',
    borderRadius: '0.75rem',
  },
  elements: {
    cardBox: 'shadow-none',
    card: 'shadow-none border border-border',
    formButtonPrimary: 'font-semibold shadow-none hover:opacity-90',
    footerActionLink: 'underline-offset-4 hover:underline',
    formFieldInput: 'focus:ring-2 focus:ring-offset-0',
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const app = <ThemeProvider>{children}<Toaster /></ThemeProvider>;

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <Script id="Zappa-theme-init" strategy="beforeInteractive">
          {`(function(){document.documentElement.classList.add('js');var key='Zappa-theme',theme='light';try{var stored=localStorage.getItem(key);if(stored==='system'||stored==='light'||stored==='dark')theme=stored;}catch(e){}var resolved=theme==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):theme;var root=document.documentElement;root.classList.remove('light','dark');root.classList.add(resolved);root.setAttribute('data-theme',resolved);root.style.colorScheme=resolved;})();`}
        </Script>
      </head>
      <body>
        {process.env.NODE_ENV === 'development' && <LoadingProbe />}
        {clerkConfigured ? <ClerkProvider appearance={clerkAppearance}><AuthDataCache>{app}</AuthDataCache></ClerkProvider> : app}
        <Analytics
          projectId={process.env.NEXT_PUBLIC_ZAPPA_PROJECT_ID!}
          writeKey={process.env.NEXT_PUBLIC_ZAPPA_WRITE_KEY!}
          endpoint={process.env.NEXT_PUBLIC_ZAPPA_ENDPOINT}
        />
      </body>
    </html>
  );
}
