import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const envPath = join(root, ".env");
const productionEnvPath = join(root, "env", "production.env");
const PRODUCTION_PROXY_URL = "https://logdrive-proxy.onrender.com";

function parseEnv(content) {
  const values = new Map();

  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    values.set(trimmed.slice(0, separatorIndex).trim(), trimmed.slice(separatorIndex + 1).trim());
  }

  return values;
}

function serializeEnv(values, headerLines = []) {
  const lines = [...headerLines];

  for (const [key, value] of values.entries()) {
    lines.push(`${key}=${value}`);
  }

  return `${lines.join("\n")}\n`;
}

function loadOrCreateProxyKey(values) {
  const existing = values.get("LOGDRIVE_PROXY_API_KEY");
  if (existing && existing !== "change-me-in-production" && existing !== "your-secret") {
    return existing;
  }

  return randomBytes(24).toString("base64url");
}

function upsert(values, key, value) {
  values.set(key, value);
}

const existingContent = existsSync(envPath) ? readFileSync(envPath, "utf8") : "";
const values = parseEnv(existingContent);
const proxyKey = loadOrCreateProxyKey(values);

upsert(values, "LOGDRIVE_PROXY_API_KEY", proxyKey);
upsert(values, "EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY", proxyKey);

if (!values.get("GEMINI_MODEL")) {
  upsert(values, "GEMINI_MODEL", "gemini-flash-latest");
}
if (!values.get("LOGDRIVE_AI_PROXY_PORT")) {
  upsert(values, "LOGDRIVE_AI_PROXY_PORT", "8787");
}
if (!values.get("TAKPRODAM_SUBID")) {
  upsert(values, "TAKPRODAM_SUBID", "logdrive");
}
if (!values.get("YANDEX_MARKET_AFFILIATE_TAG")) {
  upsert(values, "YANDEX_MARKET_AFFILIATE_TAG", "logdrive");
}
if (!values.get("EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL")) {
  upsert(values, "EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL", "http://10.0.2.2:8787");
}

const localEnv = serializeEnv(values, [
  "# LogDrive local dev — server (npm run ai:proxy) + Expo app",
  "# Сгенерировано scripts/setup-proxy-env.mjs",
]);
writeFileSync(envPath, localEnv, "utf8");

const productionValues = new Map([
  ["EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL", PRODUCTION_PROXY_URL],
  ["EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY", proxyKey],
  ["LOGDRIVE_PROXY_API_KEY", proxyKey],
  ["LOGDRIVE_PROXY_ALLOWED_ORIGINS", PRODUCTION_PROXY_URL],
  ["GEMINI_MODEL", values.get("GEMINI_MODEL") || "gemini-flash-latest"],
  ["LOGDRIVE_AI_PROXY_PORT", "8787"],
  ["TAKPRODAM_SUBID", values.get("TAKPRODAM_SUBID") || "logdrive"],
  ["YANDEX_MARKET_AFFILIATE_TAG", values.get("YANDEX_MARKET_AFFILIATE_TAG") || "logdrive"],
]);

if (values.get("GEMINI_API_KEY")) {
  productionValues.set("GEMINI_API_KEY", values.get("GEMINI_API_KEY"));
}
if (values.get("TAKPRODAM_API_KEY")) {
  productionValues.set("TAKPRODAM_API_KEY", values.get("TAKPRODAM_API_KEY"));
}
if (values.get("TAKPRODAM_SOURCE_ID")) {
  productionValues.set("TAKPRODAM_SOURCE_ID", values.get("TAKPRODAM_SOURCE_ID"));
}

const productionEnv = serializeEnv(productionValues, [
  "# Production proxy (Render / VPS) + EAS build",
  "# Загрузить в EAS: npm run env:eas-push",
  `# URL прокси после деплоя: ${PRODUCTION_PROXY_URL}`,
]);
writeFileSync(productionEnvPath, productionEnv, "utf8");

const fingerprint = createHash("sha256").update(proxyKey).digest("hex").slice(0, 12);
console.log("Proxy env configured.");
console.log(`- ${envPath}`);
console.log(`- ${productionEnvPath}`);
console.log(`- proxy key fingerprint: ${fingerprint}`);
console.log(`- production URL placeholder: ${PRODUCTION_PROXY_URL}`);
