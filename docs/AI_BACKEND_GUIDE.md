# AI backend guide

FastAPI. All settings are environment variables (`backend/.env.example`). Keys stay on the server; the frontend only needs `REACT_APP_BACKEND_URL`.

## Modes
| Configuration | What Rocky does |
| --- | --- |
| No keys | Answers from the portfolio notes, labelled "no AI" |
| Gemini key and model, no guard, `GUARD_REQUIRED=true` | Still portfolio notes. **Live AI needs the guard too.** |
| Gemini and guard configured | Live answers, screened on the way in and out |
| `APP_ENV=development`, `GUARD_REQUIRED=false` | Gemini with deterministic checks only. Local testing only |

Set `GEMINI_API_KEY`, `GEMINI_MODEL`, `GUARD_PROVIDER=openai`, `GUARD_API_KEY`, `GUARD_MODEL` (one that supports Structured Outputs). `GEMINI_EMBEDDING_MODEL` is optional; without it retrieval uses keywords. After editing knowledge files run `python rag_control_plane.py` to rebuild the index and the website JSON.

## Endpoints
| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | `{status, version}`, nothing else |
| `POST /api/chat` `{message}` | `{answer, mode, sources, navigation, notice, error}`; `mode` is `ai`, `portfolio`, `blocked` or `error` |
| `POST /api/memory/consent` `{consent}` | Opt in |
| `GET /api/memory/status`, `DELETE /api/memory` | Inspect, delete |
| `POST /api/conversation/clear` | Drop recent messages |
| `POST /api/pixelate` | Pixelator image processing |

The session id travels in the `X-Session-Id` header. The server issues it.

## Limits and storage
- Chat: 10 per minute, 100 per hour, 200 per day per IP, 2000 per day overall. Uploads: 6 per minute. All configurable.
- Limits and recent messages live in one process's memory. With several instances each counts separately and sessions do not follow the visitor; use a shared store before scaling out.
- SQLite holds only opted-in preferences (topic tags and answer length, 30 days), keyed by a hash of the session id. Message text is not written to disk or logs.

## Deploying
1. Run the backend behind HTTPS. Keep `DATABASE_PATH` on persistent disk if memory is enabled.
2. Set `CORS_ORIGINS` to the site's origin and `TRUSTED_PROXY_COUNT` to the number of proxies in front.
3. Build the frontend with `REACT_APP_BACKEND_URL` set to the backend origin (leave unset if both share an origin).
4. Set spending limits in both provider consoles.
