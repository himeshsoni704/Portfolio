# Post-audit remediation

| Finding | Original state | Fix implemented | Files changed | Verification |
| --- | --- | --- | --- | --- |
| Résumé placeholder | `[ADD RESUME PDF]` | "Request CV" email link; one `cv` setting | `lib/site.ts`, `sections/Hero.tsx`, `world/apps.tsx` | Browser check |
| Chat fallback | Substring matches, silent canned replies | Whole-word intents, labelled notes, retry | `backend/offline.py`, `lib/offline.ts`, `lib/useRocky.ts` | pytest, browser check |
| Short timeout | 4 s | 45 s with cancel and retry | `lib/api.ts`, `lib/useRocky.ts` | Typecheck only; slow server not simulated |
| Thin project links and text | Missing links, "coming soon" | Repository links, detail pages | `data/projects.ts`, `sections/CurrentWork.tsx` | Browser check |
| 19 MB model | In `public/`, used only by unimported code | Moved to `assets/`, not shipped. Not compressed | `assets/rocky.glb` | Build |
| No rate limit | None | Per-IP and global limits | `backend/ratelimit.py`, `main.py` | pytest |
| `/api/status`, Mongo logs | Public status store | Removed; no conversation storage | `backend/main.py`, `memory.py` | pytest |
| Uploads | No limits | Size, pixel and type limits | `backend/pixelator.py`, `main.py` | `tests/test_uploads.py` |
| Private contact details | Published in the site and reports | Removed from current files | `lib/site.ts`, `world/apps.tsx` | Text search of source and build |
| README, generator files, unused code | Generator leftovers | Rewritten and removed | many | Clean install, build |
| Lockfile and pins | None, unpinned | `yarn.lock`, pinned requirements | `frontend/`, `backend/` | Frozen install from a clean copy |

## Test results
- Backend: 120 passed, 0 failed (also from a clean virtual environment). Providers are stubbed.
- Browser (`scripts/e2e.py`): 45 passed, 0 failed across 1920×1080, 1440×900, 1280×800, 1024×768 and 390×844.
- Typecheck and production build: passed.

## Dependency audit
- `yarn audit`: 114 advisories (3 critical, 68 high), all reached through `react-scripts`, which is build tooling and no longer maintained. Moving to Vite is the real fix.
- `pip-audit`: one advisory for `pillow 13.0.0` (ImageMath divide crash); no newer release was available. The app does not call ImageMath.

## Deployment checklist
- [ ] Commit `frontend/public/images/windfall-meadow.webp`
- [ ] Add keys, models and provider spending limits
- [ ] Test live answers and hostile prompts
- [ ] Set `CORS_ORIGINS`, `TRUSTED_PROXY_COUNT`, `REACT_APP_BACKEND_URL`
- [ ] Add your CV
