// Chat logic for Rocky: talks to the backend, never fakes a live answer, and
// falls back to the portfolio notes only when there is no server to talk to
// or the visitor asks for it. The server holds the conversation history.
import { useRef, useState } from 'react';
import { API_BASE, CHAT_TIMEOUT_MS } from './api';
import { offlineAnswer } from './offline';

export type Msg = {
  role: 'user' | 'rocky';
  text: string;
  label?: string;
  sources?: string[];
  notice?: string;
  retry?: string; // message to send again
};

const ACTIONS = ['OPEN_CURRENT_WORK', 'OPEN_RESEARCH_LAB', 'OPEN_PROJECTS', 'OPEN_SKILLS', 'OPEN_EDUCATION', 'OPEN_CREATIVE_STUDIO', 'OPEN_EXPERIMENTS', 'OPEN_CONTACT'] as const;
const SECTION: Record<string, string> = { OPEN_CURRENT_WORK: 'now', OPEN_RESEARCH_LAB: 'research', OPEN_PROJECTS: 'work', OPEN_SKILLS: 'toolkit', OPEN_EDUCATION: 'education', OPEN_CREATIVE_STUDIO: 'photography', OPEN_EXPERIMENTS: 'research', OPEN_CONTACT: 'contact' };
const APP: Record<string, string> = { OPEN_CURRENT_WORK: 'investigating', OPEN_RESEARCH_LAB: 'investigating', OPEN_PROJECTS: 'built', OPEN_SKILLS: 'skills', OPEN_EDUCATION: 'timeline', OPEN_CREATIVE_STUDIO: 'pictures', OPEN_EXPERIMENTS: 'experiments', OPEN_CONTACT: 'contact' };

/** Only the fixed actions above do anything; anything else is ignored. */
export function navigate(action: unknown, desktop: boolean) {
  if (!ACTIONS.includes(action as (typeof ACTIONS)[number])) return;
  const a = action as string;
  if (desktop) window.dispatchEvent(new CustomEvent('himeshos-open', { detail: APP[a] }));
  else document.getElementById(SECTION[a])?.scrollIntoView({ behavior: 'smooth' });
}

export function useRocky(desktop: boolean, greeting: string) {
  const [messages, setMessages] = useState<Msg[]>([{ role: 'rocky', text: greeting }]);
  const [typing, setTyping] = useState(false);
  const [remember, setRemember] = useState(false);
  const session = useRef('');
  const abort = useRef<AbortController | null>(null);
  const lastTitle = useRef<string>();

  const headers = () => ({ 'Content-Type': 'application/json', ...(session.current ? { 'X-Session-Id': session.current } : {}) });
  const add = (m: Msg) => setMessages((all) => [...all, m]);

  const fromNotes = (message: string) => {
    const found = offlineAnswer(message, lastTitle.current);
    lastTitle.current = found.sources[0] ?? lastTitle.current;
    add({ role: 'rocky', text: found.answer, sources: found.sources, label: 'Portfolio notes · no AI' });
    navigate(found.navigation, desktop);
  };

  const send = async (text: string) => {
    const message = text.trim().slice(0, 2000);
    if (!message || typing) return;
    add({ role: 'user', text: message });
    setTyping(true);
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CHAT_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE}/chat`, { method: 'POST', headers: headers(), body: JSON.stringify({ message }), signal: controller.signal });
      // A static host with no backend answers 404/405 or with an HTML page.
      if (res.status === 404 || res.status === 405 || (res.ok && !res.headers.get('content-type')?.includes('json'))) return fromNotes(message);
      const data = await res.json().catch(() => null);
      if (res.status === 429) {
        const wait = res.headers.get('Retry-After');
        return add({ role: 'rocky', text: `That is a lot of questions. Please try again ${wait ? `in ${wait} seconds` : 'shortly'}.`, retry: message });
      }
      if (!res.ok || typeof data?.answer !== 'string') return add({ role: 'rocky', text: (typeof data?.detail === 'string' && data.detail) || 'Something went wrong on the server.', retry: message });
      session.current = res.headers.get('X-Session-Id') ?? session.current;
      add({
        role: 'rocky',
        text: data.answer,
        sources: (data.sources ?? []).map((s: { title: string }) => s.title),
        notice: data.notice ?? undefined,
        label: data.mode === 'ai' ? 'Live AI' : data.mode === 'portfolio' ? 'Portfolio notes · no AI' : undefined,
        retry: data.mode === 'error' ? message : undefined,
      });
      navigate(data.navigation?.action, desktop);
    } catch {
      add({ role: 'rocky', text: controller.signal.aborted && !timedOut ? 'Cancelled.' : timedOut ? 'That took too long.' : 'I cannot reach the server.', retry: message });
    } finally {
      window.clearTimeout(timer);
      setTyping(false);
    }
  };

  const call = (path: string, init: RequestInit) => fetch(`${API_BASE}${path}`, { ...init, headers: headers() });

  const clear = () => {
    abort.current?.abort();
    setMessages([{ role: 'rocky', text: greeting }]);
    lastTitle.current = undefined;
    if (session.current) call('/conversation/clear', { method: 'POST' }).catch(() => {});
  };

  const toggleRemember = async (on: boolean) => {
    try {
      const res = on ? await call('/memory/consent', { method: 'POST', body: JSON.stringify({ consent: true }) }) : await call('/memory', { method: 'DELETE' });
      if (!res.ok) throw new Error();
      session.current = res.headers.get('X-Session-Id') ?? session.current;
      setRemember(on);
    } catch {
      add({ role: 'rocky', text: on ? 'I could not turn saved preferences on.' : 'I could not delete the saved preferences. Please try again.' });
    }
  };

  return { messages, typing, send, clear, cancel: () => abort.current?.abort(), fromNotes, remember, toggleRemember };
}
