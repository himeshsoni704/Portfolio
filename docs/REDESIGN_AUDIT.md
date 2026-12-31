# Redesign audit

Base: `feature/rocky-xenonite-scroll` at `84dcd9f`.

## Kept
The editorial landing page (used as the Professional view), the Vista desktop with its icons, sidebar and windows, the Windows Photo Gallery, Pixelator and the Rocky chat's look.

## Problems found
| Problem | Effect |
| --- | --- |
| Clean install failed to build because of the `ajv` resolution | Could not deploy from a fresh clone |
| `rocky-rigged.glb` and the two Rocky ball images were never committed | Rocky missing. Fixed: recovered from the owner's preview file |
| `frontend/public/images/windfall-meadow.webp` was never committed | Resolved: the desktop now uses a generated aurora wallpaper, so the file is no longer used |
| Retinopathy 97.4% shown as the clean-image result; the public repo README gives it for blur near the lesion | Wrong research claim |
| Private contact details published | Privacy |
| Chat: 4 s timeout, silent canned replies, substring intent matching, old `/api/rocky` service | Unreliable answers |
| No current-work, skills or education summary on the landing page | Slow for a recruiter |
| Visible `[ADD ...]` placeholders | Looks unfinished |
