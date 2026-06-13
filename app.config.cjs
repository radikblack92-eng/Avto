const { readFileSync, existsSync } = require("node:fs");
const { join } = require("node:path");

function loadEnvFile(relativePath) {
  const filePath = join(__dirname, relativePath);
  if (!existsSync(filePath)) {
    return;
  }

  for (const line of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile(".env");
loadEnvFile("env/production.env");

const appJson = require("./app.json");

module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      logdriveAiProxyUrl: process.env.EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL || "",
      logdriveProxyApiKey: process.env.EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY || "",
      logdriveSentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN || "",
    },
  },
};
