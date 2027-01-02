# Security policy

LogDrive handles vehicle records and can optionally communicate with an online backend for AI and marketplace features. Please avoid sharing private vehicle information, VINs, account credentials, or API tokens in public issues.

## Reporting a vulnerability

Please do not publish exploitable details or secrets in a public GitHub issue. Use GitHub's private vulnerability reporting feature for this repository if it is enabled. If private reporting is unavailable, contact the maintainer through the contact method listed on the LogDrive RuStore page and ask for a private security-reporting channel. Include only the minimum information needed to reproduce the issue.

## Deployment and secret handling

- Never commit `.env`, production environment files, signing keys, provider API keys, or access tokens.
- Keep Gemini, TakProdam, and other third-party provider credentials on the backend only.
- Values prefixed with `EXPO_PUBLIC_` are embedded in the mobile client and must be considered public.
- In particular, a proxy bearer token embedded in an APK can be extracted. It is not a substitute for robust client authentication.
- CORS is not an authentication mechanism for native mobile clients.
- Production proxy operators should configure HTTPS, request-size limits, rate limits, quotas, monitoring, and abuse-response procedures.
- Avoid logging full user prompts, VINs, or other identifying vehicle information unless necessary and disclosed.

## Scope

This policy covers the LogDrive source code and the backend proxy in this repository. Third-party services and marketplace providers have their own security policies and data-handling practices.
