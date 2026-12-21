# Habit Tracker (full stack)

[![CI](https://github.com/DEVcatropa/habit-tracker-fullstack/actions/workflows/ci.yml/badge.svg)](https://github.com/DEVcatropa/habit-tracker-fullstack/actions/workflows/ci.yml)
[![Coverage](https://codecov.io/gh/DEVcatropa/habit-tracker-fullstack/branch/main/graph/badge.svg)](https://codecov.io/gh/DEVcatropa/habit-tracker-fullstack)

A small full-stack app to track daily habits: create an account, add habits, tick them off day by day and watch your streak grow.

**React** front end · **Node.js / Express** REST API · **JWT** login · **SQLite** through **Prisma** · tests with **Vitest + Supertest**

![Habit Tracker on desktop](docs/screenshot-desktop.png)

## Features

- Sign up and log in with email and password (passwords hashed with bcrypt, sessions as JWT bearer tokens).
- Add and delete habits; each user only sees and changes their own.
- A 7-day grid: click a day to mark or unmark it.
- Current streak per habit and a "done today" progress bar.
- Responsive layout, keyboard friendly, respects `prefers-reduced-motion`.

<img src="docs/screenshot-mobile.jpg" alt="Habit Tracker on a phone" width="300">

## Stack

| Layer    | Tech |
|----------|------|
| Frontend | React 19, Vite, plain CSS |
| API      | Node.js, Express 5, jsonwebtoken, bcryptjs |
| Database | SQLite with Prisma ORM |
| Tests    | Vitest, Supertest |

## Project structure

```
client/   React app (Vite). In dev, /api is proxied to the server.
server/   Express API, Prisma schema and tests.
  prisma/schema.prisma   User, Habit, CheckIn models
  src/app.js             routes + JWT middleware
  src/streak.js          streak calculation
  test/api.test.js       API and streak tests
```

## Run it locally

Requires Node.js 20.12 or newer.

```bash
# 1. API
cd server
npm install
cp .env.example .env        # on Windows PowerShell: Copy-Item .env.example .env
npx prisma db push          # creates the SQLite database
npm run dev                 # http://localhost:3001

# 2. Front end (in a second terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

Open http://localhost:5173 and create an account.

## Tests

```bash
cd server
npm test
```

The tests use a separate SQLite file (`test.db`) and cover sign-up/login, validation, protected routes, the habit CRUD flow, that a user cannot touch another user's habits, and the streak logic.

To print a coverage summary and generate an LCOV report:

```bash
npm run test:coverage
```

The report is written to `server/coverage/lcov.info` and uploaded by GitHub Actions. Coverage currently focuses on the API and streak logic.

## API

All habit routes need `Authorization: Bearer <token>`.

| Method | Route | Body | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | `{ email, password }` | Create account, returns `{ token, email }` |
| POST | `/api/auth/login` | `{ email, password }` | Log in, returns `{ token, email }` |
| GET | `/api/habits?today=YYYY-MM-DD` | | List habits with check-in days and streak |
| POST | `/api/habits` | `{ name }` | Create a habit |
| DELETE | `/api/habits/:id` | | Delete a habit |
| POST | `/api/habits/:id/toggle` | `{ day: "YYYY-MM-DD" }` | Mark / unmark a day |

## Em português

Um app full stack pequeno para acompanhar hábitos diários: você cria uma conta, cadastra hábitos, marca cada dia feito e acompanha a sequência (streak).

- **Front-end:** React + Vite
- **API:** Node.js + Express, com login via JWT e senha criptografada com bcrypt
- **Banco:** SQLite com Prisma
- **Testes:** Vitest + Supertest

Para rodar, siga a seção **Run it locally** acima (dois terminais: `server` e `client`).
O badge de CI mostra o resultado dos testes e do build; o badge de cobertura aponta para o relatório do Codecov. Para gerar o relatório localmente, rode `cd server && npm run test:coverage`.

---

Made by **Alexander Catropa** · [github.com/devcatropa](https://github.com/devcatropa) · MIT License
