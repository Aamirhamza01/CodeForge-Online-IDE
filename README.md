# CodeForge Online IDE

An **OnlineGDB-style online code compiler and runner** where users can choose a programming language, write code in a dark studio IDE, submit it to a queue-backed backend, and view live execution results in the console.

---

## How It Works (Architecture)

```text
+------------------+     POST /submission      +-------------------+
|                  | ------------------------> |                   |
|  Frontend (IDE)  |                           |  Backend (API)    |
|  React + Bun     | <------------------------ |  Express + Prisma |
|  localhost:3000  |   POST /submission/:id    |  localhost:3001   |
+------------------+     (polls status)        +---------+---------+
                                                         |
                                      Creates row        | Pushes job to
                                      in Postgres        | Redis ("problem")
                                                         v
                                               +---------+---------+
                                               |                   |
                                               |  Worker Service   |
                                               |  Bun + Redis      |
                                               |  (runs code &     |
                                               |   updates DB)     |
                                               +-------------------+
```

1. **User writes & submits code** in the **Frontend** (`frontend/`).
2. **Backend** (`backend/`) saves the submission in **PostgreSQL** (via Prisma) with status `Processing` and pushes the job into a **Redis** queue (`problem`).
3. **Worker** (`worker/`) pops the job with `brPop`, runs the code (`node`, `python3`, or `g++` with a 10-second timeout), captures `stdout`/`stderr`, and updates the database record to `Success` or `Failur` with the output.
4. **Frontend** polls `/submission/:submissionId` and displays the output, execution time, and session run history.

---

## Features

- **Supported Languages:** JavaScript (`Node.js`), Python 3 (`python3`), and C++ (`g++`).
- **Studio Code Editor:** Line numbers, active line highlight, `Tab` / `Shift+Tab` indentation, word-wrap toggle, font-size switcher, copy/download/reset controls, and `Ctrl+Enter` shortcut to run.
- **Output Console & History:** Live execution status badges, elapsed time, terminal prompt preview, and clickable session history.
- **Resizable Split Layout:** Drag the center handle on desktop to resize the editor and console panels.

---

## Project Structure

```text
.
├── frontend/     # Bun + React + Tailwind CSS IDE UI
├── backend/      # Express API server, Redis producer, Prisma + PostgreSQL
└── worker/       # Redis consumer that executes submitted code & updates DB
```

---

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/)
- [Node.js](https://nodejs.org/) (for running JavaScript submissions)
- [Python 3](https://www.python.org/) (`python3` in `PATH` for Python submissions)
- [GCC / g++](https://gcc.gnu.org/) (optional, for compiling & running C++ submissions)
- [PostgreSQL](https://www.postgresql.org/) & [Redis](https://redis.io/) running locally

### 1. Environment Setup

Create `.env` files inside both `backend/` and `worker/` with your PostgreSQL connection string:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/YOUR_DB"
```

### 2. Install Dependencies & Setup Prisma

```bash
# Backend
cd backend
bun install
bunx prisma generate
bunx prisma migrate dev

# Worker
cd ../worker
bun install
bunx prisma generate

# Frontend
cd ../frontend
bun install
```

### 3. Run All Services

Open three terminals:

```bash
# Terminal 1 - Backend API (port 3001)
cd backend
bun index.ts

# Terminal 2 - Worker Service
cd worker
bun index.ts

# Terminal 3 - Frontend IDE (port 3000)
cd frontend
bun run dev
```

Then open **http://localhost:3000** in your browser.
