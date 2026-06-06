# Подготовка релиза LogDrive для RuStore

## Шаг 1 — Сборка AAB (локально, без EAS)

```powershell
cd c:\Users\HOME\Avto
npm run android:rustore-aab
```

Готовый файл:

`android/app/build/outputs/bundle/release/app-release.aab`

Данные подписи (пароли, alias): **`android/RUSTORE-SIGNING.local.txt`** — не публикуйте.

Сертификат для загрузки в RuStore:

`android/app/upload_certificate.pem`

## Шаг 2 — Альтернатива: Expo EAS (облако)

Если появится аккаунт Expo:

```powershell
npx eas login -b
npx eas init
npm run android:release
```

## Шаг 3 — Не копируйте старый вывод терминала в PowerShell

Строки вроде `Proceeding with outdated version` — это **текст**, не команды.  
Вводите только одну команду за раз, например: `npm run android:rustore-aab`

## Шаг 4 — RuStore Консоль

1. https://console.rustore.ru — регистрация через VK ID
2. Добавить приложение → LogDrive
3. Загрузить AAB + ключ подписи
4. Заполнить карточку по [docs/rustore-listing.md](../docs/rustore-listing.md)
5. Указать URL политики: `docs/privacy-policy.html` (опубликуйте на GitHub Pages)
6. Отправить на модерацию

Загрузка в RuStore выполняется вручную через консоль владельца приложения. Автоматическая
публикация невозможна без доступа к аккаунту RuStore, данных организации/самозанятого,
контактного email и подтверждения правил площадки.

## Шаг 4.1 — Проверки перед отправкой

- AI-диагност работает через backend-прокси Gemini или корректно показывает fallback.
- Маркет работает в demo-режиме без ключей и готов к подключению Ozon/Яндекс.
- Политика конфиденциальности опубликована и совпадает с функциональностью приложения.
- В карточке RuStore указано, что AI-рекомендации не являются медицинской/технической экспертизой
  и покупка деталей происходит на стороне маркетплейсов.

## Шаг 5 — GitHub Pages для политики

Settings → Pages → Source: Deploy from branch → `main` → folder `/docs`  
URL: `https://radikblack92-eng.github.io/Avto/privacy-policy.html`
