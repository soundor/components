# Releasing

How `@soundor/components` is released to npm and how
[components.soundor.dev](https://components.soundor.dev) is deployed.

## Package releases

1. Add a changeset with `pnpm changeset` for a package change. Keep the peer
   range compatible with a published, tested `@soundor/react` version.
2. The **Release** workflow on `main` opens or updates a version pull request
   with the new version, changelog, and lockfile.
3. Merging that pull request releases to npm. The workflow checks, builds, and
   packs the package without secrets; only its publish job runs in the
   `npm-production` environment, which accepts deployments from `main` alone.
   Changesets creates the tag and the GitHub release.

The repository needs:

- GitHub Actions allowed to create pull requests, or a `RELEASE_PR_TOKEN` with
  contents and pull-request access if release pull requests need to trigger
  required checks.
- npm trusted publishing configured for `soundor/components`, `release.yml`,
  and the environment `npm-production`.

## The website

GitHub Pages deploys from GitHub Actions to the custom domain
`components.soundor.dev`. The **Website** workflow builds and deploys
`apps/website/dist/client`: the **Release** workflow calls it after each npm
release, with the released commit. Run it by hand for a website-only change:

```sh
gh workflow run website.yml -f ref=main
```
