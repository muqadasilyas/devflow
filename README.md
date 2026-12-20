# 🚀 DevFlow

**DevFlow** is a web platform designed to help software teams manage **projects, tasks, test cases, test runs, and defects** in one centralized workspace.

It provides three user roles — **Project Manager, Developer, and QA Engineer** — with features such as automatic defect assignment based on workload, rewards for fixing defects, notifications, activity feeds, team and invitation management, and analytics reports.

[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue?logo=githubactions)](https://github.com/your-username/devflow/actions/workflows/ci.yml)

---

## 📑 Table of Contents

- [✨ Features](#-features)
- [🏗️ Architecture](#️-architecture)
- [📂 Repository Layout](#-repository-layout)
- [⚙️ Prerequisites](#️-prerequisites)
- [🚀 Setup and Run](#-setup-and-run)
- [🔧 Configuration](#-configuration)
- [🧪 Testing and Quality Checks](#-testing-and-quality-checks)
- [🔄 Continuous Integration](#-continuous-integration)
- [👥 Roles and Permissions](#-roles-and-permissions)
- [📚 Documentation](#-documentation)
- [⚠️ Known Limitations](#️-known-limitations)
- [🤝 Contributing](#-contributing)
- [🛠️ Troubleshooting](#-troubleshooting)
- [📄 License](#-license)

---

## ✨ Features

| Area | What it does |
|---|---|
| 🔐 Authentication | Firebase email/password sign-up and sign-in; user profiles with roles |
| 📁 Projects | Create and manage projects, milestones, and members |
| 📋 Tasks | Assign tasks and track status (backlog, to do, in progress, in review, done) |
| 🧪 Test Cases and Runs | Write test cases, group them into runs, record results, and maintain execution history |
| 🐞 Defects | Report and track defects; automatic assignment to the least busy developer; workload view and leaderboard |
| 👥 Team and Invitations | Invite people by email and manage roles and project membership |
| 🔔 Notifications and Activity | Per-user notifications, preferences, deadline reminders, and project activity feed |
| 📊 Reports | Task, test, and defect metrics with per-member statistics |

---

## 🏗️ Architecture

DevFlow follows a modular backend architecture with a Next.js frontend, FastAPI backend, and Firebase services.

```text
Browser (Next.js 16 shell + React 19 SPA, Tailwind CSS)
   |
   | Firebase Auth SDK → Firebase Authentication (ID token)
   | HTTPS + Bearer token
   v
FastAPI Backend (routers → services)
   |
   | Firebase Admin SDK
   v
Cloud Firestore
```

### 🧩 Backend Structure

The backend follows a **Modular Monolith Architecture**. Each feature is organized into its own package inside:

`backend/app/modules/<feature>/`

Each module contains:

- **router.py** – Handles HTTP requests and permissions.
- **service.py** – Contains business logic and application rules.
- **schemas.py** – Handles data validation using Pydantic.

🔒 Every request verifies the Firebase ID token, and the user's role is loaded from their Firestore profile.

---

## 📂 Repository Layout

```text
.
├── .github/
│   └── workflows/
│       └── ci.yml              # 🔄 CI pipeline
│
├── backend/
│   ├── app/
│   │   ├── main.py             # FastAPI app, CORS, router registration
│   │   ├── core/
│   │   │   └── firebase.py     # Firebase Admin and Firestore client
│   │   ├── middleware/
│   │   │   └── auth.py         # Authentication and token verification
│   │   ├── shared/             # Permissions, exceptions, timestamps
│   │   └── modules/            # Application feature modules
│   │       ├── users/
│   │       ├── projects/
│   │       ├── tasks/
│   │       ├── test_cases/
│   │       ├── test_runs/
│   │       ├── defects/
│   │       ├── team/
│   │       ├── invitations/
│   │       ├── notifications/
│   │       ├── activities/
│   │       └── reports/
│   │
│   ├── tests/                  # 🧪 Pytest suite with in-memory Firestore fake
│   ├── docs/                   # 📚 API and Firestore documentation
│   └── requirements.txt
│
└── frontend/
    ├── app/                    # Next.js entry (catch-all route hosting the SPA)
    ├── src/                    # Views, components, store, API clients
    └── package.json
```

---

## ⚙️ Prerequisites

Before running DevFlow, make sure you have:

- 🐍 Python 3.12 or newer
- 🟢 Node.js 22 or newer and npm
- 🔥 A Firebase project with **Authentication (Email/Password)** and **Cloud Firestore** enabled
- 🔑 A Firebase service-account key (Firebase Console → Project Settings → Service Accounts → Generate New Private Key)

---

## 🚀 Setup and Run

### 1️⃣ Clone the Repository

```bash
git clone <your-repository-url>
cd devflow
```

### 2️⃣ Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment:

**Linux / macOS:**

```bash
source .venv/bin/activate
```

**Windows:**

```bash
.venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### 🔑 Firebase Service Account Configuration

Save your downloaded service-account key as:

`backend/serviceAccountKey.json`

⚠️ This file is git-ignored. Never commit it or share it publicly.

### 🌐 Configure Allowed Origins (Optional)

**Linux / macOS:**

```bash
export CORS_ORIGINS="http://localhost:3000"
```

**Windows PowerShell:**

```powershell
$env:CORS_ORIGINS="http://localhost:3000"
```

### ▶️ Start the Backend API

```bash
uvicorn app.main:app --reload --port 8000
```

Access the interactive API documentation:

📖 http://127.0.0.1:8000/docs

Verify the backend is running:

`GET /` should return:

```json
{
  "message": "DevFlow API is running"
}
```

### 3️⃣ Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Create your environment configuration file:

```bash
cp .env.example .env.local
```

Fill in your Firebase web application configuration, then install dependencies:

```bash
npm ci
```

### ▶️ Start the Frontend

```bash
npm run dev
```

🌐 Open the application at:

http://localhost:3000

Create an account, select your role, and sign in to start using DevFlow!

---

## 🔧 Configuration

Configure the following environment variables:

| Variable | Where | Purpose | Default |
|---|---|---|---|
| `CORS_ORIGINS` | Backend environment | Allowed browser origins | localhost:3000 and localhost:5173 |
| `serviceAccountKey.json` | `backend/` | Firebase Admin credentials | Required |
| `VITE_FIREBASE_API_KEY` | `frontend/.env.local` | Firebase web API key | Required |
| `VITE_FIREBASE_AUTH_DOMAIN` | `frontend/.env.local` | Firebase authentication domain | None |
| `VITE_FIREBASE_PROJECT_ID` | `frontend/.env.local` | Firebase project ID | None |
| `VITE_FIREBASE_APP_ID` | `frontend/.env.local` | Firebase web app ID | None |
| `VITE_API_URL` | `frontend/.env.local` | Backend base URL | `http://127.0.0.1:8000` |

💡 **Note:** The `VITE_` prefix is historical; `next.config.mjs` maps these names into the Next.js build.

🔒 Firebase web API keys are public identifiers, but never commit service-account keys or `.env` files to Git.

---

## 🧪 Testing and Quality Checks

DevFlow includes automated tests and code-quality tools to help maintain reliability and security.

### 🐍 Backend Checks

Run these commands from the `backend/` directory with the virtual environment activated.

**Install development tools:**

```bash
pip install ruff bandit radon pip-audit pytest-cov
```

**Run automated tests:**

```bash
pytest
```

📌 The test suite contains **101 tests** and does not require a Firebase service-account key.

**Generate a coverage report:**

```bash
pytest --cov=app --cov-branch --cov-report=term-missing
```

**Run linting:**

```bash
ruff check app --select E9,F
```

**Run security analysis:**

```bash
bandit -r app -ll
```

**Check dependency vulnerabilities:**

```bash
pip-audit -r requirements.txt
```

**Analyze code complexity:**

```bash
radon cc app -a -nc
```

### ⚛️ Frontend Checks

Run these commands from the `frontend/` directory.

**Type checking:**

```bash
npm run typecheck
```

**Check dependency vulnerabilities:**

```bash
npm audit --omit=dev
```

**Create a production build:**

```bash
npm run build
```

🛡️ The backend tests use an in-memory Firestore fake (`backend/tests/fake_firestore.py`), so they never interact with real database data.

---

## 🔄 Continuous Integration

DevFlow uses **GitHub Actions** to automatically validate code changes.

The CI pipeline runs on:

- Every push to `main` or `develop`.
- Every pull request targeting these branches.

### ⚙️ CI Jobs

| Job | Steps |
|---|---|
| 🐍 Backend | Compile check, Ruff, Radon, Bandit, pip-audit, pytest with a **75% coverage gate**, and coverage artifact |
| ⚛️ Frontend | npm ci, type checking, npm audit (non-blocking until react-router is upgraded), and production build |

### 🔐 Recommended Repository Settings

For better collaboration and code quality:

1. Protect the `main` branch.
2. Require pull requests before merging.
3. Require at least one approving review from another team member.
4. Require both CI jobs to pass before merging.

---

## 👥 Roles and Permissions

DevFlow supports three user roles, each with specific responsibilities and permissions.

| Role | Permissions |
|---|---|
| 👨‍💼 **Project Manager** | Create projects; manage members, tasks, test cases, test runs, and defects in managed projects; invite people; delete defects |
| 🧪 **QA Engineer** | Write and execute test cases and runs; report or close defects in projects they belong to |
| 👨‍💻 **Developer** | View assigned tasks and linked test cases; update the status of assigned tasks and defects (cannot close defects) |

🔒 Exact endpoint-level permissions are documented in [`backend/docs/API_CONTRACT.md`](backend/docs/API_CONTRACT.md).

---

## 📚 Documentation

Explore the project documentation:

- 📄 [API Contract](backend/docs/API_CONTRACT.md)
- 🗄️ [Firestore Schema](backend/docs/FIRESTORE_SCHEMA.md)
- 📖 [Interactive API Documentation](http://127.0.0.1:8000/docs) (available while the backend is running)

---

## ⚠️ Known Limitations

The following limitations are currently identified:

1. 🔓 **Role Selection:** Users can choose their role during sign-up, allowing anyone to register as a project manager.
2. 🚦 **Rate Limiting:** No API rate limiting is currently implemented.
3. 🔄 **Concurrent Updates:** Firestore transactions are not used; simultaneous updates to test-run results, project member lists, or defect rewards may conflict.
4. 🗑️ **Project Deletion:** Deleting a project leaves related rewards, notifications, activities, and invitations behind.
5. 📦 **Dependency Advisory:** `npm audit` reports a `react-router` advisory that requires a dependency upgrade.

---

## 🤝 Contributing

Contributions are welcome! Follow these steps to contribute:

### Contribution Workflow

1. 🌱 Create a branch from `develop`:

   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b feature/<module>-<short-topic>
   ```

   For bug fixes, use:

   ```bash
   git checkout -b fix/<module>-<short-topic>
   ```

2. 💻 Make small commits using conventional commit messages:

   | Prefix | Purpose |
   |---|---|
   | `feat:` | New feature |
   | `fix:` | Bug fix |
   | `refactor:` | Code improvement |
   | `docs:` | Documentation update |
   | `test:` | Add or update tests |

3. 🧪 Run the checks described in [Testing and Quality Checks](#-testing-and-quality-checks).

4. 🔍 Open a pull request, link the relevant issue, and wait for CI and one review from another member.

5. ✅ Squash-merge once approved.

⚠️ **Security Reminder:** Never commit `serviceAccountKey.json`, `.env` files, or other sensitive credentials.

---

## 🛠️ Troubleshooting

| Problem | Possible Cause and Solution |
|---|---|
| ❌ Backend exits with a file-not-found error | `backend/serviceAccountKey.json` is missing. Add the Firebase service-account key. |
| 🌐 Browser shows "Cannot reach the server" | Backend is not running, or `VITE_API_URL` is incorrect. |
| 🔒 CORS error | Add your frontend origin to `CORS_ORIGINS` and restart the backend. |
| 🔄 Sign-in works but app returns to the sign-in page | Firestore profile may be missing. Sign up again so `POST /api/users/profile` runs, and check backend logs. |
| 🔥 Firebase is not configured | Complete `frontend/.env.local` and restart `npm run dev`. |
| 📦 `npm run build` fails while fetching fonts | Allow network access to Google Fonts or self-host the font. |

---

## 📄 License

Add your chosen license here.

---

<p align="center">
  🚀 <strong>DevFlow — Build Better. Test Smarter. Deliver Quality.</strong> 🧪
  <br />
  <sub>Bringing project management, software testing, and defect tracking together in one place.</sub>
</p>
