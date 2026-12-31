import { useEffect, useState } from 'react';

export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  return now;
}

// Like useNow, but every frame so the second hand sweeps.
// Reduced motion steps once a second instead.
function useSweep() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const iv = setInterval(() => setNow(new Date()), 1000);
      return () => clearInterval(iv);
    }
    let raf = requestAnimationFrame(function tick() {
      setNow(new Date());
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  return now;
}

// "Classic White" from Himesh's Vista clock widget pack.
export default function ClockGadget() {
  const now = useSweep();
  const s = now.getSeconds() + now.getMilliseconds() / 1000;
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + now.getMinutes() / 60;
  const turn = (deg: number) => `rotate(${deg.toFixed(2)} 60 60)`;

  return (
    <svg
      viewBox="0 0 120 120"
      width="150"
      height="150"
      className="mx-auto block"
      style={{ filter: 'drop-shadow(8px 16px 18px rgba(0,0,0,0.56)) drop-shadow(2px 4px 5px rgba(0,0,0,0.42))' }}
      role="img"
      aria-label={`Clock showing ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
      data-testid="clock-gadget"
    >
      <defs>
        <filter id="clock-hand-shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="120" height="120">
          <feDropShadow dx="1.8" dy="2.6" stdDeviation="1.4" floodColor="rgba(0,0,0,0.48)" />
        </filter>
        <radialGradient id="clock-recess" cx="50%" cy="50%" r="50%">
          <stop offset="86%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(15,23,42,0.28)" />
        </radialGradient>
        <linearGradient id="clock-glass" x1="15%" y1="0%" x2="75%" y2="80%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.46)" />
          <stop offset="42%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="56.5" fill="#1f242a" stroke="#090c10" strokeWidth="1.3" />
      <circle cx="60" cy="60" r="51.5" fill="none" stroke="#cbd5e1" strokeWidth="0.9" />
      <circle cx="60" cy="60" r="50.5" fill="#fcfdff" />
      <circle cx="60" cy="60" r="50.5" fill="url(#clock-recess)" />
      {Array.from({ length: 60 }, (_, i) => (
        <line key={i} x1="60" y1="14.5" x2="60" y2="11.8" stroke="#1e293b" strokeWidth={i % 5 === 0 ? 1.5 : 0.55} strokeLinecap="round" transform={turn(i * 6)} />
      ))}
      {Array.from({ length: 12 }, (_, i) => {
        const a = ((i + 1) * 30 - 90) * (Math.PI / 180);
        return (
          <text key={i} x={(60 + Math.cos(a) * 36.5).toFixed(1)} y={(64.4 + Math.sin(a) * 36.5).toFixed(1)} textAnchor="middle" fontFamily='Georgia, "Times New Roman", serif' fontSize="13" fontWeight="500" fill="#111827">
            {i + 1}
          </text>
        );
      })}
      <g filter="url(#clock-hand-shadow)">
        <line x1="60" y1="64" x2="60" y2="32" stroke="#18181b" strokeWidth="3.2" strokeLinecap="round" transform={turn(h * 30)} />
        <line x1="60" y1="66" x2="60" y2="19" stroke="#09090b" strokeWidth="2.1" strokeLinecap="round" transform={turn(m * 6)} />
        <line x1="60" y1="72" x2="60" y2="16" stroke="#dc2626" strokeWidth="1.15" transform={turn(s * 6)} />
      </g>
      <circle cx="60" cy="60" r="3" fill="#111827" />
      <ellipse cx="55" cy="34" rx="34" ry="18" transform="rotate(-18 55 34)" fill="url(#clock-glass)" pointerEvents="none" />
      <path d="M22,86 A48,48 0 0,0 96,76 A52,44 0 0,1 22,86 Z" fill="rgba(255,255,255,0.14)" pointerEvents="none" />
    </svg>
  );
}
