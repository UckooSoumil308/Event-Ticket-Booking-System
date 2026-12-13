# QUICKETS — Event Ticket Booking System

A full-stack Event Ticket Booking System built using strict **Red-Green-Refactor Test-Driven Development (TDD)**, **SOLID principles**, and a clean layered architecture (`routes -> controllers -> services -> repositories -> models`) backed by a real **MongoDB Atlas** database.

---

## 1. Project Overview & Key Features

**QUICKETS** enables users to discover upcoming live events, explore dynamic 3D venue seating maps, reserve tickets with race-condition-safe atomic seat locking, download QR E-Tickets, export calendar invites, and manage bookings — while giving Admins a dedicated studio to manage events, boost seat inventory, and sync real-world live events.

### Core & Bonus Features
- **Authentication & RBAC:** JWT authentication with `user` and `admin` roles, `bcryptjs` password hashing, privilege-escalation protection on public registration, Helmet security headers, and rate-limited `/api/auth` endpoints.
- **Events Management & Search:** Admin CRUD (`POST`, `PUT`, `DELETE`), unique uppercase `eventCode` enforcement, upcoming-only listing sorted chronologically, and multi-criteria search (`name`, `venue`, `category`, date range, price range) with regex-safe escaping.
- **Smart Theme Discovery & Region Switcher:** Live search autocomplete dropdown, theme-based recommendation chips (`Electric Concerts`, `This Weekend`, `Budget Picks`, `VIP & Premium`, `Matchday Energy`, `Stage & Drama`, `Tech & Summits`), smart sorting, fallback recommendations, and a global Region & Currency selector (`India / INR ₹`, `US / USD $`, `UK / GBP £`, `EU / EUR €`, `UAE / AED`, `Singapore / SGD`, `Canada / CAD`, `Australia / AUD`, `Japan / JPY`).
- **Live Events Sync (SerpApi Google Events):** Admin-only one-click import (`POST /api/events/import-live`) with deterministic `LIVE-` SHA-256 `eventCode` deduplication, past-event skipping, and real event cover imagery with graceful fallbacks.
- **Interactive 3D Multi-Venue Arena & Atomic Bookings:** Dynamic 3D SVG arena/stadium layouts (`Concert Arena`, `Sports Stadium`, `Theatre Hall`, `Summit Hall`) with perspective camera presets (`3D Bowl`, `Stage POV`, `Top-Down`), mouse-parallax tilt, animated spotlights, curved seat chairs synced two-way with ticket quantity, atomic MongoDB seat reservation (`findOneAndUpdate` + `$inc`), `totalPrice` snapshotting, past-event blocking, and owner-only cancellation that restores seats atomically.
- **Animated Ticket Pass, QR E-Ticket & Calendar Export:** 3D pop-up ticket pass animation on booking confirmation, scannable QR Code E-Ticket modal with offscreen HTML5 Canvas PNG download (`ticket-<eventCode>.png`), and client-side RFC 5545 `.ics` calendar export.
- **Interactive API Documentation:** OpenAPI 3.0 Swagger UI available at `/api-docs` and `/api/docs` with `bearerAuth` JWT support.

### Live Deployment
- **Frontend URL:** `https://event-booking-ticket-system.netlify.app/login` *(replace with your Netlify URL)*
- **Backend API URL:** `https://event-ticket-booking-system-hnmm.onrender.com/api`
- **Swagger API Docs URL:** `https://event-ticket-booking-system-hnmm.onrender.com/api-docs`

### Demo Accounts & Switching Between User and Admin
- **Regular User (`role: "user"`):**
  - Open `/register` and create any new account. Public registration always assigns `role: "user"` (even if a different role is sent in the request body) to prevent privilege escalation.
  - As a regular user you can browse & search events, use the 3D venue seat selector, book tickets, download QR E-Tickets / `.ics` calendar files, and cancel your own upcoming bookings in **My Bookings** (`/bookings`).
- **Admin (`role: "admin"`):**
  - Click **Logout** in the top navbar, then sign in at `/login` using the seeded demo Admin account:
    - **Email:** `admin@quickets.com`
    - **Password:** `Admin@12345`
  - As an Admin you unlock **Admin Studio** (`/admin`) to create, edit, and delete events, atomically add seats, and sync real-world live events via SerpApi Google Events.
- **Switching Back:** Click **Logout** in the top navbar at any time and sign in with another user or admin account. *(For local setups, run `npm run seed:admin` inside `backend/` after setting `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`.)*

---

## 2. Tech Stack & Architecture

### Tech Stack
- **Backend:** Node.js, TypeScript, Express, MongoDB Atlas, Mongoose, Zod, `jsonwebtoken`, `bcryptjs`, Helmet, `express-rate-limit`, `swagger-ui-express`, Vitest, Supertest.
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, Axios, `qrcode.react`, Lucide Icons, Vitest, React Testing Library.

### Folder & Layer Structure
```text
.
├── TDD_RULES.md                 # Strict Red-Green-Refactor & architecture rules
├── prompts/                     # Archived AI prompt history & planning logs
│   ├── build-chat-history.md    # Verbatim prompt history exported from chat log
│   ├── chat-history.jsonl       # Raw conversation transcript log
│   └── gemini-panning-chat-history.md
├── docs/screenshots/            # Application UI & API docs screenshots
├── backend/
│   ├── src/
│   │   ├── config/              # env.ts, db.ts, swagger.ts
│   │   ├── middlewares/         # auth.middleware.ts, error.middleware.ts
│   │   ├── models/              # user.model.ts, event.model.ts, booking.model.ts
│   │   ├── repositories/        # Mongoose data-access layer
│   │   ├── services/            # Business logic & serpapi-events.provider.ts
│   │   ├── controllers/         # HTTP request/response handlers
│   │   ├── routes/              # Express routers (auth, event, booking)
│   │   ├── validators/          # Zod request/query schemas
│   │   ├── utils/               # objectId.util.ts, regex.util.ts
│   │   ├── scripts/             # seedAdmin.ts
│   │   ├── app.ts               # Express app (exported for Supertest)
│   │   └── server.ts            # DB connection & HTTP server bootstrap
│   └── tests/                   # Real MongoDB Atlas integration tests + helpers
└── frontend/
    └── src/
        ├── api/                 # Typed Axios client & endpoint wrappers
        ├── context/             # AuthContext.tsx, RegionContext.tsx
        ├── components/          # Navbar, RouteGuards, EventCard, StadiumSeatMap,
        │                        # SearchFilterBar, BookingCard, TicketPassModal,
        │                        # ETicketModal, FaqSection, RegionSelector, admin/*
        ├── pages/               # LoginPage, RegisterPage, DashboardPage,
        │                        # BookEventPage, MyBookingsPage, AdminStudioPage
        ├── utils/               # eventVisuals.ts, ticketExport.ts, calendarExport.ts
        └── test/                # Vitest + React Testing Library component tests
```

### Architecture & Data Integrity Principles
- **Layered Separation:** `routes -> controllers -> services -> repositories -> models` ensures controllers handle only HTTP concerns, Zod validators sanitize inputs, services enforce domain rules, and repositories encapsulate Mongoose queries.
- **SOLID Principles:** Single-responsibility modules, dependency-injectable service constructors, shared DTO mappers (`toUserDTO`, `toEventDTO`, `toBookingDTO`) that never expose secrets like `passwordHash`, and reusable utilities (`validateObjectId`, `escapeRegex`).
- **Concurrency Safety (Atomic Updates):**
  - Booking uses a conditional `Event.findOneAndUpdate({ _id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } })`, compensating with `$inc` if booking persistence fails.
  - Adding seats uses atomic `$inc: { seatsAvailable: seats }`.
  - Cancellation uses a conditional `Booking.findOneAndUpdate({ _id, user, status: 'confirmed' }, { $set: { status: 'cancelled' } })` before restoring seats so parallel cancel requests can never double-refund seats.

### REST API Endpoints Reference

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check returning `{ status: "ok" }` |
| `GET` | `/api-docs` (`/api/docs`) | Public | Interactive Swagger / OpenAPI 3.0 documentation |
| `POST` | `/api/auth/register` | Public | Register a new user (`role` forced to `"user"`), returns JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Get authenticated user profile |
| `GET` | `/api/events` | Bearer JWT | List upcoming events sorted chronologically |
| `GET` | `/api/events/search` | Bearer JWT | Search by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| `POST` | `/api/events` | Admin | Create a new event (unique uppercase `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update an existing event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add seats (`$inc`) to an event |
| `POST` | `/api/events/import-live` | Admin | Import upcoming events from SerpApi Google Events |
| `POST` | `/api/events/:id/book` | Bearer JWT | Atomically book tickets and snapshot `totalPrice` |
| `GET` | `/api/bookings/me` | Bearer JWT | List authenticated user's bookings (newest first) |
| `POST` | `/api/bookings/:id/cancel` | Bearer JWT (Owner) | Cancel a confirmed upcoming booking and restore seats |

---

## 3. Local Setup & Running Instructions

### Prerequisites
- **Node.js** v18+ (tested with v24)
- A **MongoDB Atlas** cluster (with separate dev and test database URIs)
- *(Optional)* A **SerpApi** API key for `POST /api/events/import-live`

### Step-by-Step Setup

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd incubyte
   ```

2. **Configure `backend/.env`**
   Copy `backend/.env.example` to `backend/.env` and fill in your credentials:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/event_booking_dev?retryWrites=true&w=majority
   MONGODB_TEST_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/event_booking_test?retryWrites=true&w=majority
   JWT_SECRET=your_super_secret_jwt_key_change_in_prod
   JWT_EXPIRES_IN=1d
   ADMIN_NAME=System Admin
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=change_this_admin_password
   SERPAPI_API_KEY=your_serpapi_api_key_here
   ```

3. **Install backend dependencies, seed the Admin user, and run the backend**
   ```bash
   cd backend
   npm install
   npm run seed:admin
   npm run dev
   ```
   The API runs at `http://localhost:5000` and Swagger UI at `http://localhost:5000/api-docs`.

4. **Configure `frontend/.env`, install dependencies, and run the frontend**
   Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api
   ```
   Then run:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   The frontend runs at `http://localhost:5173`.

5. **Run Automated Tests**
   ```bash
   # Backend (runs against real MongoDB Atlas test DB)
   cd backend
   npm test
   npm run test:coverage

   # Frontend (Vitest + React Testing Library)
   cd frontend
   npm test
   ```

---

## 4. Application Screenshots

### Dashboard & Search
![Events Dashboard, Hero Banner, and Smart Search](docs/screenshots/localhost_5173_.png)

### Interactive 3D Stadium Seat View & Booking Flow
![Interactive 3D Stadium Seat Map and Checkout Stepper](docs/screenshots/localhost_5173_events_6b1d3eb4e28ea5403a3c5915_book.png)
![Booking Review and Confirmation Pass](docs/screenshots/localhost_5173_events_6b1d3eb4e28ea5403a3c5915_book%20%281%29.png)

### My Bookings & QR E-Ticket
![My Bookings Ticket-Stub History Page](docs/screenshots/localhost_5173_bookings.png)
![My Bookings Actions and Cancellation Controls](docs/screenshots/localhost_5173_bookings%20%281%29.png)
![QR Code E-Ticket Pass Modal](docs/screenshots/localhost_5173_bookings%20%282%29.png)

### Admin Studio
![Admin Studio Events Management and KPIs](docs/screenshots/localhost_5173_admin.png)
![Admin Studio Modals and Live Events Sync](docs/screenshots/localhost_5173_admin%20%281%29.png)

### Interactive Swagger API Docs
![Swagger OpenAPI 3.0 Interactive Documentation](docs/screenshots/localhost_5000_api-docs_.png)

---

## 5. Test Report

### Backend Test & Coverage Output (`cd backend && npm run test:coverage`)
```text
 Test Files  8 passed (8)
      Tests  107 passed (107)
   Start at  20:38:36
   Duration  48.08s (tests 89%, import 11%)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   83.76 |    64.15 |   96.38 |   84.24 |                   
 src               |     100 |       50 |     100 |     100 |                   
  app.ts           |     100 |       50 |     100 |     100 | 23                
 src/config        |    90.9 |       50 |     100 |    90.9 |                   
  db.ts            |    87.5 |       50 |     100 |    87.5 | 8                 
  env.ts           |     100 |       50 |     100 |     100 | 19-28             
  swagger.ts       |     100 |      100 |     100 |     100 |                   
 src/controllers   |   92.39 |    61.53 |     100 |   92.39 |                   
  ...controller.ts |   90.47 |    66.66 |     100 |   90.47 | 36,42             
  ...controller.ts |   84.61 |    57.14 |     100 |   84.61 | 15,34,40,47       
  ...controller.ts |   97.77 |    66.66 |     100 |   97.77 | 37                
 src/middlewares   |   70.96 |       56 |   85.71 |   70.96 |                   
  ...middleware.ts |   76.31 |    82.14 |     100 |   76.31 | ...54-55,74,88-89 
  ...middleware.ts |    62.5 |    22.72 |      75 |    62.5 | 24,58-76          
 src/models        |     100 |      100 |     100 |     100 |                   
  booking.model.ts |     100 |      100 |     100 |     100 |                   
  event.model.ts   |     100 |      100 |     100 |     100 |                   
  user.model.ts    |     100 |      100 |     100 |     100 |                   
 src/repositories  |     100 |      100 |     100 |     100 |                   
  ...repository.ts |     100 |      100 |     100 |     100 |                   
  ...repository.ts |     100 |      100 |     100 |     100 |                   
  ...repository.ts |     100 |      100 |     100 |     100 |                   
 src/routes        |     100 |      100 |     100 |     100 |                   
  auth.routes.ts   |     100 |      100 |     100 |     100 |                   
  ...ing.routes.ts |     100 |      100 |     100 |     100 |                   
  event.routes.ts  |     100 |      100 |     100 |     100 |                   
 src/scripts       |       0 |        0 |       0 |       0 |                   
  seedAdmin.ts     |       0 |        0 |       0 |       0 | 11-43             
 src/services      |   81.77 |    64.17 |     100 |   82.84 |                   
  auth.service.ts  |   96.42 |    88.88 |     100 |   96.29 | 96                
  ...ng.service.ts |   92.85 |    95.45 |     100 |   92.68 | 101-102,128       
  event.service.ts |      98 |    95.45 |     100 |   97.95 | 109               
  ...s.provider.ts |   63.82 |    44.44 |     100 |   65.51 | ...28,174,191,195 
 src/utils         |     100 |      100 |     100 |     100 |                   
  objectId.util.ts |     100 |      100 |     100 |     100 |                   
  regex.util.ts    |     100 |      100 |     100 |     100 |                   
 src/validators    |     100 |      100 |     100 |     100 |                   
  ....validator.ts |     100 |      100 |     100 |     100 |                   
  ....validator.ts |     100 |      100 |     100 |     100 |                   
  ....validator.ts |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```

### Frontend Test Output (`cd frontend && npm test`)
```text
 ✓ src/test/EventCard.test.tsx (4 tests) 312ms
 ✓ src/test/MyBookingsPage.test.tsx (2 tests) 642ms
   ✓ MyBookingsPage > renders bookings with details and shows Cancel ONLY for upcoming confirmed passes  340ms
   ✓ MyBookingsPage > cancels a booking when confirmed and updates UI status to cancelled  312ms
 ✓ src/test/StadiumSeatMap.test.tsx (3 tests) 1250ms
   ✓ StadiumSeatMap > updates ticket count and total price when seats are toggled on the map  744ms
 ✓ src/test/AdminStudioPage.test.tsx (2 tests) 1573ms
   ✓ AdminRoute & AdminStudioPage > allows admin to create events, displays 409 duplicate errors inline, and adds seats  1490ms

 Test Files  4 passed (4)
      Tests  11 passed (11)
   Start at  20:38:16
   Duration  6.27s (transform 645ms, setup 2.28s, collect 3.10s, tests 3.78s, environment 6.56s, prepare 1.08s)
```

### Key TDD Behaviors Verified
- **Strict Red-Green-Refactor Workflow:** Every backend feature phase (Auth, Events CRUD, Search, Add Seats, Bookings & Cancellation, Live Events Import) began with failing integration tests committed before implementation.
- **Concurrency & Atomicity:** Parallel `POST /api/events/:id/book` requests prevent overselling; parallel `POST /api/events/:id/add-seats` calls increment accurately; parallel `POST /api/bookings/:id/cancel` calls restore seats only once.
- **RBAC & Security:** Unauthenticated requests return `401`, non-admin access to admin endpoints returns `403`, public registration prevents `role: "admin"` privilege escalation, and only the booking owner (not even an Admin) can cancel a booking.
- **Validation & Edge Cases:** Zod validation rejects malformed inputs (`400`), regex metacharacters (`C++`) are escaped safely, deleted events gracefully return `event: null` in booking history, `totalPrice` snapshots survive later event price updates, and SerpApi errors map cleanly to `503`/`502`.
- **Frontend Component Rules:** Verified disabled `"Sold Out"` / `"Event Started"` states, synchronized 3D seat map & numeric ticket quantity, cancel button visibility rules, and `AdminRoute` redirection with inline `409` error handling.

---

## My AI Usage

### AI Tools Used
- **Google Gemini:** Used for initial requirement breakdown, system architecture design, MongoDB concurrency strategy, phased TDD planning, and crafting structured Red-Green-Refactor prompts.
- **Google Antigravity (Gemini Coding Agent):** Used inside the IDE for scaffolding, writing failing tests first (Red phase), implementing layered TypeScript/React code (Green phase), refactoring, and debugging.

### How AI Was Used in the Workflow
- Enforced a strict [`TDD_RULES.md`](./TDD_RULES.md) guardrail so tests were always written and verified failing against a real MongoDB Atlas test database before any implementation code was generated.
- Iterated feature-by-feature across 9 structured phases with explicit AI co-authorship (`Co-authored-by: Gemini (Antigravity) <gemini@users.noreply.github.com>`) recorded on every AI-assisted commit.
- Archived the full, unedited planning and build prompt history logs inside the [`prompts/`](./prompts) folder ([`build-chat-history.md`](./prompts/build-chat-history.md), [`gemini-panning-chat-history.md`](./prompts/gemini-panning-chat-history.md), and [`chat-history.jsonl`](./prompts/chat-history.jsonl)).

### Reflection on Workflow Impact
Using AI inside a strict Red-Green-Refactor workflow significantly accelerated project scaffolding, Zod/TypeScript boilerplate, broad edge-case test generation, and iterative dark-theme UI design (including the 3D multi-venue arena map, QR E-Ticket canvas export, and `.ics` calendar integration). At the same time, human review and architectural direction remained essential throughout: enforcing `TDD_RULES.md` to prevent premature implementation, selecting atomic conditional MongoDB `findOneAndUpdate` operations with compensation rollbacks instead of fragile multi-document assumptions, hardening security boundaries (preventing `role: "admin"` escalation on registration, escaping regex search queries, and restricting cancellation strictly to booking owners), and verifying every change with real Atlas integration tests before moving to the next phase.
