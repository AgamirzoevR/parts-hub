# PartsHub — интернет-магазин запчастей для телефонов

[![hexlet-check](https://github.com/AgamirzoevR/ai-for-developers-project-386/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/AgamirzoevR/ai-for-developers-project-386/actions)

Учебный проект Хекслета: https://ru.hexlet.io/programs/ai-for-developers

Демо-магазин запчастей для мобильных телефонов: дисплеи, материнские платы, разъёмы, аккумуляторы, камеры и инструменты.

- каталог с поиском (включая кириллицу), фильтром по категориям и сортировкой по цене;
- карточка товара с характеристиками и остатком на складе;
- корзина, которая сохраняется в `localStorage`;
- оформление заказа с валидацией на клиенте и сервере, списанием остатка в транзакции;
- подтверждение заказа и история заказов браузера;
- каталог и заказы хранятся в PostgreSQL и переживают перезапуск сервера.

## Стек

- **Frontend**: React 19, TypeScript, React Router, Vite, Vitest + Testing Library
- **Backend**: Go 1.25, только `net/http` и `pgx` для PostgreSQL
- **База данных**: PostgreSQL 18 (подойдёт 14+), схема создаётся автоматически при старте

```
backend/     Go API: каталог, категории, заказы, миграции и сиды
frontend/    React SPA на TypeScript
.github/     CI проверки Хекслета (не изменять)
```

## Установка

Нужны Go 1.25+, Node.js 20+ и PostgreSQL.

**1. База данных.** Проще всего через Docker:

```bash
docker compose up -d postgres
```

Без Docker создайте базу в своём PostgreSQL:

```bash
createdb partshub
# для интеграционных тестов бэкенда
createdb partshub_test
```

**2. Переменные окружения.** Бэкенд читает `DATABASE_URL` (по умолчанию
`postgres://postgres:postgres@localhost:5432/partshub?sslmode=disable`) и `PORT`
(по умолчанию `8080`). Пример лежит в `backend/.env.example`.

**3. Запуск.** Бэкенд при старте применяет `backend/schema.sql` и заполняет каталог,
если таблица товаров пуста:

```bash
cd backend
go run .
```

```bash
cd frontend
npm install
npm run dev
```

Откройте http://localhost:5173 — Vite проксирует `/api` на `localhost:8080`.

## Тесты

```bash
# юнит- и HTTP-тесты бэкенда (база не нужна)
cd backend
go test ./...

# тесты фронтенда
cd ../frontend
npm test
```

Интеграционные тесты бэкенда работают с настоящим PostgreSQL и включаются
переменной `TEST_DATABASE_URL`. **Используйте отдельную базу**: тесты очищают таблицы.

```bash
cd backend
TEST_DATABASE_URL="postgres://postgres:postgres@localhost:5432/partshub_test?sslmode=disable" \
  go test ./... -cover
```

Фронтенд:

```bash
cd frontend
npm test               # 90+ тестов: компоненты, страницы, корзина, API, валидация
npm run test:coverage
npm run build          # проверка типов (tsc) + production-сборка
```

## API

| Метод | Путь | Описание |
| --- | --- | --- |
| GET | `/api/health` | проверка API и соединения с базой |
| GET | `/api/categories` | категории с количеством товаров |
| GET | `/api/products?category=&q=&sort=` | каталог (`sort`: `price_asc`, `price_desc`, `name`) |
| GET | `/api/products/{id}` | карточка товара |
| POST | `/api/orders` | создание заказа |
| GET | `/api/orders/{id}` | заказ по номеру (регистр не важен) |

Пример заказа:

```bash
curl -X POST http://localhost:8080/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "customer": {"name": "Иван", "phone": "+7 900 123-45-67", "address": "Москва, ул. Ленина, 1"},
    "items": [{"productId": 1, "quantity": 2}]
  }'
```

Суммы считаются на сервере по актуальным ценам: цены и количества из запроса не
принимаются на веру. Заказ создаётся в одной транзакции с блокировкой строк товаров,
поэтому остаток нельзя продать дважды. Доставка — 350 ₽, бесплатно от 5 000 ₽.

## Использование

1. Выберите категорию или найдите деталь по модели телефона в поиске.
2. Откройте карточку товара, укажите количество и добавьте его в корзину.
3. В корзине проверьте состав и сумму, затем нажмите «Оформить заказ».
4. Заполните имя, телефон и адрес — заказ сохранится в PostgreSQL, остаток уменьшится.
5. Номер заказа сохранится в браузере, его можно открыть в разделе «Заказы» или по прямой ссылке.

---

<details>
<summary>Автоматические тесты Хекслета</summary>

Тесты запускаются на каждый коммит. За запуск отвечает файл `.github/workflows/hexlet-check.yml` — не удаляйте и не переименовывайте ни его, ни репозиторий.

</details>

## О Хекслете

[Хекслет](https://ru.hexlet.io/) — школа программирования: авторские программы обучения с практикой, поддержкой наставников и реальными проектами, которые остаются в резюме. Этот репозиторий — один из таких проектов.
