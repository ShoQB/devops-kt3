# devops-kt3

[![CI/CD Pipeline](https://github.com/ShoQB/devops-kt3/actions/workflows/ci-cd.yml/badge.svg?branch=main)](https://github.com/ShoQB/devops-kt3/actions/workflows/ci-cd.yml)

Учебный проект по дисциплине DevOps (КТ №3): Node.js-приложение с полным CI/CD пайплайном в GitHub Actions.

- **Репозиторий:** <https://github.com/ShoQB/devops-kt3>
- **Container Registry:** `ghcr.io/shoqb/devops-kt3`

## Приложение

Express-приложение с двумя маршрутами:

| Маршрут | Ответ | Content-Type |
| --- | --- | --- |
| `GET /` | `KT3 App` | `text/html; charset=utf-8` |
| `GET /health` | `{"status":"ok"}` | `application/json; charset=utf-8` |

## Стек

- Node.js 20
- Express 5
- Jest + Supertest
- ESLint 9 (flat config)
- Docker (`node:20-alpine`, запуск от пользователя `node`)
- GitHub Actions, GitHub Container Registry (GHCR)

## Структура проекта

```text
.
├── .github/
│   └── workflows/
│       └── ci-cd.yml        # CI/CD пайплайн из трёх job
├── src/
│   └── app.js               # Express-приложение и маршруты
├── tests/
│   └── app.test.js          # два юнит-теста (Jest + Supertest)
├── Dockerfile               # production-образ
├── .dockerignore
├── eslint.config.js         # flat-конфигурация ESLint
├── server.js                # точка входа HTTP-сервера
├── package.json
└── package-lock.json
```

## Локальный запуск

Требуется Node.js 20+.

```bash
npm ci
npm start
```

Приложение будет доступно на <http://localhost:3000>:

```bash
curl http://localhost:3000/
# KT3 App

curl http://localhost:3000/health
# {"status":"ok"}
```

### Проверки

```bash
npm run lint   # ESLint
npm test       # Jest: 2 теста
```

## Docker

```bash
docker build -t devops-kt3:local .
docker run -d --name devops-kt3 -p 3000:3000 devops-kt3:local

curl http://localhost:3000/
curl http://localhost:3000/health

docker rm -f devops-kt3
```

Образ основан на `node:20-alpine`, зависимости для production устанавливаются через `npm ci --omit=dev`, контейнер запускается от непривилегированного пользователя `node`.

## CI/CD пайплайн

Файл: [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)

**Триггеры:** `push` и `pull_request` в ветки `main` и `develop`.

| Job | `needs` | Условие | Что делает |
| --- | --- | --- | --- |
| `lint` | — | всегда | `actions/checkout@v4`, Node.js 20 (`actions/setup-node@v4`, кэш npm), `npm ci`, `npm run lint` |
| `test` | `lint` | после успешного `lint` | сервисный контейнер `postgres:16-alpine` с health check, Node.js 20, `npm ci`, `npm test` с переменными окружения `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` |
| `build-and-push` | `test` | только `push` в `main` | логин в `ghcr.io` через `docker/login-action@v3`, сборка и публикация образа через `docker/build-push-action@v6` с тегами `latest` и `<github.sha>` |

Сервис PostgreSQL в job `test`:

- образ `postgres:16-alpine`;
- база `kt3db`, пользователь `kt3`, пароль `kt3password` (только для тестового окружения);
- health check: `pg_isready -U kt3 -d kt3db` (интервал 10 с, таймаут 5 с, 5 попыток).

Публикуемые образы:

- `ghcr.io/shoqb/devops-kt3:latest`
- `ghcr.io/shoqb/devops-kt3:<полный SHA коммита>`

## Ветвление и защита `main`

- `main` — стабильная ветка, изменения попадают только через Pull Request.
- `develop` — ветка интеграции.
- `feature/kt3` — ветка разработки, вливается в `develop` через Pull Request.

Для `main` настроено Branch protection rule:

- требуется Pull Request перед слиянием;
- обязательные status checks: `lint` и `test`;
- ветка должна быть актуальной относительно `main` (`Require branches to be up to date`);
- force push и удаление ветки запрещены.

## Результаты проверки

### 1. PR `feature/kt3` → `develop`

- PR: <https://github.com/ShoQB/devops-kt3/pull/1>
- Запуск: <https://github.com/ShoQB/devops-kt3/actions/runs/51228889932> (`pull_request`)
- Результат: `lint` — успешно (17 с), `test` — успешно (33 с), `build-and-push` — пропущен.

![PR #1: checks](screenshots/01-pr1-checks.png)

![PR #1: Actions run](screenshots/02-pr1-run.png)

После merge в `develop` push также запустил `lint` и `test` (успешно), `build-and-push` пропущен: [run 51229402167](https://github.com/ShoQB/devops-kt3/actions/runs/51229402167).

### 2. PR `develop` → `main` и публикация образа

- PR: <https://github.com/ShoQB/devops-kt3/pull/2>
- PR-запуск: <https://github.com/ShoQB/devops-kt3/actions/runs/51229468154> — `lint` и `test` успешно, `build-and-push` пропущен.
- Push в `main` после merge (`de3d2d9776ef29172be1ab27838b32c14f9b6025`): <https://github.com/ShoQB/devops-kt3/actions/runs/51229686440>
- Результат: `lint` — 13 с, `test` — 37 с, `build-and-push` — 1 мин 20 с, все job успешны.

![PR #2: checks](screenshots/03-pr2-checks.png)

![Push в main: все три job успешны](screenshots/04-main-push-success.png)

Опубликованный образ: <https://github.com/ShoQB/devops-kt3/pkgs/container/devops-kt3>

- `ghcr.io/shoqb/devops-kt3:latest`
- `ghcr.io/shoqb/devops-kt3:de3d2d9776ef29172be1ab27838b32c14f9b6025`

Пакет публичный, теги `latest` и SHA подтверждены на странице Packages и через `docker manifest inspect`.

![Пакет в GHCR](screenshots/05-ghcr-package.png)

```bash
docker pull ghcr.io/shoqb/devops-kt3:latest
docker run --rm -p 3000:3000 ghcr.io/shoqb/devops-kt3:latest
```

### 3. Намеренно сломанный тест

В PR #3 (<https://github.com/ShoQB/devops-kt3/pull/3>) в тесте `GET /` ожидаемый статус был изменён с `200` на `500`.

- Запуск: <https://github.com/ShoQB/devops-kt3/actions/runs/51230326658> (`pull_request`)
- `lint` — успешно (12 с).
- `test` — ошибка: `Expected: 500`, `Received: 200` (35 с).
- `build-and-push` — **не запускался** (skipped), так как зависит от `test` через `needs`.

![Упавший пайплайн: test failed, build-and-push skipped](screenshots/06-broken-test-failed-run.png)

![PR #3: lint pass, test fail, build-and-push skipped](screenshots/07-broken-test-pr-checks.png)

После снятия скриншотов тест исправлен обратно на `200`, а в PR добавлены этот отчёт и скриншоты.
