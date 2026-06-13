#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

function loadEnvFile(relativePath) {
  const filePath = join(import.meta.dirname, "..", relativePath);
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

loadEnvFile("env/production.env");
loadEnvFile(".env");

const baseUrl = (process.env.EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL || "http://127.0.0.1:8787")
  .replace(/\/$/, "");
const apiKey = process.env.EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY?.trim() || "";

function buildHeaders() {
  const headers = {
    "Content-Type": "application/json",
  };

  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  return headers;
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const text = await response.text();
  let body = text;

  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }

  return { response, body };
}

function assertOk(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function smokeHealth() {
  const { response, body } = await request("/health");
  assertOk(response.ok, `GET /health failed with ${response.status}`);
  assertOk(body?.ok === true, "GET /health returned unexpected payload");
  assertOk(
    body?.integrations?.ai?.mode === "live",
    `Gemini is not live (mode=${body?.integrations?.ai?.mode ?? "unknown"})`,
  );
  console.log(`✓ GET /health (gemini ${body.integrations.ai.model})`);
}

async function smokeDiagnostics() {
  const payload = {
    vehicle: {
      id: "vh-smoke",
      make: "Opel",
      model: "Astra",
      year: 2010,
      license_plate: "A123BC",
      current_mileage: 185000,
    },
    symptoms: "Стук в передней подвеске на кочках",
  };

  const { response, body } = await request("/diagnostics/analyze", {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });

  assertOk(response.ok, `POST /diagnostics/analyze failed with ${response.status}`);
  assertOk(typeof body?.summary === "string", "Diagnostics response missing summary");
  if (body?.ai_mode) {
    assertOk(body.ai_mode === "live", `Diagnostics used fallback mode=${body.ai_mode}`);
  }
  console.log("✓ POST /diagnostics/analyze");
}

async function smokeMarket() {
  const payload = {
    query: "стойка стабилизатора Opel Astra H",
    vehicle: {
      id: "vh-smoke",
      make: "Opel",
      model: "Astra",
      year: 2010,
      license_plate: "A123BC",
      current_mileage: 185000,
    },
  };

  const { response, body } = await request("/market/search", {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });

  assertOk(response.ok, `POST /market/search failed with ${response.status}`);
  assertOk(Array.isArray(body?.offers), "Market response missing offers array");
  console.log(`✓ POST /market/search (${body.offers.length} offers)`);
}

async function main() {
  console.log(`Proxy smoke: ${baseUrl}`);

  try {
    await smokeHealth();
    await smokeDiagnostics();
    await smokeMarket();
    console.log("Proxy smoke passed.");
  } catch (error) {
    console.error("Proxy smoke failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}

await main();
