# StagePass — Event Ticket Booking System

A full-stack Event Ticket Booking System built using **Test-Driven Development (TDD)** with **Python (FastAPI)**, **PostgreSQL**, **React**, and **Tailwind CSS**.

Users can register, sign in with JWT authentication, browse and search upcoming events, book tickets with atomic seat validation, view and cancel eligible bookings, and—for administrators—create, update, delete, and add seats to events.

---

## Tech Stack

- **Backend:** Python 3.14, FastAPI, SQLAlchemy 2.0, Pydantic v2, PyJWT, bcrypt, psycopg 3
- **Database:** PostgreSQL 18 (row-level locking via `SELECT ... FOR UPDATE` for atomic seat reservations and cancellations)
- **Frontend:** React 19, Vite 6, Tailwind CSS v4, Lucide React
- **Testing:** pytest, pytest-cov, httpx / FastAPI `TestClient` (against real PostgreSQL), Vitest, React Testing Library

---

## Core Features & Business Rules

1. **JWT Authentication & Role-Based Access Control**
   - `POST /api/auth/register` & `POST /api/auth/login` with case-insensitive email normalization and bcrypt password hashing.
   - Standard users receive role `user`; administrative event & seat management routes require `admin`.
   - All event and booking endpoints require a valid Bearer JWT (`401 Unauthorized` when missing/invalid, `403 Forbidden` when non-admin accesses admin-only actions).

2. **Event Management & Search**
   - Each event stores `id`, `event_code` (case-insensitively unique), `name`, `venue`, `category`, `event_datetime`, `ticket_price`, and `seats_available`.
   - Duplicate `event_code` on creation or update is rejected with `409 Conflict`.
   - `GET /api/events` returns upcoming events chronologically; `GET /api/events/search` filters by `name`, `venue`, `category`, date range (`start_date`, `end_date`), and price range (`min_price`, `max_price`).

3. **Atomic Ticket Booking & Cancellation**
   - `POST /api/events/:id/book` enforces whole-number `tickets >= 1`, `tickets <= seats_available`, and rejects past/started events (`400 Bad Request`) without modifying seat inventory.
   - Booking records store `user_id`, `event_id`, `tickets`, `total_price` (price snapshot at booking time), `booked_at`, and `status` (`confirmed` or `cancelled`).
   - `POST /api/bookings/:id/cancel` allows only the owning user to cancel before the event starts, marks the booking `cancelled`, restores tickets to `seats_available`, and blocks duplicate cancellations.
   - `POST /api/events/:id/add-seats` allows admins to add whole-number seat inventory (`seats >= 1`).

4. **Single-Page Application (SPA)**
   - Responsive Sign In / Create Account view with demo account quick-fill buttons.
   - Upcoming Events dashboard with multi-criteria search/filter bar and live seat counts.
   - Interactive Booking Modal with ticket stepper and live total price calculation; **Book** button is disabled when an event is sold out or has already started.
   - **My Bookings** page displaying active booking summary, price snapshots, status badges, and **Cancel Booking** actions for eligible upcoming reservations.
   - **Admin Console** (and inline card controls) to add, edit, delete events, and add seats.

---

## API Endpoints

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |
| `GET` | `/api/events` | Authenticated | List all upcoming events |
| `GET` | `/api/events/search` | Authenticated | Search by name, venue, category, date, or price |
| `GET` | `/api/events/:id` | Authenticated | Get single event details |
| `POST` | `/api/events` | Admin | Create a new event |
| `PUT` | `/api/events/:id` | Admin | Update event details |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/book` | Authenticated | Book tickets (`{ "tickets": N }`) |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seats (`{ "seats": N }`) |
| `GET` | `/api/bookings/me` | Authenticated | List logged-in user's bookings |
| `POST` | `/api/bookings/:id/cancel` | Booking Owner | Cancel a confirmed upcoming booking |

---

## Local Setup & Run Instructions

### Prerequisites
- Python 3.12+
- Node.js 20+ and npm
- PostgreSQL 16+ (with databases `event_booking` and `event_booking_test`)

### 1. Database Setup
Ensure PostgreSQL is running and create the application and test databases:
```sql
CREATE DATABASE event_booking;
CREATE DATABASE event_booking_test;
```

### 2. Backend Setup (FastAPI)
```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit backend/.env with your PostgreSQL DATABASE_URL and TEST_DATABASE_URL
```

Seed sample users and events (idempotent):
```bash
python -m app.seed
```
Seeded demo accounts:
- **Member:** `alex@stagepass.io` / `UserPass123!`
- **Admin:** `admin@stagepass.io` / `AdminPass123!`

Start the FastAPI backend server:
```bash
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
Interactive API docs are available at `http://127.0.0.1:8000/docs`.

### 3. Frontend Setup (React + Tailwind CSS)
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173` in your browser (Vite proxies `/api` requests to `http://127.0.0.1:8000`).

---

## Screenshots

### Authentication (Sign In / Create Account)
![Authentication Screen](docs/screenshots/auth_screen.png)

### Upcoming Events Dashboard & Search Filters
![Upcoming Events Dashboard](docs/screenshots/events_dashboard.png)

### Ticket Booking Modal
![Ticket Booking Modal](docs/screenshots/booking_modal.png)

### My Bookings & Cancellation
![My Bookings Page](docs/screenshots/my_bookings.png)

### Admin Console (Event & Seat Management)
![Admin Console](docs/screenshots/admin_console.png)

---

## Test Report

### Backend Test Suite (`pytest` against PostgreSQL 18)
Executed from the repository root after final edits:
```bash
backend\.venv\Scripts\pytest.exe backend\tests --rootdir=backend -c backend\pytest.ini --cov=backend/app --cov-report=term-missing
```

- **Result:** **23 passed, 0 failed** in `14.88s`
- **Total Coverage:** **92%** overall across `backend/app` (including `seed.py`), **97%+** across core application modules, and **100%** across `auth_service.py`, `booking_service.py`, `routers/*`, and `models/*`.

| Test Module | Tests | Status | Focus Areas |
| --- | --- | --- | --- |
| `tests/test_health.py` | 1 | Passed | Health check & PostgreSQL harness |
| `tests/test_auth.py` | 6 | Passed | Registration, duplicate email rejection, validation, login, 401 checks, `/api/auth/me` |
| `tests/test_events.py` | 7 | Passed | Auth protection, admin RBAC, unique `event_code`, upcoming sort, multi-filter search, update/delete |
| `tests/test_bookings.py` | 9 | Passed | Atomic booking, price snapshot immutability, invalid/fractional/excessive ticket rejection, past-event rejection, admin `add-seats`, user isolation, cancellation & seat restoration, double/foreign/post-start cancel blocks, 404 handling |

### Frontend Test Suite (`vitest` + React Testing Library)
Executed in `frontend/`:
```bash
npm test
npm run build
```
- **Vitest Result:** **4 passed, 0 failed** (`src/test/App.test.jsx`) covering auth form toggling, disabled `Book` button states (sold out and started events), live booking modal price calculation, and eligible booking cancellation controls.
- **Production Build:** `vite build` succeeded cleanly (`dist/index.html`, `dist/assets/*.css`, `dist/assets/*.js`).

### End-to-End Browser Verification
Verified in live Chrome against the running FastAPI + PostgreSQL + Vite stack:
- Member registration/login, upcoming events rendering, sold-out & started-event disabled states, category filtering & reset, booking tickets (seat count decrementing `140 -> 138`), cancelling a booking on My Bookings (status updating to `CANCELLED` and seats restored), and Admin Console `+ Seats` (`0 -> 20`) and `Add New Event` (`VIP-2026-99`) flows—all returning HTTP `200`/`201` with zero JS runtime errors.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used as the primary AI coding assistant throughout the full lifecycle of this project, including an autonomous browser subagent for end-to-end UI verification.

### How I Used AI
- **Architecture & TDD Planning:** Structured the FastAPI modular layout (`models`, `schemas`, `services`, `routers`, `dependencies`) and sequenced a Red-Green-Refactor commit workflow across Authentication, Events, and Bookings.
- **Test-First Implementation:** Authored failing `pytest` integration tests against a real PostgreSQL 18 instance before implementing each backend module, then implemented the service/router code to turn tests green and refactored shared helpers (`ensure_utc`, `_get_booking_with_event`).
- **Concurrency & Edge-Case Hardening:** Used AI assistance to implement PostgreSQL row-level locking (`SELECT ... FOR UPDATE`) for ticket reservations and cancellations, strict whole-number validation (`StrictInt`), and functional case-insensitive unique indexing on `event_code`.
- **Frontend UI & Verification:** Generated the React + Tailwind CSS SPA components, Vitest component tests, and executed live browser E2E verification across member and admin journeys.
- **Prompt History:** Unedited raw `.jsonl` session transcripts are preserved in [`prompts/`](prompts/).

### Reflection on AI Impact
Using an AI assistant accelerated boilerplate setup (Pydantic schemas, SQLAlchemy 2.0 models, Tailwind responsive layouts) and made it practical to write thorough edge-case tests upfront for every business rule. At the same time, running every test suite against an actual PostgreSQL 18 instance and verifying the live app in Chrome caught subtle real-world issues early—such as resolving `.env` relative to the backend directory regardless of working directory, handling `HTTPBearer` status codes (`401` vs `403`), and adding a custom SVG favicon and `autocomplete` attributes. AI amplified productivity most when paired with strict Red-Green-Refactor verification after every step.
