import { useEffect, useId, useState } from 'react';

// ───────────────────────────────────────────────────────────
// ROCKY CHARACTER — rendered from Himesh's own textured Rocky
// model (the space-act GLB), inside his geodesic xenonite
// ball like the avatar: tan-brown cracked rock, teal patina,
// five limbs, one raised waving. Sprite frames (idle / wave /
// 4-frame walk) pre-rendered from the 3D model; CSS gives him
// the alive bob and wave-rock. No more drawn toy.
// ───────────────────────────────────────────────────────────

const FRAMES = {
  ballIdle: '/rocky/rocky-ball-idle.webp',
  ballWave: '/rocky/rocky-ball-wave.webp',
  idle: '/rocky/rocky-idle.webp',
  wave: '/rocky/rocky-wave.webp',
  walk: ['/rocky/rocky-walk0.webp', '/rocky/rocky-walk1.webp', '/rocky/rocky-walk2.webp', '/rocky/rocky-walk3.webp'],
};

export default function RockyCharacter({
  className = '',
  float = false,
  mode = 'idle',
  facing = 'center',
  waving = false,
  interactive = true,
  variant = 'ball',
}: {
  className?: string;
  float?: boolean;
  mode?: 'walk' | 'wave' | 'idle';
  facing?: 'left' | 'right' | 'center';
  waving?: boolean;
  interactive?: boolean;
  variant?: 'ball' | 'plain';
}) {
  const uid = useId().replace(/:/g, '');
  const isWave = waving || mode === 'wave';
  const isWalk = mode === 'walk' && !isWave;
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!isWalk) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const iv = setInterval(() => setFrame((f) => (f + 1) % 4), 170);
    return () => clearInterval(iv);
  }, [isWalk]);

  const src = isWalk
    ? FRAMES.walk[frame]
    : variant === 'ball'
      ? isWave
        ? FRAMES.ballWave
        : FRAMES.ballIdle
      : isWave
        ? FRAMES.wave
        : FRAMES.idle;

  return (
    <span
      className={`relative inline-block ${className} ${interactive ? 'cursor-pointer' : ''}`}
      role="img"
      aria-label="Rocky — a friendly five-limbed rock AI in his xenonite ball"
      style={facing === 'right' ? { transform: 'scaleX(-1)' } : undefined}
    >
      <style>{`
        @keyframes rk-bob-${uid}{0%,100%{transform:translateY(0) rotate(-1.2deg)}50%{transform:translateY(-3%) rotate(1.2deg)}}
        @keyframes rk-wave-rock-${uid}{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-4%) rotate(4.5deg)}}
        @keyframes rk-walk-bob-${uid}{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-3.5%) rotate(2deg)}}
        .rk-img-${uid}{animation:${isWave ? `rk-wave-rock-${uid} .55s ease-in-out infinite` : isWalk ? `rk-walk-bob-${uid} .68s ease-in-out infinite` : `rk-bob-${uid} 3.2s ease-in-out infinite`}}
        ${float ? `.rk-img-${uid}{animation-duration:4.5s}` : ''}
      `}</style>
      <img
        src={src}
        alt=""
        draggable={false}
        className={`rk-img-${uid} block h-full w-full select-none object-contain`}
      />
      {/* preload the other poses so swaps never flash */}
      <span aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0">
        <img src={FRAMES.ballWave} alt="" />
        <img src={FRAMES.ballIdle} alt="" />
        <img src={FRAMES.wave} alt="" />
      </span>
    </span>
  );
}
