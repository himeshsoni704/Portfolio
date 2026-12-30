// Reveals a reply a few characters at a time. Screen readers get the whole text
// at once, and reduced-motion visitors see it immediately.
import { useEffect, useRef, useState } from 'react';

export default function TypedText({ text, onStep, onDone }: { text: string; onStep: () => void; onDone: () => void }) {
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [n, setN] = useState(still ? text.length : 0);
  const callbacks = useRef({ onStep, onDone });
  callbacks.current = { onStep, onDone };

  useEffect(() => {
    if (still) {
      callbacks.current.onDone();
      return;
    }
    let shown = 0;
    // long answers go faster so none takes more than about four seconds
    const stride = Math.max(1, Math.ceil(text.length / 220));
    const timer = window.setInterval(() => {
      shown = Math.min(text.length, shown + stride);
      setN(shown);
      callbacks.current.onStep();
      if (shown >= text.length) {
        window.clearInterval(timer);
        callbacks.current.onDone();
      }
    }, 18);
    return () => window.clearInterval(timer);
  }, [text, still]);

  if (n >= text.length) return <>{text}</>;
  return (
    <>
      <span aria-hidden="true">{text.slice(0, n)}▍</span>
      <span className="sr-only">{text}</span>
    </>
  );
}
