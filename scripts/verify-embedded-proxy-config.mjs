#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const candidates = [
  join(root, "android", "app", "build", "intermediates", "assets", "release", "mergeReleaseAssets", "app.config"),
  join(root, "android", "app", "build", "intermediates", "assets", "debug", "mergeDebugAssets", "app.config"),
];

const expectedUrl = process.env.EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL?.trim() || "";
const appConfigPath = candidates.find((path) => existsSync(path));

if (!appConfigPath) {
  console.error("Embedded app.config not found. Run a Gradle build first.");
  process.exit(1);
}

const config = JSON.parse(readFileSync(appConfigPath, "utf8"));
const proxyUrl = config?.extra?.logdriveAiProxyUrl?.trim() || "";
const hasProxyKey = Boolean(config?.extra?.logdriveProxyApiKey?.trim());

if (!proxyUrl) {
  console.error("Embedded logdriveAiProxyUrl is empty.");
  process.exit(1);
}

if (proxyUrl.includes("10.0.2.2") || proxyUrl.includes("localhost") || proxyUrl.includes("127.0.0.1")) {
  console.error(`Embedded proxy URL points to local dev host: ${proxyUrl}`);
  process.exit(1);
}

if (expectedUrl && proxyUrl !== expectedUrl) {
  console.error(`Embedded proxy URL mismatch.\n  expected: ${expectedUrl}\n  embedded: ${proxyUrl}`);
  process.exit(1);
}

if (!hasProxyKey) {
  console.error("Embedded logdriveProxyApiKey is missing.");
  process.exit(1);
}

console.log(`Embedded proxy config OK: ${proxyUrl}`);
