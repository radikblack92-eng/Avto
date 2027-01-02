# Contributing to LogDrive

Thank you for your interest in LogDrive.

## Before you start

- Check existing issues and pull requests to avoid duplicate work.
- For a substantial change, open an issue first and describe the problem and proposed approach.
- Keep changes focused and explain user-visible behavior changes.

## Local setup

1. Install a current Node.js LTS release and npm.
2. Run `npm install`. (The lockfile is being reconciled; switch back to `npm ci` once it is synchronized.)
3. Start the Expo app with `npm run start`.
4. For Android, use `npm run android` with Android Studio and the Android SDK configured.

Optional backend setup is documented in [docs/proxy-deploy.md](docs/proxy-deploy.md). Never commit local environment files or provider credentials.

## Before opening a pull request

Run the checks relevant to your change:

```bash
npm run lint
npm test
npm run build
```

If you change proxy behavior, also test it locally. The live proxy smoke test can make requests to external services; do not run it against production without intending to do so.

## Pull request checklist

- [ ] Explain the problem and the solution.
- [ ] Keep the change scoped and include screenshots for UI changes where useful.
- [ ] Update documentation when setup, behavior, or configuration changes.
- [ ] Add or update tests when practical.
- [ ] Confirm no API keys, passwords, signing credentials, or personal data are included.
- [ ] Mention any limitations or manual testing not performed.

By contributing, you confirm that you have the right to submit the contribution. The repository's reuse and contribution terms should be clarified by the maintainer in a root-level license before external contributions are accepted.
