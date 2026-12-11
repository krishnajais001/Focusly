# Product Requirements Document (PRD)
## Task Management REST API: MVP (v1.0)

| Field | Value |
|---|---|
| **Document status** | Focusly v1.0 |
| **Project ref** | Development Task #001 |
| **Product type** | Backend REST API + basic React frontend |
| **Stack** | Node.js, Express.js, MongoDB, Mongoose, React |
| **Long-term intent** | Real product to be grown after MVP |

---

## 1. Overview

### 1.1 Problem Statement
People manage daily work across scattered notes, chats, and memory. They need one simple place to record tasks, see what matters most, and find things quickly. This product provides a secure, per-user task manager exposed through a clean REST API, so a web client now and mobile or third-party clients later can use the same backend.

### 1.2 Product Goal
Deliver a secure, well-structured, well-documented backend that lets an authenticated user create, view, update, delete, filter, and search **their own** tasks, plus a minimal React UI that exercises every endpoint.

### 1.3 Goals (MVP)
- G1: Users can register and log in securely (JWT).
- G2: Users can fully manage their own tasks (CRUD).
- G3: Users can narrow their list by status and priority, and search by title.
- G4: The API is consistent: validated input, uniform errors, correct HTTP status codes.
- G5: The codebase is structured so post-MVP features can be added without rewrites.

### 1.4 Non-Goals (explicitly out of MVP)
- Refresh tokens, logout/token revocation, password reset, email verification
- Roles/permissions (admin), team or shared tasks
- Subtasks, tags/labels, attachments, comments, reminders/notifications
- Recurring tasks, calendar views, drag-and-drop boards
- Social login (OAuth), 2FA
- Mobile app, offline mode, real-time sync

---

## 2. Users and Personas

| Persona | Description | Primary need |
|---|---|---|
| **Individual user (primary)** | Student or professional tracking personal daily tasks | Quickly add tasks, see what is pending and urgent, find a task by name |
| **Developer / API consumer (secondary)** | Developer or tester integrating with the API (including via Postman) | Predictable endpoints, clear docs, consistent error format |

### 2.1 User Stories

**Authentication**
- US-1: As a new user, I can register with name, email, and password so I get my own account.
- US-2: As a registered user, I can log in and receive a token so I can access my tasks.
- US-3: As a user, I cannot access any task endpoint without a valid token.

**Task management**
- US-4: As a user, I can create a task with a title and optional details.
- US-5: As a user, I can view all my tasks.
- US-6: As a user, I can open a single task by ID.
- US-7: As a user, I can edit any field of my task (including marking it completed).
- US-8: As a user, I can delete a task I no longer need.
- US-9: As a user, I can filter my tasks by status and/or priority.
- US-10: As a user, I can search my tasks by title.
- US-11: As a user, I can **never** see or modify another user's tasks.

---

## 3. MVP Scope

| # | Feature | In MVP | Priority |
|---|---|---|---|
| 1 | User registration | Yes | P0 |
| 2 | User login (JWT) | Yes | P0 |
| 3 | Auth-protected routes + current-user endpoint | Yes | P0 |
| 4 | Create task | Yes | P0 |
| 5 | Get all tasks | Yes | P0 |
| 6 | Get single task | Yes | P0 |
| 7 | Update task | Yes | P0 |
| 8 | Delete task | Yes | P0 |
| 9 | Filter by status / priority | Yes | P1 |
| 10 | Search by title | Yes | P1 |
| 11 | Pagination and sorting on list endpoint | Yes (small addition) | P1 |
| 12 | Request validation | Yes | P0 |
| 13 | Centralized error handling | Yes | P0 |
| 14 | React frontend (login, register, task dashboard) | Yes | P1 |
| 15 | README + API docs + Postman collection | Yes | P0 |

> **Scope note: pagination/sorting.** These were not in the original brief, but I recommend including them because a "Get All Tasks" endpoint with no limit will not hold up in a real product, and adding pagination later changes the response shape for every client. It is cheap now and breaking later.

---

## 4. Functional Requirements

### 4.1 Authentication

| ID | Requirement |
|---|---|
| FR-A1 | A user can register with `name`, `email`, `password`. |
| FR-A2 | Email must be unique (case-insensitive); duplicate registration returns `409`. |
| FR-A3 | Passwords must be at least 8 characters and are stored **only as a bcrypt hash**. |
| FR-A4 | A user can log in with `email` and `password`; success returns a signed JWT and basic user info. |
| FR-A5 | Failed login returns a generic `401 Invalid email or password` (never reveal which was wrong). |
| FR-A6 | All `/api/tasks` routes require `Authorization: Bearer <token>`. |
| FR-A7 | Missing, malformed, invalid, or expired tokens return `401`. |
| FR-A8 | `GET /api/auth/me` returns the current user's profile. |
| FR-A9 | Password hash is never returned in any API response. |
| FR-A10 | JWT payload contains the user ID; token lifetime is configurable via env (default 24h). |

### 4.2 Task Management

| ID | Requirement |
|---|---|
| FR-T1 | **Create:** authenticated user creates a task; `user` field is set from the token, never from the request body. |
| FR-T2 | **Get all:** returns only the requesting user's tasks, with pagination metadata. |
| FR-T3 | **Get one:** returns the task if it exists **and** belongs to the user; otherwise `404`. |
| FR-T4 | **Update:** partial update (PATCH) of allowed fields on the user's own task. |
| FR-T5 | **Delete:** removes the user's own task. |
| FR-T6 | **Filter:** `status` and `priority` query params, combinable with each other and with search. |
| FR-T7 | **Search:** `search` query param matches task titles, case-insensitive, partial match. |
| FR-T8 | **Pagination:** `page` (default 1) and `limit` (default 10, max 50). |
| FR-T9 | **Sorting:** `sort` param (default `-createdAt`); allowed: `createdAt`, `dueDate`, `priority`, `title`. |
| FR-T10 | Accessing another user's task returns `404` (not `403`), so task IDs are not leaked. |

---

## 5. Data Models

### 5.1 User

| Field | Type | Rules |
|---|---|---|
| `_id` | ObjectId | auto |
| `name` | String | required, trimmed, 2 to 50 chars |
| `email` | String | required, unique, lowercase, valid email format |
| `password` | String | required, min 8 chars, **hashed**, `select: false` |
| `createdAt` / `updatedAt` | Date | auto (timestamps) |

### 5.2 Task

| Field | Type | Rules |
|---|---|---|
| `_id` | ObjectId | auto |
| `title` | String | **required**, trimmed, 3 to 100 chars |
| `description` | String | optional, trimmed, max 500 chars, default `""` |
| `status` | String (enum) | `pending` \| `in-progress` \| `completed`; default `pending` |
| `priority` | String (enum) | `low` \| `medium` \| `high`; default `medium` |
| `dueDate` | Date | optional; must be a valid date |
| `user` | ObjectId (ref: User) | **required**, set server-side, indexed |
| `createdAt` / `updatedAt` | Date | auto (timestamps) |

**Indexes**
- `{ user: 1, createdAt: -1 }`: default list query
- `{ user: 1, status: 1, priority: 1 }`: filter queries
- Title search uses an escaped, case-insensitive regex in MVP (fine at small scale). **Post-MVP:** move to a MongoDB text index or Atlas Search when data grows.

---

## 6. API Specification

**Base URL:** `/api`  **Format:** JSON

### 6.1 Endpoints

| Method | Endpoint | Auth | Description | Success |
|---|---|---|---|---|
| POST | `/auth/register` | No | Create account | `201` |
| POST | `/auth/login` | No | Log in, get JWT | `200` |
| GET | `/auth/me` | Yes | Current user profile | `200` |
| POST | `/tasks` | Yes | Create task | `201` |
| GET | `/tasks` | Yes | List tasks (filter/search/paginate/sort) | `200` |
| GET | `/tasks/:id` | Yes | Get one task | `200` |
| PATCH | `/tasks/:id` | Yes | Update task (partial) | `200` |
| DELETE | `/tasks/:id` | Yes | Delete task | `200` (with message) |
| GET | `/health` | No | Service health check | `200` |

> **Design decision: PATCH instead of PUT.** The brief says "modify existing task details." Users usually change one field (e.g., mark complete). PATCH supports partial updates and avoids forcing the client to resend the whole object. If you prefer PUT for the assignment, support both with the same handler.

### 6.2 Query Parameters: `GET /api/tasks`

| Param | Example | Behavior |
|---|---|---|
| `status` | `?status=pending` | Exact match on enum |
| `priority` | `?priority=high` | Exact match on enum |
| `search` | `?search=report` | Case-insensitive partial match on title |
| `page` | `?page=2` | Default `1` |
| `limit` | `?limit=20` | Default `10`, max `50` |
| `sort` | `?sort=-dueDate` | Prefix `-` for descending |

Example: `GET /api/tasks?status=pending&priority=high&search=report&page=1&limit=10`

### 6.3 Example Payloads

**Register: `POST /api/auth/register`**
```json
{ "name": "Asha Verma", "email": "asha@example.com", "password": "StrongPass123" }
```
Response `201`:
```json
{
  "success": true,
  "data": {
    "user": { "id": "665f...", "name": "Asha Verma", "email": "asha@example.com" },
    "token": "<jwt>"
  }
}
```

**Create task: `POST /api/tasks`**
```json
{
  "title": "Prepare weekly report",
  "description": "Include sales numbers",
  "status": "pending",
  "priority": "high",
  "dueDate": "2026-12-20"
}
```
Response `201`:
```json
{
  "success": true,
  "data": {
    "_id": "666a...",
    "title": "Prepare weekly report",
    "description": "Include sales numbers",
    "status": "pending",
    "priority": "high",
    "dueDate": "2026-12-20T00:00:00.000Z",
    "user": "665f...",
    "createdAt": "2026-12-12T10:00:00.000Z",
    "updatedAt": "2026-12-12T10:00:00.000Z"
  }
}
```

**List tasks: `GET /api/tasks` response `200`**
```json
{
  "success": true,
  "count": 2,
  "pagination": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 },
  "data": [ { "_id": "...", "title": "..." } ]
}
```

### 6.4 Standard Error Format
All errors, from any source, use this shape:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "title", "message": "Title must be at least 3 characters" }
  ]
}
```
`errors` is present only for validation errors. Stack traces appear only when `NODE_ENV=development`.

### 6.5 HTTP Status Code Rules

| Code | When |
|---|---|
| `200 OK` | Successful read, update, delete, login |
| `201 Created` | Successful register or task creation |
| `400 Bad Request` | Validation failure, malformed JSON, invalid ObjectId |
| `401 Unauthorized` | Missing/invalid/expired token, wrong credentials |
| `404 Not Found` | Task not found **or not owned by user**; unknown route |
| `409 Conflict` | Email already registered |
| `429 Too Many Requests` | Rate limit exceeded (auth routes) |
| `500 Internal Server Error` | Unhandled server error (generic message to client) |

---

## 7. Validation and Error Handling

### 7.1 Validation (use Joi or express-validator, kept in a dedicated middleware layer)
- **Register:** `name` (2-50), `email` (valid), `password` (min 8, at least one letter and one number).
- **Login:** `email` and `password` required.
- **Create task:** `title` required; enums enforced for `status`/`priority`; `dueDate` must be a valid date; unknown fields stripped.
- **Update task:** at least one valid field required; same rules as create; `user` field can never be changed.
- **Params:** `:id` must be a valid MongoDB ObjectId (else `400`).
- **Query:** `page`/`limit` must be positive integers; `status`/`priority` must be valid enum values; `sort` must be in the allowed list.

### 7.2 Centralized Error Handling
- A custom `AppError` class (`message`, `statusCode`).
- An `asyncHandler` wrapper so controllers don't need try/catch.
- A single error middleware at the end of the chain that maps these to the standard format:
  - Mongoose `ValidationError` to `400`
  - Mongoose `CastError` (bad ID) to `400`
  - Mongo duplicate key `11000` to `409`
  - `JsonWebTokenError` / `TokenExpiredError` to `401`
  - Anything else to `500` with a generic message (logged server-side)
- A `404` catch-all middleware for unknown routes.

---

## 8. Non-Functional Requirements

| Area | Requirement |
|---|---|
| **Security** | bcrypt (cost 10-12); JWT secret in env; `helmet`; CORS restricted to configured frontend origin; rate limiting on `/auth/*`; input sanitization against NoSQL injection (e.g., `express-mongo-sanitize`); never log passwords or tokens |
| **Performance** | List endpoint p95 under 300 ms at 10k tasks per user (with indexes); max page size 50 |
| **Reliability** | Graceful handling of DB connection failure at startup; `/health` endpoint |
| **Config** | All secrets and settings in `.env`; commit `.env.example` only |
| **Maintainability** | Layered structure (routes, controllers, services, models); consistent naming; ESLint + Prettier |
| **Documentation** | README with setup + full API docs; exported Postman collection |
| **Portability** | Works with local MongoDB or MongoDB Atlas via `MONGO_URI` |

---

## 9. Technical Design

### 9.1 Architecture
```
React SPA  --HTTPS/JSON-->  Express API  --Mongoose-->  MongoDB
                              |-- middleware: auth, validate, rateLimit, errorHandler
                              |-- routes -> controllers -> services -> models
```

### 9.2 Suggested Folder Structure
```
task-manager/
├── backend/
│   ├── src/
│   │   ├── config/          # db.js, env.js
│   │   ├── models/          # User.js, Task.js
│   │   ├── controllers/     # auth.controller.js, task.controller.js
│   │   ├── services/        # auth.service.js, task.service.js
│   │   ├── routes/          # auth.routes.js, task.routes.js, index.js
│   │   ├── middleware/      # auth.js, validate.js, errorHandler.js, notFound.js
│   │   ├── validators/      # auth.validator.js, task.validator.js
│   │   ├── utils/           # AppError.js, asyncHandler.js
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   └── src/
│       ├── api/             # axios instance + interceptors
│       ├── context/         # AuthContext
│       ├── pages/           # Login, Register, Dashboard
│       ├── components/      # TaskList, TaskItem, TaskForm, FilterBar, SearchBox, ProtectedRoute
│       └── App.jsx
├── postman/                 # exported collection + environment
└── README.md
```

### 9.3 Environment Variables
```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/task_manager
JWT_SECRET=<long-random-string>
JWT_EXPIRES_IN=24h
CLIENT_URL=http://localhost:5173
```

### 9.4 Recommended Libraries
`express`, `mongoose`, `bcryptjs`, `jsonwebtoken`, `joi` (or `express-validator`), `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `morgan`, `dotenv`; dev: `nodemon`, `jest` + `supertest` (recommended), `eslint`.

---

## 10. Frontend Requirements (Basic React)

The frontend exists to prove the API works end to end. It should be simple and functional, not polished.

| Screen | Requirements |
|---|---|
| **Register** | Name, email, password form; show validation/API errors; redirect to dashboard on success |
| **Login** | Email, password; store token; redirect to dashboard |
| **Dashboard (protected)** | Task list with title, status, priority, due date; **Add** task form; **Edit** (inline or modal); **Delete** with confirm; **Status filter** + **Priority filter**; **Search box** (debounced ~300 ms); pagination controls; **Logout** button (clears token locally) |

**Frontend rules**
- Protected route wrapper redirects unauthenticated users to Login.
- An axios interceptor attaches the token; on any `401`, clear the token and redirect to Login.
- Show loading, empty ("No tasks yet"), and error states.
- **Token storage:** `localStorage` for MVP simplicity. This is vulnerable to XSS. **Post-MVP:** move to httpOnly cookie + refresh token flow.

---

## 11. Testing Plan

### 11.1 Postman (required)
Create a collection with an environment variable `{{token}}` set automatically by a test script on the Login request. Cover at minimum:

| Area | Cases |
|---|---|
| Register | success; duplicate email (409); invalid email/short password (400) |
| Login | success; wrong password (401); unknown email (401) |
| Auth guard | no token (401); invalid token (401); expired token (401) |
| Create | success (201); missing title (400); invalid status/priority (400) |
| Get all | default; filter by status; filter by priority; both; search; pagination; empty result |
| Get one | success; invalid ID format (400); non-existent ID (404); **another user's task (404)** |
| Update | partial update (200); invalid enum (400); other user's task (404) |
| Delete | success; already deleted (404); other user's task (404) |

### 11.2 Recommended extras
- Automated API tests with Jest + Supertest for auth and task-ownership rules (the highest-risk logic).
- Manual end-to-end pass of every frontend flow.

---

## 12. Acceptance Criteria (Definition of Done)

- [ ] All endpoints in section 6.1 work and return the specified status codes
- [ ] A user can never read, update, or delete another user's task (verified by test)
- [ ] Passwords are hashed; no password or hash appears in any response
- [ ] Every invalid input returns a `400` in the standard error format
- [ ] No unhandled promise rejections or leaked stack traces in production mode
- [ ] Filter, search, and pagination work together in a single request
- [ ] Frontend supports register, login, create, edit, delete, filter, search, logout
- [ ] Postman collection exported and passes all cases in section 11.1
- [ ] README includes setup steps, env vars, run commands, and full API docs
- [ ] `.env` is not committed; `.env.example` is

---

## 13. Milestones (suggested, ~2 weeks)

| Phase | Deliverable | Est. |
|---|---|---|
| 1. Setup | Repo, folder structure, Express app, DB connection, env config, error handling skeleton | 1 day |
| 2. Auth | User model, register/login, JWT middleware, `/auth/me` | 2 days |
| 3. Tasks | Task model, CRUD, ownership enforcement | 2 days |
| 4. Query features | Filter, search, pagination, sorting | 1 day |
| 5. Validation and hardening | Validators, helmet, rate limit, sanitize, final error mapping | 1 day |
| 6. Testing | Postman collection + optional Jest/Supertest | 1-2 days |
| 7. Frontend | Auth pages, dashboard, filters, search | 3 days |
| 8. Docs | README, API docs, final QA | 1 day |

---

## 14. Success Metrics (MVP)
- 100% of listed endpoints pass Postman test cases
- 0 cross-user data access in ownership tests
- New developer can run the project locally from README alone in under 15 minutes
- Task create-to-list round trip feels instant in the UI (under 500 ms on local/dev DB)

---

## 15. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Missing ownership checks | Data leak between users | Always query by `{ _id, user: req.user.id }`; add tests |
| JWT stored in localStorage | XSS token theft | Accept for MVP; sanitize inputs; move to httpOnly cookies post-MVP |
| Regex search slow at scale | Slow list endpoint | Index on `user`; migrate to text/Atlas Search later |
| No refresh/revocation | Stolen token valid until expiry | Short-ish expiry (24h); add refresh tokens in v1.1 |
| Scope creep before MVP ships | Delay | Hold non-goals (section 1.4) strictly |

---

## 16. Post-MVP Roadmap (for planning, not in scope now)

| Version | Candidate features |
|---|---|
| **v1.1** | Refresh tokens + logout, password reset, email verification, bulk delete/complete |
| **v1.2** | Tags/categories, subtasks, due-date reminders, overdue indicator |
| **v1.3** | Task statistics/dashboard, MongoDB text search, saved filters |
| **v2.0** | Shared/team tasks, roles, activity log, notifications, mobile client, OAuth login |

---

## 17. Assumptions and Open Questions

**Assumptions made in this draft (please confirm or correct):**
1. Tasks are private to each user (no sharing in MVP).
2. Registration is open to anyone, with no email verification in MVP.
3. Hard delete is acceptable (no soft delete / trash in MVP).
4. Timestamps are stored in UTC.
5. The frontend is a simple SPA (Vite + React); no TypeScript or UI framework mandated.

**Open questions:**
1. Should the frontend use a UI library (Tailwind, MUI) or plain CSS?
2. Do you want TypeScript for the backend from the start? It is easier to add now than to migrate later for a growing product.
3. Where will this be deployed (Render, Railway, AWS, local only)? This affects CORS and env setup.
4. Should `completed` tasks record a `completedAt` timestamp? It is useful later for analytics.