# Lasagna Lending

A small consumer credit application with a FastAPI API, SQLite storage, and a Vite + React + TypeScript frontend.

## Setup

Requirements: Python 3.11+ and Node.js 20+.

```sh
cp .env.example .env
python3 -c 'import secrets; print(secrets.token_urlsafe(48))'
```

Set `SESSION_SECRET` in `.env` to the generated value. The default environment uses `http://localhost:5173` for the frontend and `http://localhost:8000` for the API.

Install dependencies:

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r backend/requirements.txt
npm ci --prefix frontend
```

## Run

Start the API in one terminal:

```sh
. .venv/bin/activate
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Start the frontend in another terminal:

```sh
npm run dev --prefix frontend
```

Open **http://localhost:5173/signup**.

Build the production frontend with:

```sh
npm run build --prefix frontend
```

SQLite creates `backend/lasagna.db` on the first API start. Passwords are salted and hashed with PBKDF2-SHA256; only the last four SSN digits are stored. To reset all local data, stop the API and delete `backend/lasagna.db`.
