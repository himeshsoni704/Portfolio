import { useEffect, useState } from 'react';

export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  return now;
}

// Digital clock widget: large red time, date bottom right, dark
// pinstripe face. After github.com/emretulek/Clock (own markup).
export default function ClockGadget() {
  const now = useNow();
  return (
    <div
      className="rounded-[4px] border border-black/70 px-2.5 pb-2 pt-4 shadow-[0_10px_28px_rgba(2,24,52,0.45)]"
      style={{ background: 'repeating-linear-gradient(135deg, #252525 0 2px, #191919 2px 4px)' }}
      data-testid="clock-gadget"
    >
      <p
        className="text-center text-[34px] leading-none tabular-nums"
        style={{ color: '#b01212', fontFamily: '"Segoe UI", system-ui, sans-serif' }}
      >
        {now.toLocaleTimeString('en-GB')}
      </p>
      <p className="mt-3 text-right text-[10px]" style={{ color: '#bc8f8f' }}>
        {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
      </p>
    </div>
  );
}
