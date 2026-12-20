
# DevFlow

<p align="center">
  <strong>Build Better. Test Smarter. Deliver Quality.</strong>
  <br />
  A centralized workspace for project management, software testing, and defect tracking.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-19-20232A?logo=react" alt="React" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?logo=firebase" alt="Firebase" />
  <img src="https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions" alt="GitHub Actions" />
</p>

---

## Overview

**DevFlow** is a web platform designed to help software teams manage **projects, tasks, test cases, test runs, and defects** in one centralized workspace.

It provides three user roles:

- **Project Manager**
- **Developer**
- **QA Engineer**

The platform includes automatic defect assignment based on workload, rewards for fixing defects, notifications, activity feeds, team and invitation management, and analytics reports.

---

## Contents

- [Features](#features)
- [Architecture](#architecture)
- [Repository Structure](#repository-structure)
- [Prerequisites](#prerequisites)
- [Setup and Installation](#setup-and-installation)
- [Configuration](#configuration)
- [Testing and Quality Checks](#testing-and-quality-checks)
- [Continuous Integration](#continuous-integration)
- [Roles and Permissions](#roles-and-permissions)
- [Documentation](#documentation)
- [Known Limitations](#known-limitations)
- [Contributing](#contributing)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Features

| Feature | Description |
|---|---|
| Authentication | Firebase email/password sign-up and sign-in with user profiles and roles |
| Projects | Create and manage projects, milestones, and members |
| Tasks | Assign tasks and track their status |
| Test Cases and Runs | Create test cases, organize test runs, record results, and maintain execution history |
| Defect Management | Report and track defects with automatic assignment based on developer workload |
| Rewards and Leaderboard | Reward developers for fixing defects and track contributions |
| Team Management | Invite members by email and manage project membership and roles |
| Notifications | User-specific notifications, preferences, and deadline reminders |
| Activity Feed | Track project activities and important updates |
| Reports and Analytics | View task, testing, defect, and member performance statistics |

---

## Architecture

DevFlow follows a modular backend architecture with a Next.js frontend, FastAPI backend, and Firebase services.

```text
Browser
(Next.js 16 + React 19 + Tailwind CSS)
       |
       | Firebase Authentication
       | ID Token / Bearer Token
       v
FastAPI Backend
(Routers -> Services)
       |
       | Firebase Admin SDK
       v
Cloud Firestore
```

### Backend Architecture

The backend follows a **Modular Monolith Architecture**. Each feature is organized into its own package inside:

`backend/app/modules/<feature>/`

Each module contains:

| File | Responsibility |
|---|---|
| `router.py` | Handles HTTP requests and permissions |
| `service.py` | Contains business logic and application rules |
| `schemas.py` | Handles data validation using Pydantic |

Every request verifies the Firebase ID token, and the user's role is loaded from their Firestore profile.

---

## Repository Structure

```text
DevFlow/
|
|-- .github/
|   |-- workflows/
|       |-- ci.yml
|
|-- backend/
|   |-- app/
|   |   |-- main.py
|   |   |-- core/
|   |   |   |-- firebase.py
|   |   |-- middleware/
|   |   |   |-- auth.py
|   |   |-- shared/
|   |   |-- modules/
|   |       |-- users/
|   |       |-- projects/
|   |       |-- tasks/
|   |       |-- test_cases/
|   |       |-- test_runs/
|   |       |-- defects/
|   |       |-- team/
|   |       |-- invitations/
|   |       |-- notifications/
|   |       |-- activities/
|   |       |-- reports/
|   |
|   |-- tests/
|   |-- docs/
|   |-- requirements.txt
|
|-- frontend/
|   |-- app/
|   |-- src/
|   |-- package.json
|   |-- next.config.mjs
|
|-- README.md
```

---

## Prerequisites

Before running DevFlow, make sure you have:

- Python 3.12 or newer
- Node.js 22 or newer
- npm
- A Firebase project
- Firebase Authentication with Email/Password enabled
- Cloud Firestore enabled
- A Firebase service-account key for backend access

---

## Setup and Installation

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd devflow
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv .venv
```

Activate the virtual environment.

**Windows PowerShell:**

```powershell
.venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

### Firebase Service Account Configuration

Save your downloaded Firebase service-account key as:

`backend/serviceAccountKey.json`

This file is git-ignored.

**Never commit or publicly share your service-account key.**

### Configure Allowed Origins

If required, configure the backend CORS origins.

**Windows PowerShell:**

```powershell
$env:CORS_ORIGINS="http://localhost:3000"
```

**Linux / macOS:**

```bash
export CORS_ORIGINS="http://localhost:3000"
```

### Start the Backend API

Run from the `backend/` directory:

```bash
uvicorn app.main:app --reload --port 8000
```

Backend API:

`http://127.0.0.1:8000`

Interactive API documentation:

`http://127.0.0.1:8000/docs`

Verify that the backend is running:

```json
{
  "message": "DevFlow API is running"
}
```

### 3. Frontend Setup

Open a new terminal and navigate to the frontend directory:

```bash
cd frontend
```

Create your environment configuration file:

```bash
cp .env.example .env.local
```

On Windows PowerShell, you can also use:

```powershell
Copy-Item .env.example .env.local
```

Fill in your Firebase web application configuration in `.env.local`.

Install dependencies:

```bash
npm ci
```

### Start the Frontend

Run:

```bash
npm run dev
```

Open the application:

`http://localhost:3000`

Create an account, select your role, and sign in to start using DevFlow.

**Important:** Keep the backend and frontend running in separate terminals.

---

## Configuration

Configure the following environment variables:

| Variable | Location | Purpose |
|---|---|---|
| `CORS_ORIGINS` | Backend environment | Allowed browser origins |
| `serviceAccountKey.json` | `backend/` | Firebase Admin credentials |
| `VITE_FIREBASE_API_KEY` | `frontend/.env.local` | Firebase web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | `frontend/.env.local` | Firebase authentication domain |
| `VITE_FIREBASE_PROJECT_ID` | `frontend/.env.local` | Firebase project ID |
| `VITE_FIREBASE_APP_ID` | `frontend/.env.local` | Firebase web application ID |
| `VITE_API_URL` | `frontend/.env.local` | Backend API base URL |

**Note:** The `VITE_` prefix is historical. The project's `next.config.mjs` maps these variable names into the Next.js build.

Firebase web API keys are public identifiers. However, never commit service-account keys or private environment files to Git.

---

## Testing and Quality Checks

DevFlow includes automated tests and code-quality tools to help maintain reliability and security.

### Backend Checks

Run these commands from the `backend/` directory with the virtual environment activated.

Install development tools:

```bash
pip install ruff bandit radon pip-audit pytest-cov
```

Run automated tests:

```bash
pytest
```

The test suite contains **101 tests** and does not require a Firebase service-account key.

Generate a coverage report:

```bash
pytest --cov=app --cov-branch --cov-report=term-missing
```

Run linting:

```bash
ruff check app --select E9,F
```

Run security analysis:

```bash
bandit -r app -ll
```

Check dependency vulnerabilities:

```bash
pip-audit -r requirements.txt
```

Analyze code complexity:

```bash
radon cc app -a -nc
```

### Frontend Checks

Run these commands from the `frontend/` directory.

Type checking:

```bash
npm run typecheck
```

Check dependency vulnerabilities:

```bash
npm audit --omit=dev
```

Create a production build:

```bash
npm run build
```

The backend tests use an in-memory Firestore fake (`backend/tests/fake_firestore.py`), so they do not interact with real database data.

---

## Continuous Integration

DevFlow uses **GitHub Actions** to automatically validate code changes.

The CI pipeline runs on:

- Every push to `main` or `develop`.
- Every pull request targeting these branches.

### CI Jobs

| Job | Responsibilities |
|---|---|
| Backend | Compile check, Ruff, Radon, Bandit, pip-audit, pytest with a 75% coverage gate, and coverage artifact |
| Frontend | npm ci, type checking, npm audit, and production build |

### Recommended Repository Settings

For better collaboration and code quality:

1. Protect the `main` branch.
2. Require pull requests before merging.
3. Require at least one approving review from another team member.
4. Require both CI jobs to pass before merging.

---

## Roles and Permissions

DevFlow supports three user roles, each with specific responsibilities and permissions.

| Role | Permissions |
|---|---|
| **Project Manager** | Create projects, manage members, tasks, test cases, test runs, and defects in managed projects; invite people and delete defects |
| **QA Engineer** | Write and execute test cases and test runs; report or close defects in projects they belong to |
| **Developer** | View assigned tasks and linked test cases; update the status of assigned tasks and defects; cannot close defects |

Exact endpoint-level permissions are documented in:

`backend/docs/API_CONTRACT.md`

---

## Documentation

Explore the project documentation:

| Document | Description |
|---|---|
| [API Contract](backend/docs/API_CONTRACT.md) | API endpoints, request formats, responses, and permissions |
| [Firestore Schema](backend/docs/FIRESTORE_SCHEMA.md) | Database collections and document structure |
| [Interactive API Documentation](http://127.0.0.1:8000/docs) | Live API documentation while the backend is running |

---

## Known Limitations

The following limitations are currently identified:

1. **Role Selection:** Users can choose their role during sign-up, allowing anyone to register as a project manager.
2. **Rate Limiting:** No API rate limiting is currently implemented.
3. **Concurrent Updates:** Firestore transactions are not used; simultaneous updates to test-run results, project member lists, or defect rewards may conflict.
4. **Project Deletion:** Deleting a project leaves related rewards, notifications, activities, and invitations behind.
5. **Dependency Advisory:** `npm audit` reports a React Router advisory that requires a dependency upgrade.

---

## Contributing

Contributions are welcome.

Follow these steps to contribute:

### Contribution Workflow

**1. Create a branch from `develop`:**

```bash
git checkout develop
git pull origin develop
git checkout -b feature/<module>-<short-topic>
```

For bug fixes:

```bash
git checkout -b fix/<module>-<short-topic>
```

**2. Make small commits using conventional commit messages:**

| Prefix | Purpose |
|---|---|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `refactor:` | Code improvement |
| `docs:` | Documentation update |
| `test:` | Add or update tests |

**3. Run the checks described in the Testing and Quality Checks section.**

**4. Open a pull request**, link the relevant issue, and wait for CI and one review from another member.

**5. Squash-merge** once approved.

### Security Reminder

Never commit:

- `serviceAccountKey.json`
- `.env` files
- Private keys
- Other sensitive credentials

---

## Troubleshooting

| Problem | Possible Cause and Solution |
|---|---|
| Backend exits with a file-not-found error | `backend/serviceAccountKey.json` is missing. Add the Firebase service-account key. |
| Browser shows "Cannot reach the server" | Backend is not running, or `VITE_API_URL` is incorrect. |
| CORS error | Add your frontend origin to `CORS_ORIGINS` and restart the backend. |
| Sign-in works but app returns to the sign-in page | Firestore profile may be missing. Sign up again so `POST /api/users/profile` runs, and check backend logs. |
| Firebase is not configured | Complete `frontend/.env.local` and restart `npm run dev`. |
| `npm run build` fails while fetching fonts | Allow network access to Google Fonts or self-host the font. |

---

## License

Add your chosen license here.

---

<p align="center">
  <strong>DevFlow — Build Better. Test Smarter. Deliver Quality.</strong>
  <br />
  <sub>Bringing project management, software testing, and defect tracking together in one place.</sub>
</p>
