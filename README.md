# Himesh Soni: portfolio

Two views of the same work:

- **Professional view** (default): who I am, what I am working on now, research, projects, skills, education, contact.
- **Explore view** ("Explore my desktop", or `#desktop`): a Vista-style desktop with draggable, resizable windows, Explorer, a photo gallery and small apps.

Rocky is the chat companion. It answers from the Markdown notes in `backend/knowledge/`, using Google Gemini when configured and plain portfolio notes when not.

| Professional view | Explore view |
| --- | --- |
| ![Landing](docs/screenshots/professional-landing.jpg) | ![Explorer](docs/screenshots/vista-explorer.jpg) |
| ![Current work](docs/screenshots/current-work.jpg) | ![Photo gallery](docs/screenshots/photo-gallery.jpg) |

## Run it

Needs Node 20 or newer, Yarn 1 and Python 3.11 or newer.

```bash
# backend
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env          # optional: add keys
uvicorn main:app --port 8000

# frontend, in a second terminal
cd frontend
yarn install --frozen-lockfile
REACT_APP_BACKEND_URL=http://localhost:8000 yarn start
```

## Check it

```bash
cd backend && python -m pytest          # API, retrieval, memory, guardrails, uploads
cd frontend && yarn typecheck && yarn build
python scripts/e2e.py                   # browser checks, see the file header
```

## Where things are

| Path | Contents |
| --- | --- |
| `frontend/src/sections/` | Professional view |
| `frontend/src/world/` | Vista desktop |
| `frontend/src/win/RockyChat.tsx`, `lib/useRocky.ts` | Chat UI and logic |
| `backend/knowledge/` | What Rocky knows, plus the "Now", skills and education sections |
| `frontend/src/data/`, `lib/site.ts` | Text for the other site sections and desktop apps |
| `assets/` | Source model not shipped to visitors |

## Docs

- [Content guide](docs/PORTFOLIO_CONTENT_GUIDE.md)
- [AI backend guide](docs/AI_BACKEND_GUIDE.md)
- [AI security architecture](docs/AI_SECURITY_ARCHITECTURE.md)
- [Redesign audit](docs/REDESIGN_AUDIT.md), [implementation report](docs/IMPLEMENTATION_REPORT.md), [post-audit remediation](docs/POST_AUDIT_REMEDIATION.md)

Desktop icons are KDE Oxygen (LGPL), see `frontend/public/icons/oxygen/CREDITS.md`.
