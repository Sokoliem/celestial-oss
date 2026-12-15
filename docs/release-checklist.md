# Preview release checklist

This checklist applies to the allowlisted packages in
[`scripts/preview-packages.mjs`](../scripts/preview-packages.mjs). Preview
publishing is intentionally separate from ordinary pull-request CI.

## Prepare the release candidate

1. Confirm Node 22 and pnpm 9.15 or newer are active.
2. Confirm every donor import is recorded in
   [`scripts/donor-imports.json`](../scripts/donor-imports.json) with license,
   dependency, public-API, test, and security review receipts.
3. Add a changeset for every publishable package with a user-visible change.
   All package versions must remain prerelease versions.
4. Install exactly from the lockfile and run the complete release gate:

   ```bash
   pnpm install --frozen-lockfile
   pnpm run preview:validate
   pnpm run preview:publish:dry-run -- --tag preview
   ```

5. Open the release-candidate pull request against `master`. Do not publish
   until the full gate is green on the final commit, either in Preview CI or
   in a local `preview:validate` run on that exact commit.

`preview:validate` checks the public dependency boundary, donor ledger,
licenses, formatting, builds, types, framework and demo tests, real PTY
scenarios, and ESM/CommonJS/type imports from freshly packed tarballs.

## One-time npm setup

Do these once, as the npm account that will own the packages:

1. Create the npm organization `celestial-tui` (free plan, public packages)
   at npmjs.com, so the `@celestial-tui/*` scope exists. The `@celestial`
   scope belongs to someone else, which is why the packages use
   `@celestial-tui`.
2. Make sure the same account owns the unscoped `create-celestial` package.
   Versions `1.0.0` and `1.0.1` of it were published and removed earlier, so
   npm will never accept those two numbers again; the preview versions
   (`0.1.0-preview.N`) are not affected.
3. Turn on two-factor authentication for the account.

## Publish from your own machine

This is the path to use while GitHub Actions is unavailable for this
repository. It runs the same publisher the workflow runs.

1. From a clean checkout of the green `master` commit:

   ```bash
   pnpm install --frozen-lockfile
   pnpm run preview:validate
   pnpm run preview:publish:dry-run -- --tag preview
   ```

   Review the printed package and version plan.
2. Sign in: `npm login`. Check it with `npm whoami`.
3. Publish: `pnpm run preview:publish -- --tag preview`.

The publisher refuses the `latest` tag, checks `npm whoami`, and checks every
package version is absent from npm before it publishes the first package.

With two-factor authentication on for writes, npm asks for a one-time code
for each package (19 of them). To avoid that, create a granular access token
with publish rights to `@celestial-tui` and `create-celestial`, the "bypass
two-factor authentication" option and a short expiry, set it for the run with
`npm config set //registry.npmjs.org/:_authToken <token>`, and remove it
afterwards with `npm config delete //registry.npmjs.org/:_authToken`.

A local publish carries no npm provenance record; `--provenance` only works
from GitHub Actions and the publisher stops if it is passed locally.

On Windows the same commands work in PowerShell; the publisher already
resolves `pnpm.cmd` and `npm.cmd`.

## Publish from GitHub Actions

When Actions is available again:

1. Merge the green release candidate to `master`.
2. Run the **Publish preview** workflow once with `dry_run: true` and
   `npm_tag: preview`.
3. Review the printed package/version plan.
4. Re-run the workflow with `dry_run: false` from `master`.

The protected `npm` environment must provide `NPM_TOKEN`; the workflow also
requests an OIDC identity token for npm provenance.

## Verify after publication

1. Confirm every allowlisted package has the expected `preview` dist-tag
   (`npm view @celestial-tui/core dist-tags`), and a provenance record when it
   was published from Actions.
2. In an empty directory, run `npm create celestial@preview my-app` and
   start the generated app.
3. In an empty directory, install `@celestial-tui/core@preview`,
   `@celestial-tui/ui@preview`, and `@celestial-tui/test@preview`; verify both ESM and
   CommonJS imports.
4. Install and launch the Flight Deck demo from the tagged source commit.
5. Create the GitHub release notes from the merged changesets and link the
   exact validation commit.

If publication partially fails, stop. Do not move `latest` and do not retry
the same release plan blindly: determine which immutable versions reached npm,
record the incident, bump the affected prerelease versions, rerun the complete
gate, and publish a coherent replacement set. Prefer npm deprecation plus a
corrective release over unpublishing artifacts consumers may already use.
