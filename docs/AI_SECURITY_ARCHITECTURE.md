# AI security architecture

No filter stops every prompt injection or jailbreak. The design limits what a successful one could do.

## What Rocky cannot do
It has no tools, file access, database queries or write actions. It can only see public portfolio text. The one side effect is navigation, chosen from eight fixed actions and checked again in the browser.

## Pipeline
1. Validate size and shape; rate limit.
2. Normalise text; pattern checks, including base64, look-alike letters and spaced-out phrases.
3. Independent guard model (separate provider, key and prompt): `ALLOW`, `REVIEW` (notes only) or `BLOCK`.
4. Retrieve only public, active, curated chunks; re-screen them; cap size; wrap them in random delimiters as data.
5. Gemini, with the versioned prompt `prompts/rocky_system.md` and a per-request canary.
6. Output checks (prompt leak, secrets, unsafe links, HTML) and a second guard call.

If the guard is required and unavailable, the visitor gets portfolio notes, not an unscreened model answer. The browser renders answers as plain text.

## Data sent to third parties
With live AI on, messages go to Google and to the guard provider. The chat panel says so.

## Tested and not tested
Tests use stand-ins for both providers. Real Gemini and guard behaviour has **not** been tested, because no keys were available. Before launch, run the prompts in `backend/tests/test_prompt_injection.py` against the live setup, plus your own.

## Residual risks
New phrasings or languages can pass the patterns. The guard can be wrong. The model can state something not in the notes. Per-IP limits can be bypassed with many addresses; provider spending caps are the backstop.
