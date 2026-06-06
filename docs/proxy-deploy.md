# Деплой backend-прокси (AI + Маркет)

Мобильное приложение не хранит ключи Gemini и TakProdam. Для RuStore и production нужен публичный прокси `server/ai-proxy.mjs`.

## Endpoints

| Метод | Путь | Описание |
|-------|------|----------|
| GET | `/health` | Статус интеграций (без auth) |
| POST | `/diagnostics/analyze` | AI-диагностика |
| POST | `/market/search` | Поиск по маркетплейсам |

## Переменные окружения

| Переменная | Назначение |
|------------|------------|
| `GEMINI_API_KEY` | Google Gemini (без ключа — server demo-fallback) |
| `GEMINI_MODEL` | Модель, по умолчанию `gemini-flash-latest` |
| `TAKPRODAM_API_KEY` | Партнёрские ссылки Ozon/WB/Ali/Avito |
| `TAKPRODAM_SOURCE_ID` | ID площадки в кабинете TakProdam |
| `YANDEX_MARKET_AFFILIATE_TAG` | clid для ссылок Яндекс Маркета |
| `LOGDRIVE_PROXY_API_KEY` | Bearer-токен для POST-запросов (рекомендуется в prod) |
| `LOGDRIVE_PROXY_ALLOWED_ORIGINS` | CORS через запятую (пусто = `*` для dev) |
| `LOGDRIVE_AI_PROXY_PORT` | Порт, по умолчанию `8787` |

## Docker

```bash
docker build -t logdrive-proxy .
docker run -p 8787:8787 --env-file .env logdrive-proxy
```

## EAS / RuStore

В профиле production-сборки задайте:

- `EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL=https://api.your-domain.example`
- `EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY=<тот же ключ, что LOGDRIVE_PROXY_API_KEY>`

## Источники данных маркета

1. Live-поиск: Wildberries, Яндекс Маркет, Avito, Ozon, AliExpress
2. TakProdam — партнёрские ссылки с ценами (если площадка подтверждена)
3. Fallback — ссылка на поиск маркетплейса, если live недоступен
