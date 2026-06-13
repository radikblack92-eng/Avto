import type {
  DiagnosticCause,
  DiagnosticPartTag,
  OilEntry,
  ServiceCategory,
  ServiceRecord,
  VehicleState,
} from "../types";

interface ContextualFallbackPayload {
  vehicle: VehicleState;
  symptoms: string;
  mileage: number;
  serviceRecords?: ServiceRecord[];
  oilEntries?: OilEntry[];
}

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

function formatCar(vehicle: VehicleState) {
  return `${vehicle.make} ${vehicle.model} ${vehicle.year}`;
}

function formatKm(mileage: number, vehicle: VehicleState) {
  const km = Number(mileage) || vehicle.current_mileage || 0;
  return km.toLocaleString("ru-RU");
}

function getJournalHint(payload: ContextualFallbackPayload) {
  const hints: string[] = [];
  const lastService = payload.serviceRecords?.[0];
  const lastOil = payload.oilEntries?.[0];

  if (lastService?.title) {
    hints.push(
      `последнее ТО «${lastService.title}» на ${Number(lastService.mileage).toLocaleString("ru-RU")} км`,
    );
  }
  if (lastOil?.mileage) {
    hints.push(`масло меняли на ${Number(lastOil.mileage).toLocaleString("ru-RU")} км`);
  }

  return hints.length > 0 ? hints.join("; ") : "";
}

export function buildContextualFallback(payload: ContextualFallbackPayload): {
  summary: string;
  likely_causes: DiagnosticCause[];
  checks: string[];
  part_tags: DiagnosticPartTag[];
} {
  const vehicle = payload.vehicle;
  const question = payload.symptoms.trim();
  const q = question.toLowerCase();
  const car = formatCar(vehicle);
  const kmText = formatKm(payload.mileage, vehicle);
  const journalHint = getJournalHint(payload);
  const journalSuffix = journalHint ? ` По журналу: ${journalHint}.` : "";

  if (/\bто\b|обслуж|регламент|планов|что менять|интервал|профилакт/.test(q)) {
    return {
      summary: `На пробеге ${kmText} км для ${car} логично проверить масло и фильтры, свечи, тормозные колодки, жидкости и состояние ремня ГРМ, если давно не меняли.${journalSuffix}`,
      likely_causes: [
        {
          id: makeId("cause"),
          title: "Расходники по пробегу",
          confidence: 58,
          explanation:
            "Масло, фильтры и свечи чаще всего выходят из регламента раньше, чем ломаются крупные узлы.",
        },
        {
          id: makeId("cause"),
          title: "Тормоза и подвеска",
          confidence: 44,
          explanation:
            "На большом пробеге износ колодок и сайлентблоков влияет и на безопасность, и на расход.",
        },
      ],
      checks: [
        "Сверить пробег с последней заменой масла, фильтров и ГРМ в журнале.",
        "Осмотреть тормозные колодки и диски, люфт в подвеске.",
        "Проверить уровень и цвет масла, ОЖ, тормозной жидкости.",
        "Считать ошибки OBD2, если двигатель работает неровно.",
      ],
      part_tags: [
        makePartTag("Масло моторное", buildVehicleQuery(vehicle, "масло моторное"), "Двигатель", 52),
        makePartTag("Масляный фильтр", buildVehicleQuery(vehicle, "фильтр масляный"), "Двигатель", 48),
      ],
    };
  }

  if (/зим|мороз|снег|отогрев|прогрев/.test(q)) {
    return {
      summary: `Перед зимой на ${car} (${kmText} км) стоит проверить аккумулятор, антифриз, щётки, давление в шинах и свечи — холодный пуск и короткие поездки быстро высаживают АКБ.${journalSuffix}`,
      likely_causes: [
        {
          id: makeId("cause"),
          title: "Слабый аккумулятор",
          confidence: 55,
          explanation:
            "На морозе ёмкость падает, стартер крутит медленнее, расход топлива растёт из-за частых прогревов.",
        },
        {
          id: makeId("cause"),
          title: "Низкий уровень или старый антифриз",
          confidence: 42,
          explanation:
            "Некачественная защита от замерзания и воздушные пробки повышают риск перегрева.",
        },
      ],
      checks: [
        "Проверить плотность/цвет антифриза и уровень ОЖ.",
        "Измерить напряжение АКБ и состояние клемм.",
        "Выставить давление шин по табличке на стойке двери.",
        "Осмотреть свечи и зимнюю резину по протектору.",
      ],
      part_tags: [
        makePartTag("Аккумулятор", buildVehicleQuery(vehicle, "аккумулятор"), "Электрика", 55),
        makePartTag("Антифриз", buildVehicleQuery(vehicle, "антифриз"), "Двигатель", 42),
      ],
    };
  }

  if (/купить|выбор|стоит ли|какой выбрать|что лучше/.test(q)) {
    return {
      summary: `По вопросу «${question.slice(0, 90)}» для ${car}: ориентируйтесь на регламент производителя, допуски масла и совместимость с вашим двигателем/КПП — универсального «лучшего» варианта нет.${journalSuffix}`,
      likely_causes: [
        {
          id: makeId("cause"),
          title: "Несовпадение допуска",
          confidence: 50,
          explanation:
            "Деталь может подойти по резьбе, но не по допуску масла, ATF или материалу колодок.",
        },
        {
          id: makeId("cause"),
          title: "Экономия на критичных узлах",
          confidence: 38,
          explanation:
            "На тормозах, ГРМ и масле дешёвый аналог часто обходится дороже последствий.",
        },
      ],
      checks: [
        "Сверить VIN или код двигателя с каталогом запчастей.",
        "Сравнить допуск масла/ATF в руководстве и на канистре.",
        "Для подвески и тормозов — не брать без гарантии совместимости с вашей комплектацией.",
      ],
      part_tags: [],
    };
  }

  if (/дым|выхлоп|запах|гарь|бензинов/.test(q)) {
    return {
      summary: `Запах или дым на ${car} — повод не откладывать проверку: белый пар на прогретом, синий дым или запах бензина/гарии указывают на разные узлы.${journalSuffix}`,
      likely_causes: [
        {
          id: makeId("cause"),
          title: "Подсос воздуха или лишнее топливо",
          confidence: 46,
          explanation:
            "Запах бензина и троение часто связаны с смесью, свечами или подтеками топливной системы.",
        },
        {
          id: makeId("cause"),
          title: "Масло в камере сгорания",
          confidence: 40,
          explanation:
            "Синий дым на газу — классический признак масложора через поршневые кольца или турбину.",
        },
      ],
      checks: [
        "Уточнить цвет дыма и когда появляется: холодный/горячий, на газу/торможении.",
        "Считать OBD2-коды и проверить свечи.",
        "Осмотреть под капотом подтеки масла и топлива.",
      ],
      part_tags: [
        makePartTag("Свечи зажигания", buildVehicleQuery(vehicle, "свечи зажигания"), "Двигатель", 44),
      ],
    };
  }

  const preview = question.length > 90 ? `${question.slice(0, 87)}...` : question;

  return {
    summary: `По вашему вопросу про ${car} (${kmText} км): «${preview}». Сразу назвать одну деталь сложно — ниже с чего начать проверку и что уточнить.${journalSuffix}`,
    likely_causes: [
      {
        id: makeId("cause"),
        title: "Нужны условия проявления",
        confidence: 42,
        explanation:
          "Когда именно это случается — на холодную, в повороте, после ТО — сильно сужает список причин.",
      },
      {
        id: makeId("cause"),
        title: "История обслуживания",
        confidence: 38,
        explanation: journalHint
          ? journalHint
          : "В журнале мало записей — добавьте ТО, масло и заправки, чтобы совет был точнее.",
      },
    ],
    checks: [
      "Опишите, при какой скорости и температуре двигателя проявляется проблема.",
      "Проверить, не совпало ли с недавним ремонтом или доливом жидкостей.",
      "Считать ошибки OBD2, если горит Check Engine или есть рывки.",
      "При симптомах тормозов, руля или перегрева — не откладывать визит к механику.",
    ],
    part_tags: [],
  };
}
