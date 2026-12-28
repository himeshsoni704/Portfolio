# Content guide

Content lives in **two places**. A fact that appears in both has to be changed in both.

| To change | Edit |
| --- | --- |
| Rocky's answers, "Currently working on", project detail pages, skills and education on the landing page | `backend/knowledge/*.md`, then `python rag_control_plane.py` |
| Other landing sections | `frontend/src/data/`, `frontend/src/sections/` |
| Desktop apps and files | `frontend/src/data/`, `frontend/src/world/` |
| Email, links, CV | `frontend/src/lib/site.ts` |
| Offline intent keywords | `backend/knowledge/intents.json` |

## Adding a CV
Put the PDF in `frontend/public/`, set `cv: '/your-file.pdf'` in `lib/site.ts`, rebuild. Until then the site shows "Request CV", which emails you.

## Adding photos
`frontend/src/data/photography.ts` has six empty slots. The gallery component needs no change.

## Rules
Only write what you can back up. State the status of unfinished work. Do not add private details such as a phone number: everything here ships to visitors.
