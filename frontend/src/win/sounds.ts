// ─────────────────────────────────────────────────────────────
// HIMESHOS SYSTEM SOUNDS — original Vista-style chimes,
// synthesized live with Web Audio (no copyrighted assets).
// Persisted mute toggle: localStorage 'himeshos-sound'.
// ─────────────────────────────────────────────────────────────

let ctx: AudioContext | null = null;

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem('himeshos-sound') !== 'off';
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean): void {
  try {
    localStorage.setItem('himeshos-sound', on ? 'on' : 'off');
  } catch {
    /* private mode — ignore */
  }
  window.dispatchEvent(new Event('himeshos-sound-change'));
}

function ac(): AudioContext | null {
  if (!isSoundOn()) return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(c: AudioContext, freq: number, t0: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// a small struck bell: bright attack, long ring
function bell(c: AudioContext, freq: number, t0: number, vol: number) {
  tone(c, freq, t0, 1.8, vol);
  tone(c, freq * 2.76, t0, 0.5, vol * 0.3);
  tone(c, freq * 5.4, t0, 0.18, vol * 0.12);
}

// startup — "tin, tin" over a soft swell (original composition)
export function playStartup(): void {
  const c = ac();
  if (!c) return;
  // Opened straight on the desktop, the browser holds audio until a click or key.
  if (c.state === 'suspended') {
    const wake = () => void c.resume();
    window.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });
  }
  const t = c.currentTime + 0.05;
  bell(c, 1318.5, t, 0.11); // E6
  bell(c, 1760, t + 0.24, 0.12); // A6
  tone(c, 220, t + 0.24, 2.6, 0.04, 'triangle'); // A3
  tone(c, 329.63, t + 0.4, 2.5, 0.045); // E4
  tone(c, 554.37, t + 0.56, 2.4, 0.04); // C♯5
}

// logout — descending settle
export function playLogout(): void {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + 0.05;
  tone(c, 698.46, t, 1.4, 0.068, 'sine');
  tone(c, 466.16, t + 0.24, 1.5, 0.062, 'sine');
  tone(c, 349.23, t + 0.48, 1.8, 0.058, 'triangle');
  tone(c, 233.08, t + 0.66, 2.2, 0.05, 'sine');
}