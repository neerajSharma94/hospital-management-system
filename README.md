# 🏥 Hospital Management System

[![CI](https://github.com/neerajSharma94/hospital-management-system/actions/workflows/ci.yml/badge.svg)](https://github.com/neerajSharma94/hospital-management-system/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-20232A?logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

A full-stack hospital management system for tracking staff, patients and patient vitals, with **role-based access control**. Administrators manage staff accounts. Doctors and nurses register patients, record vitals, and see at a glance which patients need attention.

Built as a TypeScript monorepo: a **React 19 + MUI** dashboard, a **Node.js + Express 5 + MongoDB** REST API, and a shared package for the rules both sides need to agree on.

![Dashboard](docs/screenshots/dashboard.png)

## ✨ Features

**For doctors and nurses**

- 📊 **Dashboard** with patient totals, readings in the last 24 hours, a status breakdown, a "needs attention" list (critical first) and a live feed of recent readings
- 🧑‍⚕️ **Patient registry** with search by name or medical record number (`P-000042`), status filter, sorting and pagination, all kept in the URL so views can be shared
- ❤️ **Vitals tracking** for heart rate, blood pressure, SpO₂ and temperature. Each reading is graded against reference ranges and flagged _Normal_, _Needs attention_ or _Critical_ (always with an icon and a label, never color alone)
- 📈 **Trend charts** per vital, with time ranges (24h / 7d / 30d / all) and dashed reference lines for normal limits
- 🗂️ **Vitals history** showing who recorded each reading, with **CSV export** (formula-injection safe)
- 🧮 Age from date of birth, BMI from height and weight

**For administrators**

- 👥 **Staff management**: create doctors, nurses and hospital admins, search, filter by role, deactivate or reactivate accounts (access is revoked immediately), and reset passwords
- 🔐 Strict role hierarchy: admins manage hospital admins, doctors and nurses; hospital admins manage doctors and nurses; clinical staff can't see staff data and admins can't see patient records

**For everyone**

- 🔑 JWT login with expiry, a change-password dialog, and automatic logout when a session expires
- 🌗 Light and dark themes that follow the system setting, with a toggle
- 📱 Responsive layout with a collapsible navigation drawer, and accessible markup (labelled controls, keyboard-navigable tables)

| Patients                                                                 | Patient chart                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------ |
| ![Patients](docs/screenshots/patients.png)                               | ![Patient detail](docs/screenshots/patient-detail.png) |
| **Dark mode**                                                            | **Staff management**                                   |
| ![Patient detail in dark mode](docs/screenshots/patient-detail-dark.png) | ![Staff](docs/screenshots/staff.png)                   |

## 🧰 Tech stack

| Layer        | Technologies                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| **Web**      | React 19, TypeScript, Vite, MUI 9, MUI X Charts, TanStack Query, React Router, React Hook Form + Zod, notistack          |
| **API**      | Node.js 24, Express 5, TypeScript, MongoDB + Mongoose, Zod validation, JWT + bcrypt, Helmet, rate limiting, Pino logging |
| **API docs** | OpenAPI 3.1 generated from the Zod schemas, served with Swagger UI                                                       |
| **Shared**   | `@hms/shared`: roles, permissions and vital-sign rules used by both apps                                                 |
| **Testing**  | Vitest + Supertest + mongodb-memory-server (API), Vitest + Testing Library + MSW (web), Playwright (end-to-end)          |
| **Tooling**  | npm workspaces, ESLint (typescript-eslint), Prettier, GitHub Actions, Docker + docker compose, nginx                     |

## 🏗️ Architecture

```
hospital-management-system/
├── apps/
│   ├── api/                  # Express REST API
│   │   ├── src/
│   │   │   ├── config/       # Environment validation (fails fast on bad config)
│   │   │   ├── lib/          # Logger, DB, errors, pagination, OpenAPI registry
│   │   │   ├── middleware/   # authenticate, authorize(roles), error handler
│   │   │   ├── modules/      # auth, users, patients, measurements, dashboard
│   │   │   │   └── <module>/ # *.routes.ts → *.service.ts → *.model.ts, plus *.schemas.ts
│   │   │   └── scripts/      # seed (first admin + optional demo data)
│   │   └── tests/            # Integration tests against an in-memory MongoDB
│   └── web/                  # React dashboard
│       ├── src/
│       │   ├── api/          # Axios client, typed endpoints
│       │   ├── auth/         # Auth context, route guards, permissions
│       │   ├── components/   # Layout and shared UI
│       │   ├── features/     # dashboard, patients, staff, auth: one folder per feature
│       │   └── lib/          # Formatting, CSV, chart helpers
│       └── e2e/              # Playwright tests and screenshot capture
├── packages/
│   └── shared/               # Roles, permissions, vital-sign assessment
└── docker-compose.yml        # MongoDB + API + web behind nginx
```

**Design decisions**

- **Validation at the edge, with one source of truth.** Every request body, query and path parameter is parsed with Zod in the route handler; the same schemas generate the OpenAPI document, so the docs can't drift from the code.
- **Authorization is enforced on the server.** The UI hides what a role can't do, but every route checks the role again (`authorize(...)`), and `authenticate` reloads the user on each request so deactivated accounts are locked out immediately.
- **Fast list views.** Each patient keeps a denormalized copy of their latest vitals and status, updated only when a newer reading arrives (back-dated readings don't overwrite it). The list and dashboard never need a query per row.
- **No user enumeration.** A failed login takes the same time and returns the same message whether or not the username exists; only failed attempts count towards the rate limit.
- **Code-split by route.** Each page is its own chunk, and the charting library loads only on the patient chart.

## 🔌 API

Interactive docs are served at **`/api/docs`** (raw spec at `/api/openapi.json`).

| Method          | Endpoint                            | Roles                 | Description                          |
| --------------- | ----------------------------------- | --------------------- | ------------------------------------ |
| `POST`          | `/api/v1/auth/login`                | public                | Log in, receive a JWT                |
| `GET`           | `/api/v1/auth/me`                   | any                   | Current user                         |
| `POST`          | `/api/v1/auth/change-password`      | any                   | Change own password                  |
| `GET`           | `/api/v1/dashboard`                 | any                   | Role-aware overview                  |
| `GET` / `POST`  | `/api/v1/users`                     | admin, hospital admin | List / create staff they can manage  |
| `PATCH`         | `/api/v1/users/:id`                 | admin, hospital admin | Rename, (de)activate, reset password |
| `GET` / `POST`  | `/api/v1/patients`                  | doctor, nurse         | Search, filter, paginate / register  |
| `GET` / `PATCH` | `/api/v1/patients/:id`              | doctor, nurse         | Get / update a patient               |
| `GET` / `POST`  | `/api/v1/patients/:id/measurements` | doctor, nurse         | Vitals history / record vitals       |
| `GET`           | `/health`                           | public                | Liveness and database status         |

Errors use one shape: `{ "error": { "message": "...", "details": [{ "path": "field", "message": "..." }] } }`.

## 🚀 Getting started

### With Docker (quickest)

```bash
docker compose up --build
docker compose exec api node apps/api/dist/scripts/seed.js --demo
```

Open http://localhost:8080.

### Local development

Requirements: Node.js 24+ and MongoDB (or `docker run -d -p 27017:27017 mongo:8`).

```bash
npm install                      # installs all workspaces and builds @hms/shared
cp apps/api/.env.example apps/api/.env
npm run seed:demo                # first admin + demo staff, patients and two weeks of vitals
npm run dev                      # API on :8000, web on :5173 (proxied to the API)
```

### Demo accounts

| Role           | Username      | Password                                   |
| -------------- | ------------- | ------------------------------------------ |
| Admin          | `admin`       | `Admin@12345` (from `SEED_ADMIN_PASSWORD`) |
| Hospital admin | `hadmin`      | `Demo@12345`                               |
| Doctor         | `dr.rao`      | `Demo@12345`                               |
| Nurse          | `nurse.anita` | `Demo@12345`                               |

The demo data is fictional. Vital-sign thresholds are simplified display hints, not clinical guidance.

## 🧪 Testing and quality

```bash
npm test             # unit + integration tests for every workspace
npm run test:e2e     # Playwright against a running API with demo data
npm run lint         # ESLint
npm run typecheck    # TypeScript (strict)
npm run format:check # Prettier
```

- **API**: integration tests exercise each endpoint over HTTP against an in-memory MongoDB, covering auth, the role matrix, validation, pagination and search, status tracking, and error handling
- **Web**: component tests with Testing Library and MSW (login flow, route guards, patient list), plus unit tests for formatting, CSV and chart helpers
- **End-to-end**: Playwright drives real user journeys (registering a patient and recording vitals, filtering, staff onboarding and deactivation, role-based 403s)
- **CI** runs formatting, lint, typecheck, unit tests and build, then the Playwright suite against a real MongoDB, then builds the Docker images

## 📜 History

This project began as two separate repositories (`assignment_frontend` and `assignment_backend`), a JavaScript MERN app. Both histories are preserved here under `apps/web` and `apps/api`. Version 2 rewrote it in TypeScript with the architecture, features and tests described above.

## 📄 License

[MIT](LICENSE) © Neeraj Sharma
