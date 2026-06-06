import type {
  DiagnosticCause,
  DiagnosticPartTag,
  DiagnosticReport,
  FuelEntry,
  MarketplaceOffer,
  MarketplaceProvider,
  MaintenanceInterval,
  OilEntry,
  OilTopUpEntry,
  ServiceCategory,
  ServiceRecord,
  TimingBeltEntry,
  VehicleState,
} from "../types";
import { LOGDRIVE_AI_PROXY_URL, LOGDRIVE_PROXY_API_KEY } from "../config/env";

interface DiagnoseVehiclePayload {
  vehicle: VehicleState;
  symptoms: string;
  mileage: number;
  serviceRecords?: ServiceRecord[];
  fuelEntries?: FuelEntry[];
  oilEntries?: OilEntry[];
  oilTopUpEntries?: OilTopUpEntry[];
  timingBeltEntries?: TimingBeltEntry[];
  maintenanceIntervals?: MaintenanceInterval[];
  allVehicleContexts?: VehicleJournalContext[];
}

export interface VehicleJournalContext {
  vehicle: VehicleState;
  serviceRecords: ServiceRecord[];
  fuelEntries: FuelEntry[];
  oilEntries: OilEntry[];
  oilTopUpEntries: OilTopUpEntry[];
  timingBeltEntries: TimingBeltEntry[];
  maintenanceIntervals: MaintenanceInterval[];
  diagnosticReports: DiagnosticReport[];
}

interface MarketplaceSearchPayload {
  query: string;
  vehicle?: VehicleState | null;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

function clampConfidence(value: number) {
  return Math.max(5, Math.min(95, Math.round(value)));
}

function makePartTag(
  label: string,
  searchQuery: string,
  system: ServiceCategory,
  confidence: number,
): DiagnosticPartTag {
  return {
    id: makeId("part"),
    label,
    search_query: searchQuery,
    system,
    confidence: clampConfidence(confidence),
  };
}

function buildVehicleQuery(vehicle: VehicleState, partName: string) {
  return `${partName} ${vehicle.make} ${vehicle.model} ${vehicle.year}`;
}

function getSuspensionScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Похоже на люфт или износ элементов передней подвески. Начните с простой проверки стабилизатора и шаровой, до покупки деталей лучше подтвердить источник стука на подъемнике.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Стойка стабилизатора",
        confidence: 68,
        explanation:
          "Глухой стук на кочках часто появляется из-за люфта в шарнирах стойки стабилизатора.",
      },
      {
        id: makeId("cause"),
        title: "Втулка стабилизатора",
        confidence: 42,
        explanation:
          "Резиновая втулка может давать стук и скрип на мелких неровностях, особенно в холодную погоду.",
      },
      {
        id: makeId("cause"),
        title: "Шаровая опора или рулевой наконечник",
        confidence: 27,
        explanation:
          "Если есть люфт колеса или стук при повороте руля, нужно проверить элементы рулевого управления.",
      },
    ],
    checks: [
      "Проверить люфт переднего правого колеса на вывешенном авто.",
      "Осмотреть пыльники шаровой и рулевого наконечника.",
      "Покачать стабилизатор и стойку стабилизатора монтировкой.",
      "Не покупать деталь вслепую, если стук проявляется при торможении или повороте.",
    ],
    part_tags: [
      makePartTag(
        "Стойка стабилизатора передняя",
        buildVehicleQuery(vehicle, "стойка стабилизатора передняя"),
        "Ходовая",
        68,
      ),
      makePartTag(
        "Втулка стабилизатора",
        buildVehicleQuery(vehicle, "втулка стабилизатора передняя"),
        "Ходовая",
        42,
      ),
      makePartTag(
        "Шаровая опора",
        buildVehicleQuery(vehicle, "шаровая опора передняя"),
        "Ходовая",
        27,
      ),
    ],
  };
}

function getEngineScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Симптомы похожи на проблему зажигания или топливной смеси. Если есть пропуски зажигания, сначала проверьте свечи, катушки и OBD2-коды по цилиндрам.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Свечи зажигания",
        confidence: 62,
        explanation:
          "Изношенные свечи часто дают троение, рывки и нестабильный холостой ход.",
      },
      {
        id: makeId("cause"),
        title: "Катушка зажигания",
        confidence: 54,
        explanation:
          "При ошибках P0300-P0304 катушка или проводка цилиндра становятся одним из первых кандидатов.",
      },
      {
        id: makeId("cause"),
        title: "Датчик кислорода или подсос воздуха",
        confidence: 24,
        explanation:
          "Если есть ошибки смеси, нужно смотреть датчики и герметичность впуска.",
      },
    ],
    checks: [
      "Считать OBD2-коды и freeze frame перед сбросом ошибок.",
      "Поменять катушку местами между цилиндрами и проверить, уйдет ли ошибка за катушкой.",
      "Осмотреть свечи: нагар, зазор, следы масла или топлива.",
      "Не продолжать езду при мигающем Check Engine: можно повредить катализатор.",
    ],
    part_tags: [
      makePartTag("Свечи зажигания", buildVehicleQuery(vehicle, "свечи зажигания"), "Двигатель", 62),
      makePartTag(
        "Катушка зажигания",
        buildVehicleQuery(vehicle, "катушка зажигания"),
        "Электрика",
        54,
      ),
      makePartTag(
        "Датчик кислорода",
        buildVehicleQuery(vehicle, "лямбда зонд датчик кислорода"),
        "Двигатель",
        24,
      ),
    ],
  };
}

function getBrakeScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Похоже на износ или перегрев тормозных компонентов. Тормоза лучше проверять сразу: это узел безопасности.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Тормозные колодки",
        confidence: 66,
        explanation: "Скрип, писк и увеличение тормозного пути часто связаны с износом колодок.",
      },
      {
        id: makeId("cause"),
        title: "Тормозной диск",
        confidence: 41,
        explanation: "Биение при торможении может указывать на перегрев или неровность диска.",
      },
    ],
    checks: [
      "Проверить остаток фрикционного слоя колодок.",
      "Осмотреть диски на борозды, перегрев и сильную выработку.",
      "Проверить свободный ход суппорта и направляющие.",
    ],
    part_tags: [
      makePartTag(
        "Передние тормозные колодки",
        buildVehicleQuery(vehicle, "колодки тормозные передние"),
        "Ходовая",
        66,
      ),
      makePartTag(
        "Передний тормозной диск",
        buildVehicleQuery(vehicle, "диск тормозной передний"),
        "Ходовая",
        41,
      ),
    ],
  };
}

function getFuelConsumptionScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Повышенный расход топлива чаще связан с режимом езды, давлением в шинах, свечами, фильтрами, датчиками смеси или подклиниванием тормозов. Сравните последние заправки и обслуживание, затем проверьте базовые узлы.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Свечи, воздушный фильтр или датчики смеси",
        confidence: 58,
        explanation:
          "Изношенные свечи, грязный фильтр или неверные показания датчиков ухудшают смесь и повышают расход.",
      },
      {
        id: makeId("cause"),
        title: "Давление шин и тормоза",
        confidence: 44,
        explanation:
          "Низкое давление или подклинивающий суппорт увеличивают сопротивление качению.",
      },
    ],
    checks: [
      "Сравнить расход по последним заправкам, а не по одному баку.",
      "Проверить давление шин на холодную.",
      "Посмотреть дату замены свечей и воздушного фильтра в истории обслуживания.",
      "Проверить, нет ли запаха топлива, ошибок Check Engine или перегрева тормозных дисков.",
    ],
    part_tags: [
      makePartTag("Воздушный фильтр", buildVehicleQuery(vehicle, "воздушный фильтр"), "Двигатель", 58),
      makePartTag("Свечи зажигания", buildVehicleQuery(vehicle, "свечи зажигания"), "Двигатель", 52),
      makePartTag("Датчик кислорода", buildVehicleQuery(vehicle, "лямбда зонд"), "Электрика", 31),
    ],
  };
}

function getOilScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "По маслу важно учитывать пробег, интервал замены, допуски двигателя и фактический расход на доливку. Не выбирайте масло только по вязкости: сначала проверьте допуск производителя.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Подбор масла по допуску",
        confidence: 70,
        explanation:
          "Для корректного подбора нужны двигатель, год, VIN или руководство по эксплуатации.",
      },
      {
        id: makeId("cause"),
        title: "Расход масла или увеличенный интервал",
        confidence: 45,
        explanation:
          "Если есть частые доливки, нужно оценить расход на 1000 км и проверить течи/вентиляцию картера.",
      },
    ],
    checks: [
      "Проверить последнее масло и пробег с момента замены.",
      "Посчитать доливку на 1000 км, если масло уходит.",
      "Осмотреть двигатель на течи и состояние вентиляции картера.",
      "Сверить вязкость и допуск масла с требованиями производителя.",
    ],
    part_tags: [
      makePartTag("Масляный фильтр", buildVehicleQuery(vehicle, "масляный фильтр"), "Двигатель", 64),
      makePartTag("Моторное масло по допуску", buildVehicleQuery(vehicle, "моторное масло допуск"), "Двигатель", 58),
    ],
  };
}

function getDefaultScenario(): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Я могу помочь по диагностике, обслуживанию, маслу, топливу, расходам и подбору деталей. Уточните условия: когда проявляется вопрос, какой пробег, что уже менялось и что изменилось после последнего обслуживания.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Требуется уточнение симптома",
        confidence: 35,
        explanation:
          "Описание пока слишком общее, поэтому нельзя уверенно выделить один узел.",
      },
    ],
    checks: [
      "Уточнить условия: скорость, температура двигателя, поворот/торможение/разгон.",
      "Сравнить симптом с последними ремонтами в истории обслуживания.",
      "Проверить пробег с момента последней замены масла, фильтров и ремня ГРМ.",
    ],
    part_tags: [],
  };
}

async function diagnoseVehicleSymptomsWithMock(
  payload: DiagnoseVehiclePayload,
): Promise<DiagnosticReport> {
  await delay(450);

  const normalizedSymptoms = payload.symptoms.toLowerCase();
  const scenario =
    /стук|кочк|подвес|люфт|скрип|хруст/.test(normalizedSymptoms)
      ? getSuspensionScenario(payload.vehicle)
      : /расход|топлив|бензин|дизел|жрет|жрёт/.test(normalizedSymptoms)
        ? getFuelConsumptionScenario(payload.vehicle)
        : /масл|вязкост|долив|угар|фильтр/.test(normalizedSymptoms)
          ? getOilScenario(payload.vehicle)
          : /p03|троит|дерга|холост|зажиган|check|чек/.test(normalizedSymptoms)
            ? getEngineScenario(payload.vehicle)
            : /тормоз|колод|диск|биени|педал|скрип/.test(normalizedSymptoms)
              ? getBrakeScenario(payload.vehicle)
              : getDefaultScenario();

  const recentServiceHint =
    payload.serviceRecords && payload.serviceRecords.length > 0
      ? ` Учел последние записи обслуживания: ${payload.serviceRecords
          .slice(0, 2)
          .map((record) => record.title)
          .join(", ")}.`
      : "";
  const garageContextHint =
    payload.allVehicleContexts && payload.allVehicleContexts.length > 1
      ? ` В приложении также есть данные по ${payload.allVehicleContexts.length} автомобилям, их можно использовать для сравнения расходов и обслуживания.`
      : "";

  return {
    id: makeId("diag"),
    vehicle_id: payload.vehicle.id,
    created_at: new Date().toISOString(),
    mileage: payload.mileage,
    symptoms: payload.symptoms.trim(),
    summary: `${scenario.summary}${recentServiceHint}${garageContextHint}`,
    safety_note:
      "Это предварительная рекомендация, а не окончательный диагноз. Для узлов безопасности подтвердите неисправность у механика перед покупкой деталей.",
    likely_causes: scenario.likely_causes,
    checks: scenario.checks,
    part_tags: scenario.part_tags,
  };
}

function getProxyHeaders() {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (LOGDRIVE_PROXY_API_KEY) {
    headers.Authorization = `Bearer ${LOGDRIVE_PROXY_API_KEY}`;
  }

  return headers;
}

function getAiProxyEndpoint() {
  if (!LOGDRIVE_AI_PROXY_URL) {
    return "";
  }

  return `${LOGDRIVE_AI_PROXY_URL.replace(/\/$/, "")}/diagnostics/analyze`;
}

function getMarketProxyEndpoint() {
  if (!LOGDRIVE_AI_PROXY_URL) {
    return "";
  }

  return `${LOGDRIVE_AI_PROXY_URL.replace(/\/$/, "")}/market/search`;
}

async function diagnoseVehicleSymptomsWithProxy(
  payload: DiagnoseVehiclePayload,
): Promise<DiagnosticReport> {
  const endpoint = getAiProxyEndpoint();

  if (!endpoint) {
    throw new Error("AI proxy URL is not configured");
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: getProxyHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`AI proxy failed with ${response.status}`);
  }

  return (await response.json()) as DiagnosticReport;
}

export async function diagnoseVehicleSymptoms(
  payload: DiagnoseVehiclePayload,
): Promise<DiagnosticReport> {
  if (!LOGDRIVE_AI_PROXY_URL) {
    return diagnoseVehicleSymptomsWithMock(payload);
  }

  try {
    return await diagnoseVehicleSymptomsWithProxy(payload);
  } catch {
    return diagnoseVehicleSymptomsWithMock(payload);
  }
}

const PROVIDER_LABELS: Record<MarketplaceProvider, string> = {
  ozon: "Ozon",
  yandex: "Яндекс Маркет",
  wildberries: "Wildberries",
  aliexpress: "AliExpress",
  avito: "Avito",
};

const PROVIDER_SEARCH_URLS: Record<MarketplaceProvider, (encodedQuery: string) => string> = {
  ozon: (encodedQuery) => `https://www.ozon.ru/search/?text=${encodedQuery}`,
  yandex: (encodedQuery) => `https://market.yandex.ru/search?text=${encodedQuery}`,
  wildberries: (encodedQuery) =>
    `https://www.wildberries.ru/catalog/0/search.aspx?search=${encodedQuery}`,
  aliexpress: (encodedQuery) => `https://aliexpress.ru/wholesale?SearchText=${encodedQuery}`,
  avito: (encodedQuery) => `https://www.avito.ru/all?q=${encodedQuery}`,
};

function getProviderLabel(provider: MarketplaceProvider) {
  return PROVIDER_LABELS[provider];
}

function buildEnrichedQuery(query: string, vehicle?: VehicleState | null) {
  const base = query.trim();
  if (!base || !vehicle) {
    return base;
  }

  const lower = base.toLowerCase();
  const hasMake = vehicle.make && lower.includes(vehicle.make.toLowerCase());
  const hasModel = vehicle.model && lower.includes(vehicle.model.toLowerCase());

  if (hasMake && hasModel) {
    return base;
  }

  if (hasModel) {
    return `${base} ${vehicle.make}`.trim();
  }

  return `${base} ${vehicle.make} ${vehicle.model} ${vehicle.year}`.trim();
}

function makeOffer(
  provider: MarketplaceProvider,
  searchQuery: string,
  index: number,
  vehicle?: VehicleState | null,
  displayQuery = searchQuery,
): MarketplaceOffer {
  const vehiclePrefix = vehicle
    ? `${vehicle.make} ${vehicle.model}${vehicle.year ? ` ${vehicle.year}` : ""}: `
    : "";
  const encodedQuery = encodeURIComponent(searchQuery);
  const providerUrl = PROVIDER_SEARCH_URLS[provider](encodedQuery);
  const providerLabel = getProviderLabel(provider);

  return {
    id: `${provider}-search-${index}-${encodedQuery}`,
    provider,
    title: `${vehiclePrefix}${displayQuery}`,
    price: [844, 479, 457, 390, 1490][index] || 990,
    rating: Math.max(4.5, 4.9 - index * 0.05),
    image_url: `https://placehold.co/600x400/18181b/f97316.png?text=${encodeURIComponent(
      providerLabel,
    )}`,
    delivery_label: `Поиск на ${providerLabel}`,
    affiliate_url: providerUrl,
    compatibility_note: vehicle
      ? `Проверьте совместимость с ${vehicle.make} ${vehicle.model} ${vehicle.year} перед покупкой.`
      : "Проверьте совместимость по VIN или параметрам автомобиля перед покупкой.",
  };
}

async function searchMarketplaceOffersWithMock({
  query,
  vehicle,
}: MarketplaceSearchPayload): Promise<MarketplaceOffer[]> {
  await delay(350);

  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [];
  }

  const enrichedQuery = buildEnrichedQuery(normalizedQuery, vehicle);

  return [
    makeOffer("ozon", enrichedQuery, 0, vehicle, normalizedQuery),
    makeOffer("wildberries", enrichedQuery, 1, vehicle, normalizedQuery),
    makeOffer("yandex", enrichedQuery, 2, vehicle, normalizedQuery),
    makeOffer("aliexpress", enrichedQuery, 3, vehicle, normalizedQuery),
    makeOffer("avito", enrichedQuery, 4, vehicle, normalizedQuery),
  ];
}

async function searchMarketplaceOffersWithProxy(
  payload: MarketplaceSearchPayload,
): Promise<MarketplaceOffer[]> {
  const endpoint = getMarketProxyEndpoint();

  if (!endpoint) {
    throw new Error("Market proxy URL is not configured");
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: getProxyHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Market proxy failed with ${response.status}`);
  }

  const data = (await response.json()) as { offers?: MarketplaceOffer[] };
  return Array.isArray(data.offers) ? data.offers : [];
}

export async function searchMarketplaceOffers(
  payload: MarketplaceSearchPayload,
): Promise<MarketplaceOffer[]> {
  if (!LOGDRIVE_AI_PROXY_URL) {
    return searchMarketplaceOffersWithMock(payload);
  }

  try {
    return await searchMarketplaceOffersWithProxy(payload);
  } catch {
    return searchMarketplaceOffersWithMock(payload);
  }
}
