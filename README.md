# LogDrive

**A vehicle logbook for everyday motorists.**

LogDrive is an Android app for keeping the important records of one or more cars in one place: mileage, maintenance, fuel, and vehicle-related expenses. Optional online features include AI-assisted vehicle Q&A and parts discovery through a backend proxy.

- **Android app:** [LogDrive on RuStore](https://www.rustore.ru/catalog/app/com.radikblack.avtojournal)
- **Source code:** this repository
- **Maintainer:** [@radikblack92-eng](https://github.com/radikblack92-eng)

> **Project status:** LogDrive is published on RuStore. The repository is maintained by its original developer. Internationalization is a future direction; do not assume that all languages, currencies, or regional rules are supported yet.

## Features

The current product description includes:

- A garage for multiple vehicles.
- Mileage tracking and maintenance reminders, including engine-oil and timing-belt service.
- Fuel fill-up records and fuel-consumption tracking.
- Vehicle service history and expense records.
- An optional AI mechanic for vehicle-related questions and symptom analysis.
- Parts discovery and links to marketplace offers. Availability depends on configured integrations and external services.
- A local vehicle log that remains available without an internet connection; AI and marketplace features require connectivity.

AI-generated information is a starting point for research, not a substitute for an in-person inspection by a qualified mechanic. Verify part compatibility using the VIN and/or with the seller before ordering.

## Technology

- Expo
- React Native
- TypeScript
- Zustand and AsyncStorage for on-device state persistence
- React Navigation
- Node.js backend proxy for optional AI and marketplace integrations

## Run the mobile app locally

Requirements:

- Node.js (use a current LTS release)
- npm
- Android Studio and Android SDK for Android builds

Install dependencies and start Expo:

```bash
npm install
npm run start
```

To run on an Android device or emulator with the required local Android tooling:

```bash
npm run android
```

## Optional AI and marketplace backend

The mobile app talks to the backend proxy in `server/ai-proxy.mjs`. Third-party provider credentials belong on the server, not in the mobile application.

1. Copy the example environment file:

   ```bash
   cp .env.example .env
   ```

2. Set the required provider credentials in the server environment, such as `GEMINI_API_KEY`. Add marketplace credentials only if you use those integrations.
3. Start the proxy:

   ```bash
   npm run ai:proxy
   ```

4. Configure the app's proxy URL:
   - Android emulator: `http://10.0.2.2:8787`
   - Physical device on the same local network: use the development computer's LAN IP and port `8787`
   - Production: use your deployed HTTPS proxy URL

See [proxy deployment and configuration](docs/proxy-deploy.md) for the full setup.

### Important security note

Any Expo app configuration value with the `EXPO_PUBLIC_` prefix is bundled into the client app and can be extracted from a distributed APK. In particular, `EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY` is **not a secret** and must not be treated as strong authentication. A bearer token embedded in the app can be recovered by users; CORS does not protect a mobile API.

Keep `GEMINI_API_KEY`, `TAKPRODAM_API_KEY`, and other provider credentials exclusively on the backend. The proxy also needs server-side abuse controls (for example, rate limits, quotas, monitoring, and an appropriate client-authentication design). Review [SECURITY.md](SECURITY.md) before deploying or changing authentication.

## Privacy

The app's local log is stored on the device. When a user chooses online AI or marketplace features, the information required for that request may be sent to the configured backend and relevant third-party services. Read the [privacy policy](docs/privacy-policy.html) for details.

## Development checks

```bash
npm run lint
npm run build
```

The live proxy smoke test is separate and requires a running proxy with working external integrations:

```bash
npm run test:proxy
```

Do not run the live proxy smoke test against production unless you intend to make real requests to the configured services.

## Repository layout

| Path | Purpose |
| --- | --- |
| `src/` | Mobile application screens, components, navigation, state, and types |
| `server/` | Backend proxy for AI and marketplace requests |
| `docs/` | RuStore release materials, privacy policy, and deployment notes |
| `scripts/` | Local development, environment, build, and verification scripts |
| `assets/` | App icons and other bundled assets |

## Internationalization roadmap

The goal is to make LogDrive useful to motorists in different countries. Before describing the app as international, the project still needs verified support for:

- Translated interface strings and locale-aware date/time formats.
- Distance and fuel-consumption units (for example, km/l and l/100 km, with miles where appropriate).
- Currency-aware expense display.
- Region-specific maintenance terminology and service intervals.
- Country-specific marketplace and data-provider integrations.

These are roadmap items unless they are already implemented and tested in the current release.

## Licensing and contributions

The current `package.json` declares the ISC license, but this repository does not yet contain a root-level `LICENSE` file. Until the maintainer adds and confirms the actual license text, public visibility should not be treated as permission to reuse, modify, or redistribute the project.

If you want to contribute, open an issue first to discuss the proposed change. Please do not include passwords, API keys, personal data, or other secrets in issues or pull requests.

## Security

Please read [SECURITY.md](SECURITY.md). Do not report vulnerabilities by posting secrets or exploit details in a public issue.
