import { buildContextualFallback } from "./contextual-fallback.mjs";

const allowedSystems = new Set(["Двигатель", "Трансмиссия", "Электрика", "Ходовая", "Кузов"]);

function makeId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function clampConfidence(value) {
  return Math.max(5, Math.min(95, Math.round(value)));
}

function normalizeSystem(value) {
  return allowedSystems.has(value) ? value : "Двигатель";
}

function makePartTag(label, searchQuery, system, confidence) {
  return {
    id: makeId("part"),
    label,
    search_query: searchQuery,
    system: normalizeSystem(system),
    confidence: clampConfidence(confidence),
  };
}

function buildVehicleQuery(vehicle, partName) {
  return `${partName} ${vehicle.make} ${vehicle.model} ${vehicle.year}`;
}

function getSuspensionScenario(vehicle) {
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

function getEngineScenario(vehicle) {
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

function getBrakeScenario(vehicle) {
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

function getFuelConsumptionScenario(vehicle) {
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

function getOilScenario(vehicle) {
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
      makePartTag(
        "Моторное масло по допуску",
        buildVehicleQuery(vehicle, "моторное масло допуск"),
        "Двигатель",
        58,
      ),
    ],
  };
}

function getOverheatingScenario(vehicle) {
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
          "На холостом ходу или в пробке без вентилятора температура растёт; грязный радиатор ухудшает отвод тепла.",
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
      makePartTag("Антифриз", buildVehicleQuery(vehicle, "антифриз охлаждающая жидкость"), "Двигатель", 40),
    ],
  };
}

function pickScenario(payload) {
  const vehicle = payload.vehicle;
  const normalizedSymptoms = String(payload.symptoms || "").toLowerCase();

  if (/перегрев|перегрева|температур|антифриз|охлажд|кипит|пар из/.test(normalizedSymptoms)) {
    return getOverheatingScenario(vehicle);
  }
  if (/стук|кочк|подвес|люфт|скрип|хруст/.test(normalizedSymptoms)) {
    return getSuspensionScenario(vehicle);
  }
  if (/расход|топлив|бензин|дизел|жрет|жрёт/.test(normalizedSymptoms)) {
    return getFuelConsumptionScenario(vehicle);
  }
  if (/масл|вязкост|долив|угар|фильтр/.test(normalizedSymptoms)) {
    return getOilScenario(vehicle);
  }
  if (/p03|троит|дерга|холост|зажиган|check|чек/.test(normalizedSymptoms)) {
    return getEngineScenario(vehicle);
  }
  if (/тормоз|колод|диск|биени|педал|скрип/.test(normalizedSymptoms)) {
    return getBrakeScenario(vehicle);
  }

  return buildContextualFallback(payload);
}

export function buildMockDiagnosticReport(payload) {
  const vehicle = payload.vehicle;
  const scenario = pickScenario(payload);

  const recentServiceHint =
    Array.isArray(payload.serviceRecords) && payload.serviceRecords.length > 0
      ? ` Учел последние записи обслуживания: ${payload.serviceRecords
          .slice(0, 2)
          .map((record) => record.title)
          .join(", ")}.`
      : "";
  const garageContextHint =
    Array.isArray(payload.allVehicleContexts) && payload.allVehicleContexts.length > 1
      ? ` В приложении также есть данные по ${payload.allVehicleContexts.length} автомобилям, их можно использовать для сравнения расходов и обслуживания.`
      : "";

  return {
    id: makeId("diag"),
    vehicle_id: vehicle.id,
    created_at: new Date().toISOString(),
    mileage: Number(payload.mileage) || vehicle.current_mileage || 0,
    symptoms: String(payload.symptoms || "").trim(),
    summary: `${scenario.summary}${recentServiceHint}${garageContextHint}`,
    safety_note: /перегрев|перегрева|температур|антифриз|охлажд|кипит|пар из/.test(
      String(payload.symptoms || "").toLowerCase(),
    )
      ? "При постоянном перегреве, паре из-под капота или падении мощности не эксплуатируйте авто — вызовите эвакуатор или механика."
      : "Это предварительная рекомендация, а не окончательный диагноз. При симптомах безопасности (тормоза, рулевое, утечки, перегрев) обратитесь к механику до покупки деталей.",
    likely_causes: scenario.likely_causes,
    checks: scenario.checks,
    part_tags: scenario.part_tags,
  };
}
