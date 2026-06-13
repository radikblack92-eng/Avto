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
import { buildContextualFallback } from "./contextualFallback";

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
  const base = `${partName} ${vehicle.make} ${vehicle.model} ${vehicle.year}`;
  return vehicle.vin ? `${base} ${vehicle.vin}` : base;
}

export type DiagnosticSource = "proxy" | "demo_local" | "demo_fallback";

export interface DiagnoseVehicleResult {
  report: DiagnosticReport;
  source: DiagnosticSource;
  statusMessage?: string;
}

export const DIAGNOSTIC_FOLLOW_UPS = [
  {
    id: "urgent",
    label: "Насколько срочно?",
    buildQuestion: (symptom: string) =>
      `По симптому «${symptom.slice(0, 80)}»: насколько срочно обращаться к механику и можно ли ездить?`,
  },
  {
    id: "first_check",
    label: "С чего начать?",
    buildQuestion: (symptom: string) =>
      `По симптому «${symptom.slice(0, 80)}»: что проверить в первую очередь своими силами?`,
  },
  {
    id: "parts",
    label: "Какие детали?",
    buildQuestion: (symptom: string) =>
      `Какие запчасти стоит подобрать для случая: ${symptom.slice(0, 100)}?`,
  },
] as const;

export const DIAGNOSTIC_PRESETS = [
  { id: "knock", label: "Стук", text: "Слышу стук на передней подвеске при проезде кочек и неровностей." },
  {
    id: "overheat",
    label: "Перегрев",
    text: "Двигатель перегревается в пробке, стрелка температуры уходит в красную зону.",
  },
  {
    id: "check_engine",
    label: "Check Engine",
    text: "Горит Check Engine, двигатель иногда троит на холостом ходу.",
  },
  {
    id: "consumption",
    label: "Расход вырос",
    text: "Расход топлива вырос за последний месяц, что проверить в первую очередь?",
  },
  {
    id: "oil",
    label: "Какое масло",
    text: "Какое моторное масло и допуск выбрать для моего двигателя?",
  },
  {
    id: "brakes",
    label: "Тормоза",
    text: "При торможении слышу скрип, педаль стала мягче — что проверить?",
  },
  {
    id: "journal",
    label: "По журналу",
    text: "__journal__",
  },
] as const;

export function buildJournalPresetQuestion(payload: DiagnoseVehiclePayload): string {
  const fuelEntries = payload.fuelEntries ?? [];
  if (fuelEntries.length >= 2) {
    const sorted = [...fuelEntries].sort((a, b) => b.date.localeCompare(a.date));
    const recent = sorted.slice(0, 3).filter((e) => e.distance_km > 0);
    if (recent.length >= 2) {
      const avgRecent =
        recent.reduce((sum, e) => sum + (e.liters / e.distance_km) * 100, 0) / recent.length;
      return `По журналу заправок: средний расход около ${avgRecent.toFixed(1)} л/100 км. Почему расход мог вырасти за последний месяц и что проверить?`;
    }
  }

  const serviceCount = payload.serviceRecords?.length ?? 0;
  if (serviceCount > 0) {
    const latest = payload.serviceRecords?.[0];
    return `По журналу обслуживания: последняя запись «${latest?.title}». Что стоит проверить дальше по пробегу ${payload.mileage.toLocaleString("ru-RU")} км?`;
  }

  return "Проанализируй мой журнал в приложении: топливо, масло, ТО и пробег. На что обратить внимание в первую очередь?";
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

function getTransmissionScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Симптомы похожи на проблему АКПП или сцепления. Не продолжайте агрессивную езду: рывки и запах гари часто указывают на перегрев или износ фрикционов.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Низкий уровень или старость ATF",
        confidence: 62,
        explanation: "Просроченная замена масла в АКПП даёт рывки, пробуксовку и запах гари.",
      },
      {
        id: makeId("cause"),
        title: "Гидротрансформатор или соленоиды",
        confidence: 38,
        explanation: "Пинки при трогании и задержка включения передач могут быть связаны с гидроблоком.",
      },
    ],
    checks: [
      "Проверить уровень и цвет масла АКПП на прогретом двигателе.",
      "Считать ошибки АКПП через OBD2, если есть.",
      "Уточнить, когда последний раз меняли масло в коробке.",
      "Не буксовать и не буксировать авто на АКПП.",
    ],
    part_tags: [
      makePartTag("Масло АКПП", buildVehicleQuery(vehicle, "масло акпп atf"), "Двигатель", 62),
      makePartTag("Фильтр АКПП", buildVehicleQuery(vehicle, "фильтр акпп"), "Двигатель", 34),
    ],
  };
}

function getBatteryScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Похоже на проблему пуска или зарядки. Сначала проверьте АКБ и клеммы, затем генератор — иначе можно ошибочно менять стартер.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Разряженный или изношенный аккумулятор",
        confidence: 71,
        explanation: "Медленный поворот стартера и тусклый свет часто связаны с падением ёмкости АКБ.",
      },
      {
        id: makeId("cause"),
        title: "Генератор или окисленные клеммы",
        confidence: 46,
        explanation: "Если АКБ разряжается после коротких поездок, стоит проверить заряд и массу клемм.",
      },
    ],
    checks: [
      "Измерить напряжение АКБ на холодную и после запуска.",
      "Осмотреть клеммы и массу на кузове.",
      "Проверить ток зарядки генератора у механика.",
      "Уточнить возраст аккумулятора и условия хранения.",
    ],
    part_tags: [
      makePartTag("Аккумулятор", buildVehicleQuery(vehicle, "аккумулятор автомобильный"), "Электрика", 71),
      makePartTag("Ремень генератора", buildVehicleQuery(vehicle, "ремень генератора"), "Электрика", 38),
    ],
  };
}

function getTiresScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Симптомы могут быть связаны с шинами или балансировкой. Неравномерный износ и вибрация влияют и на расход топлива, и на безопасность.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Низкое давление или неравномерный износ",
        confidence: 64,
        explanation: "Подспущенные шины увеличивают расход и перегрев, краевой износ указывает на развал.",
      },
      {
        id: makeId("cause"),
        title: "Дисбаланс или деформация диска",
        confidence: 40,
        explanation: "Вибрация на скорости часто появляется после удара в яму или износа шин.",
      },
    ],
    checks: [
      "Проверить давление всех колёс по табличке на кузове.",
      "Осмотреть протектор на пятна износа и глубину.",
      "Сделать балансировку и проверить развал-схождение.",
      "Проверить состояние подшипников ступиц при вибрации.",
    ],
    part_tags: [
      makePartTag("Шины летние", buildVehicleQuery(vehicle, "шины летние"), "Ходовая", 58),
      makePartTag("Датчик давления TPMS", buildVehicleQuery(vehicle, "датчик давления шин"), "Электрика", 22),
    ],
  };
}

function getOverheatingScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
  safety_note: string;
} {
  return {
    summary:
      "Перегрев двигателя — опасный симптом. Сначала оцените уровень ОЖ, работу вентилятора и утечки. Не продолжайте езду при стрелке в красной зоне или паре из-под капота.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Низкий уровень или утечка антифриза",
        confidence: 66,
        explanation:
          "Потеря ОЖ снижает эффективность охлаждения и быстро приводит к перегреву даже при исправном термостате.",
      },
      {
        id: makeId("cause"),
        title: "Неисправен термостат или помпа",
        confidence: 54,
        explanation:
          "Заклинивший термостат или слабая помпа не обеспечивают циркуляцию жидкости в радиаторе.",
      },
      {
        id: makeId("cause"),
        title: "Вентилятор или засор радиатора",
        confidence: 43,
        explanation:
          "На холостом ходу без вентилятора температура растёт; грязный радиатор ухудшает отвод тепла.",
      },
    ],
    checks: [
      "Остановиться и дать двигателю остыть — не открывать крышку бачка на горячую.",
      "На холодную проверить уровень ОЖ и следы подтеков под машиной.",
      "Осмотреть патрубки, радиатор и привод вентилятора.",
      "Проверить, включается ли вентилятор при прогреве на холостом ходу.",
    ],
    part_tags: [
      makePartTag("Термостат", buildVehicleQuery(vehicle, "термостат двигателя"), "Двигатель", 54),
      makePartTag("Помпа охлаждения", buildVehicleQuery(vehicle, "помпа водяная"), "Двигатель", 48),
      makePartTag(
        "Антифриз",
        buildVehicleQuery(vehicle, "антифриз охлаждающая жидкость"),
        "Двигатель",
        40,
      ),
    ],
    safety_note:
      "При постоянном перегреве, паре из-под капота или падении мощности не эксплуатируйте авто — вызовите эвакуатор или механика.",
  };
}

function getClimateScenario(vehicle: VehicleState): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  return {
    summary:
      "Похоже на проблему климатической системы. Слабое охлаждение или отсутствие тепла часто связаны с уровнем фреона, компрессором или засором радиатора печки.",
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Низкий уровень хладагента или утечка",
        confidence: 60,
        explanation: "Кондиционер перестаёт холодить при утечке фреона или неисправности компрессора.",
      },
      {
        id: makeId("cause"),
        title: "Засор радиатора печки или краник",
        confidence: 42,
        explanation: "Если не греет в салоне, проверьте уровень ОЖ и проходимость печки.",
      },
    ],
    checks: [
      "Проверить, работает ли вентилятор печки на всех скоростях.",
      "Осмотреть радиатор кондиционера на повреждения.",
      "Проверить уровень антифриза и следы утечек.",
      "Диагностику кондиционера лучше делать на станции с манометрами.",
    ],
    part_tags: [
      makePartTag("Фильтр салона", buildVehicleQuery(vehicle, "фильтр салона угольный"), "Электрика", 48),
      makePartTag("Радиатор кондиционера", buildVehicleQuery(vehicle, "радиатор кондиционера"), "Электрика", 36),
    ],
  };
}

function getJournalInsightScenario(payload: DiagnoseVehiclePayload): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  const fuelEntries = payload.fuelEntries ?? [];
  const sortedFuel = [...fuelEntries].sort((a, b) => b.date.localeCompare(a.date));
  const recentTanks = sortedFuel
    .filter((e) => e.distance_km > 0)
    .slice(0, 4)
    .map((e) => (e.liters / e.distance_km) * 100);
  const avgConsumption =
    recentTanks.length > 0
      ? recentTanks.reduce((sum, value) => sum + value, 0) / recentTanks.length
      : 0;

  const vinHint = payload.vehicle.vin ? ` VIN ${payload.vehicle.vin} учтён для подбора деталей.` : "";

  return {
    summary:
      avgConsumption > 0
        ? `По журналу заправок средний расход около ${avgConsumption.toFixed(1)} л/100 км. Сравните последние баки с более ранними, проверьте давление шин, свечи, фильтры и стиль езды.${vinHint}`
        : `В журнале есть данные по обслуживанию, но мало заправок для анализа расхода. Добавьте 2–3 заправки с пробегом между ними — тогда смогу точнее сравнить динамику.${vinHint}`,
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Сезон или режим езды",
        confidence: 52,
        explanation: "Зимний прогрев, короткие поездки и пробки часто дают рост расхода без поломки.",
      },
      {
        id: makeId("cause"),
        title: "Обслуживание по пробегу",
        confidence: 44,
        explanation: "Просроченные свечи, фильтры или тормоза могут проявляться через расход и вибрации.",
      },
    ],
    checks: [
      "Сравнить расход по последним 3–4 бакам, а не по одной заправке.",
      "Проверить историю ТО и масла в приложении.",
      "Проверить давление шин и отсутствие ошибок Check Engine.",
      "Если расход вырос резко — осмотреть подтеки и тормозные суппорта.",
    ],
    part_tags: [
      makePartTag("Воздушный фильтр", buildVehicleQuery(payload.vehicle, "воздушный фильтр"), "Двигатель", 46),
      makePartTag("Свечи зажигания", buildVehicleQuery(payload.vehicle, "свечи зажигания"), "Двигатель", 40),
    ],
  };
}

type MockScenario = {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
  safety_note?: string;
};

function pickMockScenario(payload: DiagnoseVehiclePayload): MockScenario {
  const normalizedSymptoms = payload.symptoms.toLowerCase();

  if (/журнал|по журналу|за месяц|заправк/.test(normalizedSymptoms)) {
    return getJournalInsightScenario(payload);
  }
  if (/перегрев|перегрева|температур|антифриз|охлажд|кипит|пар из/.test(normalizedSymptoms)) {
    return getOverheatingScenario(payload.vehicle);
  }
  if (/акпп|коробк|передач|сцеплен|рывк|пробукс/.test(normalizedSymptoms)) {
    return getTransmissionScenario(payload.vehicle);
  }
  if (/аккумулятор|акб|не завод|стартер|разряд|клемм/.test(normalizedSymptoms)) {
    return getBatteryScenario(payload.vehicle);
  }
  if (/шин|давлен|протектор|вибрац|баланс/.test(normalizedSymptoms)) {
    return getTiresScenario(payload.vehicle);
  }
  if (/кондиционер|климат|печк|обогрев|фреон|не дует/.test(normalizedSymptoms)) {
    return getClimateScenario(payload.vehicle);
  }
  if (/стук|кочк|подвес|люфт|хруст/.test(normalizedSymptoms)) {
    return getSuspensionScenario(payload.vehicle);
  }
  if (/расход|топлив|бензин|дизел|жрет|жрёт/.test(normalizedSymptoms)) {
    return getFuelConsumptionScenario(payload.vehicle);
  }
  if (/масл|вязкост|долив|угар/.test(normalizedSymptoms)) {
    return getOilScenario(payload.vehicle);
  }
  if (/p03|троит|дерга|холост|зажиган|check|чек/.test(normalizedSymptoms)) {
    return getEngineScenario(payload.vehicle);
  }
  if (/тормоз|колод|диск|биени|педал/.test(normalizedSymptoms)) {
    return getBrakeScenario(payload.vehicle);
  }

  return buildContextualFallback(payload);
}

function getFallbackStatusMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "Нет связи с сервером AI. Проверьте интернет и адрес прокси (EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL).";
  }

  if (error instanceof Error) {
    if (/401|403/.test(error.message)) {
      return "Сервер AI отклонил запрос. Проверьте ключ прокси в настройках.";
    }
    if (/50\d|502|503|504/.test(error.message)) {
      return "Сервер AI временно недоступен. Показан локальный демо-разбор.";
    }
    if (/AI proxy URL is not configured/.test(error.message)) {
      return "Адрес прокси не настроен. Показан локальный демо-разбор.";
    }
  }

  return "Не удалось получить ответ от сервера. Показан локальный демо-разбор.";
}

function getMarketFallbackStatusMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return "Нет связи с сервером маркета. Проверьте интернет и адрес прокси.";
  }

  if (error instanceof Error) {
    if (/401|403/.test(error.message)) {
      return "Сервер маркета отклонил запрос. Проверьте ключ прокси.";
    }
    if (/50\d|502|503|504/.test(error.message)) {
      return "Сервер маркета временно недоступен. Показаны демо-ссылки на поиск.";
    }
    if (/Market proxy URL is not configured/.test(error.message)) {
      return "Адрес прокси не настроен. Показаны демо-ссылки на поиск.";
    }
  }

  return "Не удалось загрузить предложения. Показаны демо-ссылки на поиск в маркетплейсах.";
}

async function diagnoseVehicleSymptomsWithMock(
  payload: DiagnoseVehiclePayload,
): Promise<DiagnosticReport> {
  await delay(450);

  const scenario = pickMockScenario(payload);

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
      scenario.safety_note ??
      "Это предварительная рекомендация, а не окончательный диагноз. При симптомах безопасности (тормоза, рулевое, утечки, перегрев) обратитесь к механику до покупки деталей.",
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
    headers["X-LogDrive-Proxy-Key"] = LOGDRIVE_PROXY_API_KEY;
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

interface ProxyDiagnosticResponse extends DiagnosticReport {
  ai_mode?: "live" | "demo-fallback";
}

async function diagnoseVehicleSymptomsWithProxy(
  payload: DiagnoseVehiclePayload,
): Promise<{ report: DiagnosticReport; aiMode?: "live" | "demo-fallback" }> {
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

  const data = (await response.json()) as ProxyDiagnosticResponse;
  const { ai_mode: aiMode, ...report } = data;
  return { report, aiMode };
}

export async function diagnoseVehicleSymptoms(
  payload: DiagnoseVehiclePayload,
): Promise<DiagnoseVehicleResult> {
  if (!LOGDRIVE_AI_PROXY_URL) {
    const report = await diagnoseVehicleSymptomsWithMock(payload);
    return {
      report,
      source: "demo_local",
      statusMessage:
        "Прокси не настроен — локальный демо-разбор без отправки данных на сервер.",
    };
  }

  try {
    const { report, aiMode } = await diagnoseVehicleSymptomsWithProxy(payload);
    if (aiMode === "demo-fallback") {
      return {
        report,
        source: "demo_fallback",
        statusMessage: "Gemini временно недоступен — показан резервный разбор на сервере.",
      };
    }
    return { report, source: "proxy" };
  } catch (error) {
    const report = await diagnoseVehicleSymptomsWithMock(payload);
    return {
      report,
      source: "demo_fallback",
      statusMessage: getFallbackStatusMessage(error),
    };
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
    is_demo: true,
  };
}

export type MarketplaceSearchSource = DiagnosticSource;

export interface MarketplaceSearchResult {
  offers: MarketplaceOffer[];
  source: MarketplaceSearchSource;
  statusMessage?: string;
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
  if (!Array.isArray(data.offers)) {
    return [];
  }

  return data.offers.map((offer) => ({
    ...offer,
    is_demo: offer.is_demo ?? false,
  }));
}

export async function searchMarketplaceOffers(
  payload: MarketplaceSearchPayload,
): Promise<MarketplaceSearchResult> {
  if (!LOGDRIVE_AI_PROXY_URL) {
    const offers = await searchMarketplaceOffersWithMock(payload);
    return {
      offers,
      source: "demo_local",
      statusMessage:
        "Прокси не настроен — показаны демо-ссылки на поиск в маркетплейсах.",
    };
  }

  try {
    const offers = await searchMarketplaceOffersWithProxy(payload);
    return { offers, source: "proxy" };
  } catch (error) {
    const offers = await searchMarketplaceOffersWithMock(payload);
    return {
      offers,
      source: "demo_fallback",
      statusMessage: getMarketFallbackStatusMessage(error),
    };
  }
}
