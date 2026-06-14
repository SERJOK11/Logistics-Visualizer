# Logistics Visualizer

Веб-сервис для визуализации логистических данных: дашборд со статистикой, фильтрация заявок, карта маршрутов, роли экспедитора и водителя, модерация профилей, экспорт отчётов в Excel.

## Возможности

- **Экспедитор** — дашборд, CRUD заявок, публикация в пул, одобрение запросов водителей и отмен, модерация профилей, экспорт отчётов
- **Водитель** — доска доступных заказов, запрос на взятие перевозки, запрос на отмену
- **Общее** — интерактивная карта маршрутов (Яндекс.Карты), JWT-авторизация

## Технологический стек

| Слой | Технологии |
| --- | --- |
| Frontend | React 18, Create React App, React Router 6, Recharts, Axios, date-fns, Яндекс.Карты JS API 2.1 |
| Backend | Node.js, Express, JWT, bcryptjs, express-validator, ExcelJS, pg, uuid |
| База данных | PostgreSQL 16 |
| Инфраструктура | Docker Compose, Nginx (production frontend) |

## Требования

- [Node.js](https://nodejs.org/) 18+ (рекомендуется 20)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) — для PostgreSQL и полного деплоя через Compose
- API-ключ [Яндекс.Карт](https://developer.yandex.ru/maps) — для отображения карты

---

## Быстрый старт (локальная разработка)

### 1. PostgreSQL

Из корня репозитория поднимите только базу данных:

```bash
docker compose up -d db
```

При первом запуске выполнится `backend/db/init.sql` — создаётся схема и тестовые данные. Чтобы пересоздать БД с нуля:

```bash
docker compose down -v
docker compose up -d db
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # Windows: copy .env.example .env
npm install
npm start
```

API: `http://localhost:5000` (маршруты с префиксом `/api/...`).

При старте сервер синхронизирует схему из `backend/db/schema_sync.sql`. PostgreSQL должен быть запущен — иначе процесс завершится с ошибкой подключения.

Для разработки с автоперезапуском: `npm run dev`.

### 3. Frontend

```bash
cd frontend
cp .env.example .env   # Windows: copy .env.example .env
```

Укажите в `.env` ключ Яндекс.Карт:

```env
REACT_APP_YANDEX_MAPS_KEY=ваш_ключ
```

`REACT_APP_API_URL` опционален — по умолчанию `http://localhost:5000/api`. После изменения `.env` перезапустите dev-сервер.

```bash
npm install
npm start
```

Приложение: `http://localhost:3000`. В dev-режиме `proxy` в `package.json` проксирует запросы на backend.

---

## Запуск через Docker Compose (полный стек)

Собирает и запускает PostgreSQL, backend и frontend (Nginx):

```bash
docker compose up -d --build
```

| Сервис | URL |
| --- | --- |
| Frontend | http://localhost:3001 |
| Backend API | http://localhost:5001/api |
| PostgreSQL | `localhost:5432` |

Для работы карты в Docker-образе frontend нужно передать ключ при сборке. Добавьте в `docker-compose.yml` в секцию `frontend.build.args`:

```yaml
args:
  REACT_APP_API_URL: /api
  REACT_APP_YANDEX_MAPS_KEY: ваш_ключ
```

и соответствующий `ARG`/`ENV` в `frontend/Dockerfile`, либо соберите образ вручную с `--build-arg`.

> **Production:** смените `JWT_SECRET` и пароли БД в `docker-compose.yml` и `.env`.

---

## Тестовые учётные записи

Пароль для обоих: **`password123`** (seed в `backend/db/init.sql`).

| Email | Роль | Доступ |
| --- | --- | --- |
| demo@logistics.ru | экспедитор | дашборд, заявки, модерация, карта |
| driver@logistics.ru | водитель | доска `/driver` |

Новых пользователей можно зарегистрировать через UI или `POST /api/auth/register`.

---

## API

Все маршруты, кроме `/api/auth/register`, `/api/auth/login` и `/api/health`, требуют заголовок `Authorization: Bearer <JWT>`.

### Служебное

- `GET /api/health` — проверка живости

### Авторизация и профиль

- `POST /api/auth/register` — регистрация
- `POST /api/auth/login` — вход
- `GET /api/auth/me` — текущий пользователь
- `PUT /api/auth/profile` — обновить профиль

### Грузоперевозки

- `GET /api/shipments` — список (фильтры, пагинация)
- `GET /api/shipments/statistics` — агрегированная статистика
- `GET /api/shipments/available` — пул доступных заказов
- `GET /api/shipments/my-take-requests` — мои запросы (водитель)
- `GET /api/shipments/:id` — по ID
- `POST /api/shipments` — создать (экспедитор)
- `PUT /api/shipments/:id` — обновить (экспедитор)
- `PATCH /api/shipments/:id/status` — обновить статус
- `DELETE /api/shipments/:id` — удалить (экспедитор)
- `POST /api/shipments/:id/publish` / `unpublish` — публикация в пул (экспедитор)

### Запросы на взятие

- `POST /api/shipments/:id/take-requests` — подать запрос (водитель)
- `GET /api/shipments/:id/take-requests` — список (экспедитор)
- `POST /api/shipments/:id/take-requests/:requestId/approve` — одобрить
- `POST /api/shipments/:id/take-requests/:requestId/reject` — отклонить

### Запросы на отмену

- `POST /api/shipments/:id/cancellation-requests` — запросить отмену (водитель)
- `GET /api/cancellations/pending` — ожидающие (экспедитор)
- `POST /api/cancellations/:requestId/approve` / `reject`

### Модерация водителей

- `GET /api/moderation/drivers`
- `POST /api/moderation/drivers/:id/approve` / `reject`

### Отчёты

- `GET /api/reports/export` — экспорт в Excel

---

## Тесты

```bash
cd backend
npm test
```

39 интеграционных тестов (Jest + Supertest), покрытие controllers/middleware/routes.

---

## Структура проекта

```
logistics-visualizer/
├── .gitignore
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .env.example
│   ├── Dockerfile
│   ├── db/
│   │   ├── client.js
│   │   ├── init.sql          # начальная схема и seed
│   │   ├── schema_sync.sql   # инкрементальные миграции
│   │   └── schemaSync.js
│   ├── controllers/
│   ├── middleware/
│   ├── models/dataStore.js
│   ├── routes/
│   ├── __tests__/
│   ├── app.js
│   ├── config.js
│   └── server.js
└── frontend/
    ├── .env.example
    ├── Dockerfile
    ├── nginx.conf
    ├── public/
    └── src/
        ├── components/
        │   ├── Auth/
        │   ├── Charts/
        │   ├── Dashboard/
        │   ├── Driver/
        │   ├── Layout/
        │   ├── Map/
        │   ├── Moderation/
        │   ├── Reports/
        │   └── Shipments/
        ├── context/
        ├── hooks/
        ├── services/
        └── utils/
```

