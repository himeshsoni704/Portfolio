import { useEffect, useRef } from 'react';

// ─────────────────────────────────────────────────────────────
// XENONITE ROCKY — the approved Rocky-FINAL ball, integrated.
// Hero: big ball TOP-RIGHT BEHIND frosted glass (canvas
// blur + frost sheen with a clear circle at the cursor, like
// the reel); hover near him and the frost clears, hand presses
// the lattice, cracks bloom. Scroll: as the clear screen comes
// he moves sideways into centre-right while the name block
// scrolls up out of his way, then rolls down, shrinking, fully
// visible. Settled: sits in the
// right corner (above the chatbot button) and waves twice with
// his right hand. Over the last viewport he rolls down and
// merges into the chatbot Rocky: this canvas fades out as he
// lands on the portrait, and the chatbot portrait takes over
// (pulse + wave via the 'rocky-merge' event). Scroll back up
// and he rolls back out and behind the glass. Pointer-events
// none throughout — never blocks the page.
// ─────────────────────────────────────────────────────────────

export default function XenoniteRocky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;

    let lastKey = '';
    let lastMergeKey = -1;
    import('./xenoniteEngine')
      .then(({ initXenonite }) => {
        if (cancelled) return undefined;
        return initXenonite(canvas, ({ prog, reveal, cx, cy, r, pointer, merge }) => {
      // Merge into the chatbot Rocky at the page bottom: fade
      // this canvas out over the last stretch of the merge and
      // tell the chatbot portrait how far in he is (quantised,
      // so idle frames dispatch nothing).
      const mergeKey = Math.round((merge ?? 0) * 200);
      if (mergeKey !== lastMergeKey) {
        lastMergeKey = mergeKey;
        const m = merge ?? 0;
        const fade = Math.min(1, Math.max(0, (m - 0.8) / 0.2));
        canvas.style.opacity = (1 - fade * fade * (3 - 2 * fade)).toFixed(3);
        window.dispatchEvent(new CustomEvent('rocky-merge', { detail: { merge: m } }));
      }
      const frost = frostRef.current;
      if (!frost) return;
      const amt = Math.max(0, 1 - prog * 2.2) * (1 - reveal * 0.85);
      // onFrame fires every tick; only touch style when the
      // quantised frost state actually changed (idle = no writes)
      const key = amt < 0.02 ? 'off'
        : [amt.toFixed(2), Math.round(cx), Math.round(cy), Math.round(r),
           pointer ? Math.round(pointer[0] / 4) : -1,
           pointer ? Math.round(pointer[1] / 4) : -1].join('|');
      if (key === lastKey) return;
      lastKey = key;
      if (amt < 0.02) {
        frost.style.opacity = '0';
        return;
      }
      frost.style.opacity = amt.toFixed(3);
      // sheen disc over the ball, clear circle at the cursor
      const px = pointer ? pointer[0] : cx;
      const py = pointer ? pointer[1] : cy;
      const mask =
        `radial-gradient(circle ${r * 1.02}px at ${cx}px ${cy}px, black 62%, transparent 78%)`;
      frost.style.maskImage = mask;
      (frost.style as CSSStyleDeclaration & { webkitMaskImage: string }).webkitMaskImage = mask;
      frost.style.background =
        `radial-gradient(circle 190px at ${px}px ${py}px, rgba(232,235,237,0) 0%, rgba(232,235,237,0.10) 55%, rgba(184,212,229,0.16) 100%),` +
        'linear-gradient(155deg, rgba(232,235,237,0.10), rgba(232,235,237,0.03) 48%, rgba(184,212,229,0.08) 100%)';
        });
      })
      .then((d) => {
        if (!d) return;
        if (cancelled) d();
        else destroy = d;
      })
      .catch(() => { /* model fetch failed — page works without him */ });

    return () => {
      cancelled = true;
      destroy?.();
      canvas.style.opacity = '';
      window.dispatchEvent(new CustomEvent('rocky-merge', { detail: { merge: 0 } }));
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-testid="xenonite-rocky"
        className="pointer-events-none fixed inset-0 z-[5]"
      />
      <div
        ref={frostRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[6]"
        style={{ opacity: 0, backdropFilter: 'blur(2px)', WebkitBackdropFilter: 'blur(2px)' }}
      />
    </>
  );
}
