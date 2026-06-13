import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { buildMockDiagnosticReport } from "./diagnostics-mock.mjs";

function loadLocalEnv() {
  if (!existsSync(".env")) {
    return;
  }

  const lines = readFileSync(".env", "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed
      .slice(separatorIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");

    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadLocalEnv();

const PORT = Number(process.env.PORT || process.env.LOGDRIVE_AI_PROXY_PORT || 8787);
const API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";
const TAKPRODAM_API_KEY = process.env.TAKPRODAM_API_KEY;
const TAKPRODAM_SOURCE_ID = process.env.TAKPRODAM_SOURCE_ID;
const TAKPRODAM_SUBID = process.env.TAKPRODAM_SUBID || "logdrive";
const YANDEX_MARKET_AFFILIATE_TAG = process.env.YANDEX_MARKET_AFFILIATE_TAG || "logdrive";
const PROXY_API_KEY = process.env.LOGDRIVE_PROXY_API_KEY?.trim() || "";
const ALLOWED_ORIGINS = process.env.LOGDRIVE_PROXY_ALLOWED_ORIGINS
  ? process.env.LOGDRIVE_PROXY_ALLOWED_ORIGINS.split(",")
      .map((value) => value.trim())
      .filter(Boolean)
  : null;

const TAKPRODAM_API_BASE = "https://api.takprodam.ru/v2/publisher";
const TAKPRODAM_MARKETPLACES = ["ozon", "wildberries", "aliexpress", "avito"];
const ALL_SEARCH_PROVIDERS = ["ozon", "wildberries", "yandex", "aliexpress", "avito"];
const AUTO_PARTS_CATEGORY_ID = 39;
const MAX_AFFILIATE_OFFERS = 8;
const OFFERS_PER_PROVIDER = 3;
const LIVE_SEARCH_TIMEOUT_MS = 9000;
const MIN_TOKEN_MATCH_RATIO = 0.6;
const LIVE_SEARCH_HEADERS = {
  Accept: "application/json, text/html, */*",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
};
const STOP_WORDS = new Set([
  "для",
  "комплект",
  "аналог",
  "набор",
  "новый",
  "оригинал",
  "запчасть",
  "запчасти",
  "купить",
  "цена",
]);

let cachedTakProdamSourceId = TAKPRODAM_SOURCE_ID ? Number(TAKPRODAM_SOURCE_ID) || null : null;

const allowedSystems = new Set(["Двигатель", "Трансмиссия", "Электрика", "Ходовая", "Кузов"]);

function resolveCorsOrigin(request) {
  if (!ALLOWED_ORIGINS || ALLOWED_ORIGINS.length === 0) {
    return "*";
  }

  const origin = request.headers.origin;
  if (typeof origin === "string" && ALLOWED_ORIGINS.includes(origin)) {
    return origin;
  }

  return ALLOWED_ORIGINS[0];
}

function sendJson(response, statusCode, payload, request) {
  response.writeHead(statusCode, {
    "Access-Control-Allow-Origin": resolveCorsOrigin(request),
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-LogDrive-Proxy-Key",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin",
  });
  response.end(JSON.stringify(payload));
}

function isAuthorized(request) {
  if (!PROXY_API_KEY) {
    return true;
  }

  const headerKey = request.headers["x-logdrive-proxy-key"];
  if (typeof headerKey === "string" && headerKey === PROXY_API_KEY) {
    return true;
  }

  const authorization = request.headers.authorization;
  return authorization === `Bearer ${PROXY_API_KEY}`;
}

function rejectUnauthorized(response, request) {
  sendJson(response, 401, { error: "Unauthorized" }, request);
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let raw = "";

    request.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 128_000) {
        reject(new Error("Request body is too large"));
        request.destroy();
      }
    });

    request.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });

    request.on("error", reject);
  });
}

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function clampConfidence(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) {
    return 30;
  }

  return Math.max(5, Math.min(95, Math.round(number)));
}

function normalizeSystem(value) {
  return allowedSystems.has(value) ? value : "Двигатель";
}

function encodeQuery(value) {
  return encodeURIComponent(String(value || "").trim());
}

function extractJsonObject(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Model returned no JSON object");
  }

  return JSON.parse(text.slice(start, end + 1));
}

function sanitizeSummary(summary, payload) {
  const text = String(summary || "").trim();
  if (!/я могу помочь|уточните условия/i.test(text)) {
    return text;
  }

  const vehicle = payload.vehicle;
  const car = `${vehicle.make} ${vehicle.model} ${vehicle.year}`;
  const question = String(payload.symptoms || "").trim();
  const preview = question.length > 90 ? `${question.slice(0, 87)}...` : question;
  return `По вопросу про ${car}: «${preview}». Ниже — с чего начать проверку и на что обратить внимание.`;
}

function normalizeReport(rawReport, payload) {
  const vehicle = payload.vehicle;
  const likelyCauses = Array.isArray(rawReport.likely_causes) ? rawReport.likely_causes : [];
  const checks = Array.isArray(rawReport.checks) ? rawReport.checks : [];
  const partTags = Array.isArray(rawReport.part_tags) ? rawReport.part_tags : [];

  return {
    id: makeId("diag"),
    vehicle_id: vehicle.id,
    created_at: new Date().toISOString(),
    mileage: Number(payload.mileage) || vehicle.current_mileage || 0,
    symptoms: String(payload.symptoms || "").trim(),
    summary: sanitizeSummary(rawReport.summary, payload) ||
      "ИИ подготовил предварительный разбор симптома.",
    safety_note:
      typeof rawReport.safety_note === "string" && rawReport.safety_note.trim()
        ? rawReport.safety_note.trim()
        : "Это предварительная рекомендация, а не окончательный диагноз. Подтвердите неисправность у механика.",
    likely_causes: likelyCauses.slice(0, 4).map((cause) => ({
      id: makeId("cause"),
      title: String(cause.title || "Возможная причина").trim(),
      confidence: clampConfidence(cause.confidence),
      explanation: String(cause.explanation || "Требуется дополнительная проверка.").trim(),
    })),
    checks: checks.slice(0, 6).map((check) => String(check).trim()).filter(Boolean),
    part_tags: partTags.slice(0, 5).map((tag) => ({
      id: makeId("part"),
      label: String(tag.label || "Деталь для проверки").trim(),
      search_query:
        typeof tag.search_query === "string" && tag.search_query.trim()
          ? tag.search_query.trim()
          : `${tag.label || ""} ${vehicle.make} ${vehicle.model} ${vehicle.year}`.trim(),
      system: normalizeSystem(tag.system),
      confidence: clampConfidence(tag.confidence),
    })),
  };
}

function buildPrompt(payload) {
  const vehicle = payload.vehicle;
  const serviceRecords = Array.isArray(payload.serviceRecords) ? payload.serviceRecords : [];
  const fuelEntries = Array.isArray(payload.fuelEntries) ? payload.fuelEntries : [];
  const oilEntries = Array.isArray(payload.oilEntries) ? payload.oilEntries : [];
  const oilTopUpEntries = Array.isArray(payload.oilTopUpEntries) ? payload.oilTopUpEntries : [];
  const timingBeltEntries = Array.isArray(payload.timingBeltEntries)
    ? payload.timingBeltEntries
    : [];
  const maintenanceIntervals = Array.isArray(payload.maintenanceIntervals)
    ? payload.maintenanceIntervals
    : [];
  const allVehicleContexts = Array.isArray(payload.allVehicleContexts)
    ? payload.allVehicleContexts
    : [];
  const recentService = serviceRecords.slice(0, 5).map((record) => ({
    date: record.date,
    mileage: record.mileage,
    category: record.category,
    title: record.title,
    replaced_parts: record.replaced_parts,
  }));
  const allVehicleJournals = allVehicleContexts.map((context) => ({
    vehicle: {
      id: context.vehicle?.id,
      make: context.vehicle?.make,
      model: context.vehicle?.model,
      year: context.vehicle?.year,
      vin: context.vehicle?.vin || null,
      license_plate: context.vehicle?.license_plate || null,
      current_mileage: context.vehicle?.current_mileage,
      is_active: context.vehicle?.id === vehicle.id,
    },
    service_records: Array.isArray(context.serviceRecords) ? context.serviceRecords : [],
    maintenance_intervals: Array.isArray(context.maintenanceIntervals)
      ? context.maintenanceIntervals
      : [],
    fuel_entries: Array.isArray(context.fuelEntries) ? context.fuelEntries : [],
    oil_entries: Array.isArray(context.oilEntries) ? context.oilEntries : [],
    oil_top_up_entries: Array.isArray(context.oilTopUpEntries) ? context.oilTopUpEntries : [],
    timing_belt_entries: Array.isArray(context.timingBeltEntries)
      ? context.timingBeltEntries
      : [],
    diagnostic_reports: Array.isArray(context.diagnosticReports)
      ? context.diagnosticReports.map((report) => ({
          created_at: report.created_at,
          mileage: report.mileage,
          question: report.symptoms,
          summary: report.summary,
          part_tags: report.part_tags,
        }))
      : [],
  }));

  return JSON.stringify(
    {
      task:
        "Ответь как опытный автомеханик, который объясняет клиенту суть проблемы или вопроса. Структурируй ответ: summary — прямой ответ по user_question; likely_causes — вероятные причины или факторы с уверенностью; checks — что проверить своими силами или у механика; safety_note — когда ехать срочно. Верни только JSON без markdown.",
      output_schema: {
        summary: "string",
        safety_note: "string",
        likely_causes: [
          {
            title: "string",
            confidence: "number 5-95",
            explanation: "string",
          },
        ],
        checks: ["string"],
        part_tags: [
          {
            label: "string",
            search_query: "string with vehicle make model year",
            system: "Двигатель | Трансмиссия | Электрика | Ходовая | Кузов",
            confidence: "number 5-95",
          },
        ],
      },
      vehicle: {
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        vin: vehicle.vin || null,
        license_plate: vehicle.license_plate || null,
        current_mileage: vehicle.current_mileage,
      },
      mileage: payload.mileage,
      user_question: payload.symptoms,
      recent_service: recentService,
      maintenance_intervals: maintenanceIntervals,
      fuel_entries: fuelEntries.slice(0, 10),
      oil_entries: oilEntries.slice(0, 10),
      oil_top_up_entries: oilTopUpEntries.slice(0, 10),
      timing_belt_entries: timingBeltEntries.slice(0, 10),
      all_vehicle_journals: allVehicleJournals,
      rules: [
        "Пиши на русском языке живым профессиональным тоном — как механик в сервисе, без канцелярита.",
        "summary: сразу ответь на user_question; упомяни марку, модель, год и пробег; 2–4 предложения; без приветствий и без фраз «я могу помочь», «уточните условия» без конкретики.",
        "Если вопрос общий (масло, ТО, зима, выбор детали) — дай практичный совет для этой машины; журнал используй только когда он релевантен.",
        "Если вопрос про симптом — назови 2–4 правдоподобные причины; не пиши «требуется уточнение» как единственную причину.",
        "Используй записи из all_vehicle_journals: сервис, топливо, масло, доливки, ГРМ, прошлые AI-отчеты.",
        "Текущий активный автомобиль помечен is_active=true.",
        "Если данных мало — скажи чего не хватает одной фразой и всё равно дай лучший совет по имеющимся данным.",
        "likely_causes.explanation — коротко и по делу, как объясняешь клиенту.",
        "checks — конкретные шаги в порядке приоритета, не общие списки.",
        "safety_note — когда срочно к механику: перегрев, тормоза, рулевое, утечки, мигающий Check Engine.",
        "Не выдумывай точный артикул без VIN/каталога; допуски и диапазоны вязкости — можно.",
        "part_tags — категории для маркетплейса; если детали не нужны, верни пустой массив.",
      ],
    },
    null,
    2,
  );
}

async function askGemini(payload) {
  if (!API_KEY) {
    throw new Error("GEMINI_API_KEY is required");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-goog-api-key": API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: `Ты LogDrive AI — опытный автомеханик и автоконсультант.
Общайся по-человечески: сразу по сути, с отсылкой к машине клиента.
Запрещено: «я могу помочь», перечисление тем вместо ответа, пустые фразы «уточните условия» без конкретики.
Отвечай строго JSON по схеме пользователя.`,
          },
        ],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: buildPrompt(payload),
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 2400,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const answer = data?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text)
    .filter(Boolean)
    .join("\n");

  if (typeof answer !== "string" || !answer.trim()) {
    throw new Error("Gemini returned empty response");
  }

  return normalizeReport(extractJsonObject(answer), payload);
}

async function analyzeDiagnostics(payload) {
  if (!API_KEY) {
    return { report: buildMockDiagnosticReport(payload), ai_mode: "demo-fallback" };
  }

  try {
    return { report: await askGemini(payload), ai_mode: "live" };
  } catch (error) {
    console.warn("Gemini failed, using server demo fallback:", error);
    return { report: buildMockDiagnosticReport(payload), ai_mode: "demo-fallback" };
  }
}

const PROVIDER_LABELS = {
  ozon: "Ozon",
  yandex: "Яндекс Маркет",
  wildberries: "Wildberries",
  aliexpress: "AliExpress",
  avito: "Avito",
};

function getProviderLabel(provider) {
  return PROVIDER_LABELS[provider] || provider;
}

function getProviderSearchUrl(provider, query) {
  const encodedQuery = encodeQuery(query);

  switch (provider) {
    case "ozon":
      return `https://www.ozon.ru/search/?text=${encodedQuery}&from_global=true`;
    case "wildberries":
      return `https://www.wildberries.ru/catalog/0/search.aspx?search=${encodedQuery}`;
    case "aliexpress":
      return `https://aliexpress.ru/wholesale?SearchText=${encodedQuery}`;
    case "avito":
      return `https://www.avito.ru/all?q=${encodedQuery}`;
    default:
      return `https://market.yandex.ru/search?text=${encodedQuery}&clid=${encodeQuery(
        YANDEX_MARKET_AFFILIATE_TAG,
      )}`;
  }
}

function mapTakProdamMarketplace(value) {
  const normalized = String(value || "").trim().toLowerCase();

  if (normalized.includes("ozon")) {
    return "ozon";
  }
  if (normalized.includes("wildberries") || normalized === "wb") {
    return "wildberries";
  }
  if (normalized.includes("aliexpress") || normalized.includes("ali")) {
    return "aliexpress";
  }
  if (normalized.includes("avito")) {
    return "avito";
  }

  return null;
}

async function takProdamRequest(path, params = {}) {
  if (!TAKPRODAM_API_KEY) {
    throw new Error("TAKPRODAM_API_KEY is required");
  }

  const url = new URL(`${TAKPRODAM_API_BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${TAKPRODAM_API_KEY}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`TakProdam request failed: ${response.status} ${errorText}`);
  }

  return response.json();
}

async function resolveTakProdamSourceId() {
  if (cachedTakProdamSourceId) {
    return cachedTakProdamSourceId;
  }

  const data = await takProdamRequest("/source/");
  const items = Array.isArray(data?.items) ? data.items : [];
  const approved = items.find((item) => item.status === "approved");
  const fallback = items[0];

  if (approved?.id) {
    cachedTakProdamSourceId = Number(approved.id);
    return cachedTakProdamSourceId;
  }

  if (fallback?.id) {
    cachedTakProdamSourceId = Number(fallback.id);
    return cachedTakProdamSourceId;
  }

  return null;
}

const TOKEN_VARIANTS = {
  opel: ["opel", "опель"],
  astra: ["astra", "астра"],
  chevrolet: ["chevrolet", "шевроле"],
  ford: ["ford", "форд"],
  toyota: ["toyota", "тойота"],
  nissan: ["nissan", "ниссан"],
  hyundai: ["hyundai", "хендай", "хёндай"],
  kia: ["kia", "киа"],
  bmw: ["bmw", "бмв"],
  mercedes: ["mercedes", "мерседес"],
  volkswagen: ["volkswagen", "vw", "фольксваген"],
  renault: ["renault", "рено"],
  peugeot: ["peugeot", "пежо"],
  citroen: ["citroen", "ситроен"],
  skoda: ["skoda", "шкода"],
  lada: ["lada", "ваз", "лада"],
};

function tokenizeSearchQuery(query) {
  return String(query || "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .map((token) => token.trim())
    .filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function getTokenVariants(token) {
  const normalized = String(token || "").toLowerCase();
  return TOKEN_VARIANTS[normalized] || [normalized];
}

function tokenMatchesHaystack(haystack, token) {
  return getTokenVariants(token).some((variant) => haystack.includes(variant));
}

function buildEnrichedQuery(query, vehicle, options = {}) {
  const includeYear = options.includeYear !== false;
  const base = String(query || "").trim();
  if (!base || !vehicle) {
    return base;
  }

  const make = String(vehicle.make || "").trim();
  const model = String(vehicle.model || "").trim();
  const year = vehicle.year ? String(vehicle.year) : "";
  const lower = base.toLowerCase();
  const hasMake = make && lower.includes(make.toLowerCase());
  const hasModel = model && lower.includes(model.toLowerCase());

  if (hasMake && hasModel) {
    return base;
  }

  if (hasModel) {
    return `${base} ${make}`.trim();
  }

  return `${base} ${make} ${model}${includeYear && year ? ` ${year}` : ""}`.trim();
}

function buildLiveSearchQuery(query, vehicle) {
  return buildEnrichedQuery(query, vehicle, { includeYear: false });
}

function scoreProductTitle(title, query, vehicle) {
  const haystack = String(title || "").toLowerCase();
  const tokens = tokenizeSearchQuery(query);

  if (tokens.length === 0) {
    return 0;
  }

  let matched = 0;
  for (const token of tokens) {
    if (tokenMatchesHaystack(haystack, token)) {
      matched += 1;
    }
  }

  if (matched / tokens.length < MIN_TOKEN_MATCH_RATIO) {
    return 0;
  }

  let score = matched * 12;

  if (vehicle?.make && tokenMatchesHaystack(haystack, vehicle.make)) {
    score += 6;
  }
  if (vehicle?.model) {
    for (const part of String(vehicle.model).toLowerCase().split(/\s+/)) {
      if (part.length > 1 && tokenMatchesHaystack(haystack, part)) {
        score += 6;
        break;
      }
    }
  }

  return score;
}

function normalizeTakProdamProduct(item, vehicle) {
  const provider = mapTakProdamMarketplace(item.marketplace_title);
  if (!provider) {
    return null;
  }

  const price = Number(item.price);
  const affiliateUrl =
    typeof item.tracking_link === "string" && item.tracking_link.trim()
      ? item.tracking_link.trim()
      : typeof item.external_link === "string" && item.external_link.trim()
        ? item.external_link.trim()
        : "";

  if (!affiliateUrl) {
    return null;
  }

  const commission = Number(item.commission);
  const rating = Number.isFinite(commission) && commission > 0 ? Math.min(4.9, 4.2 + commission / 50) : 4.5;

  return {
    id: String(item.id || `${provider}-${item.product_id || makeId("tp")}`),
    provider,
    title: String(item.title || "Товар").trim(),
    price: Number.isFinite(price) && price > 0 ? Math.round(price) : 0,
    rating,
    image_url:
      typeof item.image_url === "string" && item.image_url.trim()
        ? item.image_url.trim()
        : `https://placehold.co/600x400/18181b/f97316.png?text=${encodeQuery(getProviderLabel(provider))}`,
    delivery_label: `${getProviderLabel(provider)} · партнерская ссылка`,
    affiliate_url: affiliateUrl,
    is_demo: false,
    compatibility_note: vehicle
      ? `Проверьте совместимость с ${vehicle.make} ${vehicle.model} ${vehicle.year} перед покупкой.${
          item.legal_text ? ` ${item.legal_text}` : ""
        }`
      : item.legal_text || "Проверьте совместимость по VIN или параметрам автомобиля перед покупкой.",
    _relevance: 0,
  };
}

async function fetchTakProdamProducts(sourceId, marketplace, options = {}) {
  const data = await takProdamRequest("/product/", {
    source_id: sourceId,
    subid: TAKPRODAM_SUBID,
    marketplace,
    category_id: options.categoryId,
    page: options.page || 1,
    limit: options.limit || 100,
  });

  return Array.isArray(data?.items) ? data.items : [];
}

async function searchTakProdamOffers(query, vehicle) {
  const sourceId = await resolveTakProdamSourceId();
  if (!sourceId) {
    return [];
  }

  const collected = [];
  const seen = new Set();

  for (const marketplace of TAKPRODAM_MARKETPLACES) {
    try {
      const items = await fetchTakProdamProducts(sourceId, marketplace, {
        categoryId: AUTO_PARTS_CATEGORY_ID,
        limit: 200,
        page: 1,
      });

      for (const item of items) {
        const normalized = normalizeTakProdamProduct(item, vehicle);
        if (!normalized || seen.has(normalized.id)) {
          continue;
        }

        normalized._relevance = scoreProductTitle(normalized.title, query, vehicle);
        seen.add(normalized.id);
        collected.push(normalized);
      }
    } catch (error) {
      console.warn(`TakProdam ${marketplace} fetch failed:`, error);
    }
  }

  return rankRelevantOffers(collected, query, vehicle, MAX_AFFILIATE_OFFERS);
}

async function fetchLiveSearch(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), LIVE_SEARCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        ...LIVE_SEARCH_HEADERS,
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Live search failed: ${response.status}`);
    }

    return response;
  } finally {
    clearTimeout(timeout);
  }
}

function parseMoneyString(value) {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }

  if (typeof value !== "string") {
    return 0;
  }

  const digits = value.replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function getWildberriesImageUrl(productId) {
  const vol = Math.floor(productId / 100000);
  const part = Math.floor(productId / 1000);
  return `https://basket-01.wbbasket.ru/vol${vol}/part${part}/${productId}/images/square/1.webp`;
}

function buildCompatibilityNote(vehicle, suffix = "") {
  const base = vehicle
    ? `Проверьте совместимость с ${vehicle.make} ${vehicle.model} ${vehicle.year} перед покупкой.`
    : "Проверьте совместимость по VIN или параметрам автомобиля перед покупкой.";

  return suffix ? `${base} ${suffix}` : base;
}

function makeLiveOffer({
  provider,
  id,
  title,
  price,
  rating,
  image_url,
  affiliate_url,
  vehicle,
  delivery_label,
  compatibility_suffix = "",
}) {
  return {
    id,
    provider,
    title: String(title || "").trim(),
    price: Number.isFinite(price) && price > 0 ? Math.round(price) : 0,
    rating: Number.isFinite(rating) && rating > 0 ? Math.min(5, rating) : 4.5,
    image_url:
      image_url ||
      `https://placehold.co/600x400/18181b/f97316.png?text=${encodeQuery(getProviderLabel(provider))}`,
    delivery_label: delivery_label || getProviderLabel(provider),
    affiliate_url,
    compatibility_note: buildCompatibilityNote(vehicle, compatibility_suffix),
    _relevance: 0,
  };
}

function rankRelevantOffers(offers, query, vehicle, limit = OFFERS_PER_PROVIDER, trustSearchResults = false) {
  const ranked = offers
    .map((offer) => ({
      ...offer,
      _relevance: trustSearchResults ? 100 : scoreProductTitle(offer.title, query, vehicle),
    }))
    .filter((offer) => (trustSearchResults || offer._relevance > 0) && offer.price > 0)
    .sort((a, b) => b._relevance - a._relevance || b.rating - a.rating || a.price - b.price)
    .slice(0, limit)
    .map(({ _relevance, ...offer }) => offer);

  return ranked;
}

async function searchWildberriesLive(query, vehicle, relevanceQuery = query) {
  const searchUrl = new URL("https://search.wb.ru/exactmatch/ru/common/v4/search");
  searchUrl.searchParams.set("appType", "1");
  searchUrl.searchParams.set("curr", "rub");
  searchUrl.searchParams.set("dest", "-1257786");
  searchUrl.searchParams.set("query", query);
  searchUrl.searchParams.set("resultset", "catalog");
  searchUrl.searchParams.set("sort", "popular");
  searchUrl.searchParams.set("spp", "30");
  searchUrl.searchParams.set("page", "1");

  const response = await fetchLiveSearch(searchUrl);
  const data = await response.json();
  const products = Array.isArray(data?.data?.products) ? data.data.products : [];

  const offers = products.map((product) => {
    const size = product.sizes?.[0];
    const priceRaw = size?.price?.product ?? size?.price?.basic ?? 0;

    return makeLiveOffer({
      provider: "wildberries",
      id: `wb-${product.id}`,
      title: product.name,
      price: priceRaw ? Math.round(priceRaw / 100) : 0,
      rating: product.reviewRating || product.rating || 4.5,
      image_url: getWildberriesImageUrl(product.id),
      affiliate_url: `https://www.wildberries.ru/catalog/${product.id}/detail.aspx`,
      vehicle,
      delivery_label: "Wildberries",
    });
  });

  return rankRelevantOffers(offers, relevanceQuery, vehicle, OFFERS_PER_PROVIDER, true);
}

async function searchYandexLive(query, vehicle, relevanceQuery = query) {
  const searchPageUrl = `https://market.yandex.ru/search?text=${encodeQuery(query)}&clid=${encodeQuery(
    YANDEX_MARKET_AFFILIATE_TAG,
  )}&cvredirect=1`;

  const offersFromHtml = async () => {
    const response = await fetchLiveSearch(searchPageUrl, { headers: { Accept: "text/html" } });
    const html = await response.text();
    const offers = [];
    const seen = new Set();

    const patterns = [
      /"title":"((?:\\.|[^"\\]){5,220})".{0,1200}?"price":\{"value":(\d+)/g,
      /"raw":"((?:\\.|[^"\\]){5,220})"[\s\S]{0,1200}?"value":(\d{2,7})/g,
    ];

    for (const pattern of patterns) {
      for (const match of html.matchAll(pattern)) {
        const title = JSON.parse(`"${match[1]}"`);
        const price = Number(match[2]);
        const id = `yandex-${encodeQuery(title)}-${price}`;

        if (seen.has(id) || !title || !price) {
          continue;
        }

        seen.add(id);
        offers.push(
          makeLiveOffer({
            provider: "yandex",
            id,
            title,
            price,
            rating: 4.7,
            affiliate_url: searchPageUrl,
            vehicle,
            delivery_label: "Яндекс Маркет",
          }),
        );
      }
    }

    return offers;
  };

  try {
    const offers = await offersFromHtml();
    const ranked = rankRelevantOffers(offers, relevanceQuery, vehicle);
    if (ranked.length > 0) {
      return ranked;
    }
  } catch (error) {
    console.warn("Yandex HTML search failed:", error);
  }

  return [];
}

async function searchOzonLive(query, vehicle, relevanceQuery = query) {
  const searchPath = `/search/?text=${encodeQuery(query)}&from_global=true`;
  const endpoints = [
    `https://www.ozon.ru/api/composer-api.bx/page/json/v2?url=${encodeURIComponent(searchPath)}`,
    `https://api.ozon.ru/composer-api.bx/page/json/v2?url=${encodeURIComponent(searchPath)}`,
  ];

  for (const endpoint of endpoints) {
    try {
      const response = await fetchLiveSearch(endpoint);
      const data = await response.json();
      const blob = JSON.stringify(data);
      const titles = [...blob.matchAll(/"title":"((?:\\.|[^"\\]){5,160})"/g)]
        .slice(0, 30)
        .map((match) => JSON.parse(`"${match[1]}"`));
      const prices = [...blob.matchAll(/"price":(\d+)/g)].slice(0, 30).map((match) => Number(match[1]));

      const offers = [];
      const limit = Math.min(titles.length, prices.length, 30);

      for (let index = 0; index < limit; index += 1) {
        const title = titles[index];
        const price = prices[index];
        if (!title || !price) {
          continue;
        }

        offers.push(
          makeLiveOffer({
            provider: "ozon",
            id: `ozon-${encodeQuery(title)}-${price}-${index}`,
            title,
            price: Math.round(price / 100) || price,
            rating: 4.6,
            affiliate_url: getProviderSearchUrl("ozon", query),
            vehicle,
            delivery_label: "Ozon",
          }),
        );
      }

      const ranked = rankRelevantOffers(offers, relevanceQuery, vehicle, OFFERS_PER_PROVIDER, true);
      if (ranked.length > 0) {
        return ranked;
      }
    } catch (error) {
      console.warn(`Ozon search failed (${endpoint}):`, error);
    }
  }

  return [];
}

async function searchAliExpressLive(query, vehicle, relevanceQuery = query) {
  const searchUrl = `https://aliexpress.ru/aer-jsonapi/v1/search?query=${encodeQuery(query)}&page=1&pageSize=30`;

  try {
    const response = await fetchLiveSearch(searchUrl, { headers: { Accept: "application/json" } });
    const data = await response.json();
    const items = Array.isArray(data?.data?.products)
      ? data.data.products
      : Array.isArray(data?.mods?.listItems)
        ? data.mods.listItems
        : [];

    const offers = items.map((item, index) => {
      const product = item.product || item;
      const title = product.title?.displayTitle || product.title || product.name || "";
      const priceRaw =
        product.prices?.salePrice?.minPrice ||
        product.prices?.originalPrice?.minPrice ||
        product.price ||
        0;

      return makeLiveOffer({
        provider: "aliexpress",
        id: `ali-${product.productId || product.id || index}`,
        title,
        price: parseMoneyString(priceRaw),
        rating: 4.5,
        image_url: product.image?.imgUrl || product.imageUrl || "",
        affiliate_url: product.productDetailUrl
          ? `https://aliexpress.ru${product.productDetailUrl}`
          : getProviderSearchUrl("aliexpress", query),
        vehicle,
        delivery_label: "AliExpress",
      });
    });

    return rankRelevantOffers(offers, relevanceQuery, vehicle, OFFERS_PER_PROVIDER, true);
  } catch (error) {
    console.warn("AliExpress search failed:", error);
    return [];
  }
}

async function searchAvitoLive(query, vehicle, relevanceQuery = query) {
  const searchUrl = new URL("https://www.avito.ru/web/1/main/items");
  searchUrl.searchParams.set("query", query);
  searchUrl.searchParams.set("locationId", "621540");
  searchUrl.searchParams.set("categoryId", "10");
  searchUrl.searchParams.set("limit", "30");

  const response = await fetchLiveSearch(searchUrl);
  const data = await response.json();
  const items = Array.isArray(data?.items) ? data.items : [];

  const offers = items.map((item) =>
    makeLiveOffer({
      provider: "avito",
      id: `avito-${item.id}`,
      title: item.title,
      price: parseMoneyString(item.priceDetailed?.string || item.priceDetailed?.value || item.price),
      rating: 4.5,
      image_url: item.images?.[0]?.["339x339"] || item.images?.[0]?.["278x278"] || "",
      affiliate_url: item.urlPath ? `https://www.avito.ru${item.urlPath}` : getProviderSearchUrl("avito", query),
      vehicle,
      delivery_label: "Avito",
    }),
  );

  return rankRelevantOffers(offers, relevanceQuery, vehicle, OFFERS_PER_PROVIDER, true);
}

function groupOffersByProvider(offers) {
  const grouped = new Map();

  for (const offer of offers) {
    if (!grouped.has(offer.provider)) {
      grouped.set(offer.provider, []);
    }

    const bucket = grouped.get(offer.provider);
    if (!bucket.some((item) => item.id === offer.id)) {
      bucket.push(offer);
    }
  }

  return grouped;
}

function buildSearchTitle(query, vehicle) {
  const vehiclePrefix = vehicle
    ? `${vehicle.make} ${vehicle.model}${vehicle.year ? ` ${vehicle.year}` : ""}: `
    : "";

  return `${vehiclePrefix}${query}`;
}

function makeSearchOffer(provider, searchQuery, vehicle, index = 0, displayQuery = searchQuery) {
  const providerLabel = getProviderLabel(provider);

  return {
    id: `${provider}-search-${encodeQuery(searchQuery)}-${index}`,
    provider,
    title: buildSearchTitle(displayQuery, vehicle),
    price: 0,
    rating: Math.max(4.5, 4.9 - index * 0.05),
    image_url: `https://placehold.co/600x400/18181b/f97316.png?text=${encodeQuery(providerLabel)}`,
    delivery_label: `Поиск на ${providerLabel}`,
    affiliate_url: getProviderSearchUrl(provider, searchQuery),
    compatibility_note: vehicle
      ? `Проверьте совместимость с ${vehicle.make} ${vehicle.model} ${vehicle.year} перед покупкой.`
      : "Проверьте совместимость по VIN или параметрам автомобиля перед покупкой.",
  };
}

function makeSearchOffers(searchQuery, vehicle, displayQuery = searchQuery) {
  return ALL_SEARCH_PROVIDERS.map((provider, index) =>
    makeSearchOffer(provider, searchQuery, vehicle, index, displayQuery),
  );
}

async function searchMarketplace(payload) {
  const query = String(payload.query || "").trim();
  if (!query) {
    return [];
  }

  const vehicle = payload.vehicle && typeof payload.vehicle === "object" ? payload.vehicle : null;
  const enrichedQuery = buildEnrichedQuery(query, vehicle);
  const liveSearchQuery = buildLiveSearchQuery(query, vehicle);
  const relevanceQuery = vehicle ? `${query} ${vehicle.make} ${vehicle.model}` : query;

  const [wildberriesLive, yandexLive, avitoLive, ozonLive, aliexpressLive] = await Promise.all([
    searchWildberriesLive(liveSearchQuery, vehicle, relevanceQuery).catch((error) => {
      console.warn("Wildberries live search failed:", error);
      return [];
    }),
    searchYandexLive(liveSearchQuery, vehicle, relevanceQuery).catch((error) => {
      console.warn("Yandex live search failed:", error);
      return [];
    }),
    searchAvitoLive(liveSearchQuery, vehicle, relevanceQuery).catch((error) => {
      console.warn("Avito live search failed:", error);
      return [];
    }),
    searchOzonLive(liveSearchQuery, vehicle, relevanceQuery).catch((error) => {
      console.warn("Ozon live search failed:", error);
      return [];
    }),
    searchAliExpressLive(liveSearchQuery, vehicle, relevanceQuery).catch((error) => {
      console.warn("AliExpress live search failed:", error);
      return [];
    }),
  ]);

  let affiliateOffers = [];
  if (TAKPRODAM_API_KEY) {
    try {
      affiliateOffers = await searchTakProdamOffers(relevanceQuery, vehicle);
    } catch (error) {
      console.warn("TakProdam affiliate lookup failed:", error);
    }
  }

  const grouped = groupOffersByProvider([
    ...wildberriesLive,
    ...yandexLive,
    ...avitoLive,
    ...ozonLive,
    ...aliexpressLive,
    ...affiliateOffers,
  ]);

  const result = [];

  for (const provider of ALL_SEARCH_PROVIDERS) {
    const providerOffers = (grouped.get(provider) || []).slice(0, OFFERS_PER_PROVIDER);

    if (providerOffers.length > 0) {
      result.push(...providerOffers);
      continue;
    }

    result.push(makeSearchOffer(provider, enrichedQuery, vehicle, 0, query));
  }

  return result;
}

const server = createServer(async (request, response) => {
  if (request.method === "OPTIONS") {
    sendJson(response, 204, {}, request);
    return;
  }

  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);

  if (request.method === "GET" && url.pathname === "/health") {
    let marketSourceId = cachedTakProdamSourceId || (TAKPRODAM_SOURCE_ID ? Number(TAKPRODAM_SOURCE_ID) : null);
    if (TAKPRODAM_API_KEY && !marketSourceId) {
      try {
        marketSourceId = await resolveTakProdamSourceId();
      } catch {
        marketSourceId = null;
      }
    }

    sendJson(
      response,
      200,
      {
        ok: true,
        integrations: {
          ai: {
            provider: "gemini",
            model: GEMINI_MODEL,
            mode: API_KEY ? "live" : "demo-fallback",
          },
          market: {
            provider: "takprodam",
            mode: TAKPRODAM_API_KEY ? (marketSourceId ? "live" : "needs-source") : "search-fallback",
            hasApiKey: Boolean(TAKPRODAM_API_KEY),
            hasSourceId: Boolean(marketSourceId),
            sourceId: marketSourceId,
            liveSearch: ["wildberries", "yandex", "avito", "ozon", "aliexpress"],
            affiliateMarketplaces: TAKPRODAM_MARKETPLACES,
          },
          security: {
            authRequired: Boolean(PROXY_API_KEY),
            corsRestricted: Boolean(ALLOWED_ORIGINS?.length),
          },
        },
      },
      request,
    );
    return;
  }

  if (!isAuthorized(request)) {
    rejectUnauthorized(response, request);
    return;
  }

  if (request.method === "POST" && url.pathname === "/market/search") {
    try {
      const payload = await readJsonBody(request);
      const offers = await searchMarketplace(payload);
      sendJson(response, 200, { offers }, request);
    } catch (error) {
      console.error(error);
      sendJson(
        response,
        500,
        {
          error: error instanceof Error ? error.message : "Market proxy error",
        },
        request,
      );
    }
    return;
  }

  if (request.method !== "POST" || url.pathname !== "/diagnostics/analyze") {
    sendJson(response, 404, { error: "Not found" }, request);
    return;
  }

  try {
    const payload = await readJsonBody(request);
    if (!payload?.vehicle || typeof payload.symptoms !== "string") {
      sendJson(response, 400, { error: "vehicle and symptoms are required" }, request);
      return;
    }

    const { report, ai_mode: aiMode } = await analyzeDiagnostics(payload);
    sendJson(response, 200, { ...report, ai_mode: aiMode }, request);
  } catch (error) {
    console.error(error);
    sendJson(
      response,
      500,
      {
        error: error instanceof Error ? error.message : "AI proxy error",
      },
      request,
    );
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`LogDrive AI proxy is running on http://0.0.0.0:${PORT}`);
  if (PROXY_API_KEY) {
    console.log("Proxy API key auth: enabled");
  }
  if (ALLOWED_ORIGINS?.length) {
    console.log(`CORS restricted to: ${ALLOWED_ORIGINS.join(", ")}`);
  }
});
