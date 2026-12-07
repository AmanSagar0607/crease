# Authenticated browser testing

Use a Clerk development instance and a dedicated test user. Store `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, and `CLERK_TEST_USER_EMAIL` in an untracked `.env.test.local`. Load that file into both the Playwright runner and its Next.js test server. Keep authentication state files out of git.

Use a serial Playwright setup project with `clerkSetup()` from `@clerk/testing/playwright`. Declare it as a dependency of authenticated projects. Use `setupClerkTestingToken({ page })` before navigating to Clerk flows and `clerk.signIn({ page, emailAddress })` for the development user. See [Clerk’s Playwright setup](https://clerk.com/docs/guides/development/testing/playwright/overview) and [authenticated flows](https://clerk.com/docs/guides/development/testing/playwright/test-authenticated-flows).

Playwright, Clerk testing helpers, and MSW are installed as development dependencies. Authenticated projects and mock fixtures still need to be wired into the runner.
