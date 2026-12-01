export const authAppearance = {
  variables: {
    colorPrimary: '#c12c10',
    colorBackground: 'var(--popover)',
    colorInputBackground: 'var(--popover)',
    colorInputText: 'var(--foreground)',
    colorText: 'var(--foreground)',
    colorTextSecondary: 'var(--muted-foreground)',
    colorNeutral: 'var(--foreground)',
    borderRadius: '0.65rem',
  },
  elements: {
    cardBox: 'shadow-none w-full',
    card: 'shadow-none border-0 w-full bg-transparent',
    header: 'hidden',
    socialButtonsBlockButton: 'border border-border shadow-none hover:bg-accent',
    formButtonPrimary: 'font-semibold shadow-none',
    footerActionLink: 'underline-offset-4 hover:underline',
    formFieldInput: 'focus:ring-2 focus:ring-offset-0',
  },
};
