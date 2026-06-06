# LogDrive - Expo Mobile MVP

**LogDrive — сервис, топливо и расходы авто.**

Подзаголовок: умный журнал автомобиля.

MVP мобильного приложения для учета обслуживания, топлива и расходов автомобиля на стеке:

- Expo + React Native + TypeScript
- React Native StyleSheet UI
- Zustand + AsyncStorage (персист данных на устройстве)
- React Navigation (Bottom Tabs + Stack + modal)

## Локальный запуск (Expo)

```bash
npm install
npm run start
```

## Запуск на Android

```bash
npm run android
```

## AI-диагност и Маркет

Ключи Gemini и TakProdam не вшиваются в APK. Запросы идут через backend-прокси:

```bash
cp .env.example .env
npm run ai:proxy
```

### Локальная разработка

| Переменная | Назначение |
|------------|------------|
| `GEMINI_API_KEY` | Google Gemini (без ключа — demo-fallback на сервере и клиенте) |
| `GEMINI_MODEL` | Модель Gemini, по умолчанию `gemini-flash-latest` |
| `TAKPRODAM_API_KEY` | Партнёрский API (Ozon, Wildberries, AliExpress, Avito) |
| `TAKPRODAM_SOURCE_ID` | ID площадки в [кабинете TakProdam](https://app.takprodam.ru/) |
| `EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL` | URL прокси для приложения |

Для Android Emulator: `http://10.0.2.2:8787`, для реального устройства — IP компьютера в LAN.

### Production (RuStore)

1. `npm run env:setup` — генерирует `.env` (локально) и `env/production.env` (prod/EAS).
2. Разверните прокси — см. [docs/proxy-deploy.md](./docs/proxy-deploy.md) и `render.yaml`.
3. Скопируйте в Render/VPS переменные из `env/production.env` (GEMINI, TakProdam, LOGDRIVE_PROXY_*).
4. `npx eas login` → `npm run env:eas-push` — загрузит URL и ключ в EAS (preview + production).
5. Пересоберите: `npm run android:release`.

Прокси endpoints:

- `GET /health` — статус AI и маркет-интеграций
- `POST /diagnostics/analyze` — AI-разбор симптомов (Gemini или server demo-fallback)
- `POST /market/search` — поиск по WB, Яндекс Маркет, Avito, Ozon, AliExpress + TakProdam

Маркет без TakProdam всё равно работает через live-поиск и fallback-ссылки.

## EAS Build (RuStore-ready)

- `npm run android:preview` - облачная `apk` сборка для внутреннего теста
- `npm run android:release` - облачная `aab` сборка для публикации
- `npm run android:local-apk` - локальная `apk` сборка через EAS

Перед первым билдом:

```bash
npx eas login
npx eas init
npm run android:release
```

Материалы для RuStore: [docs/rustore-listing.md](./docs/rustore-listing.md)  
Пошаговый релиз: [docs/rustore-release.md](./docs/rustore-release.md)  
Политика конфиденциальности: [docs/privacy-policy.html](./docs/privacy-policy.html)

## Структура

- `src/components` - переиспользуемые UI-компоненты
- `src/screens` - экраны приложения (Expo mobile, основной продукт)
- `src/navigation` - конфигурация навигации
- `src/store/garageStore.ts` - Zustand store мобильного приложения (AI, маркет, журнал)
- `src/store/useGarageStore.ts` - legacy store для web-прототипа (Vite), без AI/маркета
- `src/types` - TypeScript-модели
- `server/ai-proxy.mjs` - backend-прокси AI + маркет
- `server/diagnostics-mock.mjs` - server-side demo-fallback для диагностики
