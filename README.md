# KinoLoop

Сайт для просмотра фильмов и сериалов со своим плеером. Видео только из легальных источников. План, архитектура и дизайн: [context/](context/README.md).

## Запуск

Нужны Node.js 24.15 или новее и запущенный Docker Desktop.

```bash
npm install
cp .env.example .env
npm run db:up
npm run db:migrate
npm run sync        # каталог из TMDB, нужен ключ в .env
npm run dev
```

Без ключа вместо `npm run sync` запустите `npm run seed:demo`: появятся 18 временных записей.

Сайт откроется на http://localhost:3002. Состояние базы показывает `/api/health`.

## Проверки

```bash
npm run check                           # линтер, типы, тесты логики
npm run test:db                         # тесты на отдельной базе
npx playwright install chromium webkit  # один раз
npm run test:e2e                        # сценарии на телефоне и десктопе
```

## Команды базы

| Команда | Что делает |
|---|---|
| `npm run db:up` | Запускает PostgreSQL на порту 5434 |
| `npm run db:down` | Останавливает, данные сохраняются |
| `npm run db:generate` | Создаёт миграцию по `src/db/schema.ts` |
| `npm run db:migrate` | Применяет миграции |

## Команды каталога

| Команда | Что делает |
|---|---|
| `npm run sync` | Загружает 5000 фильмов и 1500 сериалов. После обрыва продолжает |
| `npm run sync -- --movies 100 --tv 50` | То же с другим количеством |
| `npm run sync -- --refresh` | Обновляет устаревшее, добавляет новинки, стирает просроченное. Раз в неделю |
| `npm run videos` | Приводит видео в базе к списку `scripts/video-list.ts`. С `-- --test` добавляет тестовые серии |
| `npm run sync:purge -- --yes` | Стирает всё, что получено из TMDB |
| `npm run seed:demo` | 18 временных записей для запуска без ключа |
