# devops-kt3

Учебный проект по дисциплине DevOps: Node.js-приложение с полным CI/CD пайплайном в GitHub Actions.

## Приложение

Express-приложение с двумя маршрутами:

| Маршрут | Ответ |
| --- | --- |
| `GET /` | строка `KT3 App` |
| `GET /health` | JSON `{"status":"ok"}` |

## Стек

- Node.js 20
- Express 5
- Jest + Supertest
- ESLint 9 (flat config)
- Docker
- GitHub Actions, GHCR

## Лицензия

Учебный проект.
