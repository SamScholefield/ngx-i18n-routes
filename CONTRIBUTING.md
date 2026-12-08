# Contributing to ngx-i18n-routes

Thank you for helping. This page takes you from a fresh clone to a green local run, and then through
a change. The [workspace README](README.md) has the background on each tool mentioned here.

## What you need

- **Node 22** (the version in [`.nvmrc`](.nvmrc)), with the npm that comes with it.
- **Git.**
- For the browser tests only: Google Chrome, or Playwright's own Chromium (see step 4).

Nothing is installed globally: every command below runs the workspace's own tools through `npx`.

## From clone to a green run

1. **Clone and install.**

   ```bash
   git clone https://github.com/SamScholefield/ngx-i18n-routes.git
   cd ngx-i18n-routes
   npm ci
   ```

2. **Run everything once.** This lints both projects, runs their unit tests, and builds the library
   and the demo app:

   ```bash
   npx nx run-many -t lint test build
   ```

   It ends with `Successfully ran targets lint, test, build`. That is the green run: if you see it,
   your setup works.

3. **Look at the demo.**

   ```bash
   npx nx serve test-app
   ```

   Open `http://localhost:4200/benutzer/alle`. The page is in German; switch the language in the
   header and the address changes in place.

4. **Optional: the browser tests.** They need a browser once:

   ```bash
   npx playwright install chromium
   npx nx e2e test-app
   ```

   To use the Chrome that is already on your machine instead of downloading one:

   ```bash
   E2E_BROWSER_CHANNEL=chrome npx nx e2e test-app
   ```

## How the workspace is laid out

- `packages/ngx-i18n-routes` is the library that gets published.
- `apps/test-app` is the demo. It installs the **built** library from a tarball, the way a user's app
  does, so building or serving it also checks the package. This happens by itself: you never install
  the tarball by hand. A plain `npm install` removes it, and the next build puts it back. See
  [The install check](README.md#the-install-check).
- `tools/` holds the checks CI runs on the built package.

## Making a change

1. **Start from a test.** Write the test that shows what is missing or broken, and watch it fail
   before you change the library. Tests sit next to the code as `*.spec.ts`; the ones that need a
   whole router use the helpers in `packages/ngx-i18n-routes/src/testing`.

   ```bash
   npx nx test ngx-i18n-routes
   ```

2. **Make it pass, then run the full set** from step 2 above.

3. **If you changed what the package exports,** the API check fails until you accept the change. Look
   at the difference it prints, then:

   ```bash
   npx nx run ngx-i18n-routes:api-report:update
   ```

   and commit the updated report with your change. A change to that file is a change to the public
   API, and is reviewed as one.

4. **If you changed behaviour, change the [package README](packages/ngx-i18n-routes/README.md) with
   it.** Every claim in it is backed by a test or a stated measurement; keep it that way.

### Checks CI runs that you may want to run first

| What                                        | Command                                                               |
| ------------------------------------------- | --------------------------------------------------------------------- |
| Unit tests with the coverage thresholds     | `npx nx test ngx-i18n-routes -c coverage`                             |
| The public API against the committed report | `npx nx run ngx-i18n-routes:api-report`                               |
| The built package, and its size             | `npx nx run ngx-i18n-routes:package-check`                            |
| The browser tests of the demo               | `npx nx e2e test-app`                                                 |
| The package on another Angular version      | `npx nx build ngx-i18n-routes`, then `node tools/compat/check.mjs 22` |

The last one installs that Angular version into a throwaway folder outside the repository. It needs
npm 11.6 or newer, which Node 24.8 and later ship; see
[Angular versions](README.md#angular-versions).

### When a test passes for you and fails in CI

CI has fewer processor cores, so more test files share one worker, and files in one worker share
global state. Run the tests the way CI does before you look elsewhere:

```bash
VITEST_MAX_WORKERS=1 npx nx test ngx-i18n-routes
```

## Commit messages

The history follows [Conventional Commits](https://www.conventionalcommits.org), and from 1.0.0 the
release tooling reads it to work out the next version and to write the
[changelog](CHANGELOG.md). So the first line matters:

```
<type>: <what changes, in the imperative>
```

| Type                                               | For                                               | Effect on the version |
| -------------------------------------------------- | ------------------------------------------------- | --------------------- |
| `feat`                                             | something a user of the package can now do        | minor                 |
| `fix`                                              | a bug in the package                              | patch                 |
| `docs`, `test`, `refactor`, `chore`, `build`, `ci` | everything that does not change what is published | none                  |

- A breaking change has `!` after the type (`feat!: …`) and a `BREAKING CHANGE:` paragraph that says
  what a user has to do. It raises the major version.
- The body says why, and what a reviewer should know. Wrap it at about 72 characters.
- Refer to the issue at the end: `Closes #12` when the commit finishes it, `Refs #12` otherwise.

## Pull requests

- One topic per pull request, and one commit per issue where that is practical.
- Say what changed and why, how you checked it, and what you did not check.
- CI has to be green: lint, unit tests with coverage, both builds, the API check, the package check,
  the browser tests, and the compatibility check on the oldest and the newest supported Angular.

## Releases

Releases are made by the maintainer. Nothing is published from a contributor's machine.

## Reporting a bug or a vulnerability

- A bug or an idea: [open an issue](https://github.com/SamScholefield/ngx-i18n-routes/issues).
- A security problem: please do not open a public issue. See [SECURITY.md](SECURITY.md).

## Licence

By contributing you agree that your contribution is released under the [MIT licence](LICENSE).
