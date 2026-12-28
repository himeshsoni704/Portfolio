// The only place that knows where the backend is. Empty = same origin.
// Local development: REACT_APP_BACKEND_URL=http://localhost:8000
export const API_BASE = `${(process.env.REACT_APP_BACKEND_URL ?? '').replace(/\/$/, '')}/api`;
export const CHAT_TIMEOUT_MS = Number(process.env.REACT_APP_CHAT_TIMEOUT_MS) || 45_000;
