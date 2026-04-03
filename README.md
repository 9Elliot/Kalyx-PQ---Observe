# Kalyx-PQ Observatory

A **Security Observatory** for **[kalyxpq](https://pypi.org/project/kalyxpq/)**—hybrid **X25519 + ML-KEM** session cryptography.

- **Next.js** dashboard (App Router, Tailwind, shadcn-style UI, Framer Motion, light/dark themes).
- **FastAPI** backend calling the real **PyPI `kalyxpq`** package with **liboqs**.

The UI explains **why** hybrid PQ matters (harvest-now / decrypt-later), **how** the handshake is split (`client_prepare` → `server_respond` → `client_finalize`), wire-format **KALX** framing, **`@kalyx_safe`**, and **telemetry**.

---

## Quick start (Docker)

```bash
docker compose up --build
```

- **Dashboard:** [http://localhost:3000](http://localhost:3000)  
- **API docs:** [http://localhost:8000/docs](http://localhost:8000/docs)  

The API image builds **liboqs** from source and sets **`OQS_INSTALL_PATH`** so **liboqs-python** loads native ML-KEM.

---

## Local development

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
source .venv/bin/activate   # Linux / macOS
pip install -r requirements.txt
```

**Windows:** `set PYTHONPATH=%CD%`  
**Linux / macOS:** `export PYTHONPATH="$PWD"`

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project layout

| Path | Role |
|------|------|
| `backend/app/` | FastAPI app, Pydantic schemas, `kalyxpq` service layer |
| `frontend/` | Next.js, Tailwind, UI components, Framer Motion |
| `Dockerfile.api` | API image with liboqs + FastAPI |
| `frontend/Dockerfile` | Production Next.js standalone image |
| `docker-compose.yml` | `api` (8000) + `web` (3000) |

---

## Learn more

- **kalyxpq (PyPI):** https://pypi.org/project/kalyxpq/  
- **Open Quantum Safe:** https://openquantumsafe.org/  
