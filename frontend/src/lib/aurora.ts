// The aurora sky shared by the Editorial/Vista toggle (a still frame,
// t = 0) and the animated wallpaper of the desktop and login screen.

const bell = (x: number) => Math.exp(-x * x);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** RGB (may exceed 255) at x, y in 0..1; t in seconds sways the light. */
export function auroraSky(x: number, y: number, t = 0): [number, number, number] {
  const sway = (k: number, speed: number) => Math.sin(x * k + t * speed) - Math.sin(x * k);
  const drift = 0.05 * Math.sin(t * 0.23);
  const blue = clamp01(x * 1.4 - 0.28);
  const green = clamp01((y - 0.28) * 1.85 - 0.46 * x);
  const ray =
    bell((x - 0.51 - 0.085 * y - drift) * 26) + 0.6 * bell((x - 0.36 - 0.1 * y + drift) * 55);
  const curve = 0.72 - 0.53 * (x - 0.6) ** 2 + 0.035 * sway(3.4, 0.42);
  const line = bell((y - curve) * 63) * 0.5 + bell((y - curve) * 11) * 0.38;
  const sweep =
    0.845 + 0.23 * (x - 0.59) - 3.5 * Math.max(0, x - 0.59) ** 2 + 0.028 * sway(5.1, -0.31);
  const ribbon = bell((y - sweep) * 58) + 0.45 * bell((y - sweep) * 15);
  const gleam =
    bell((y - 0.74 - 0.18 * x) * 34) * (0.45 + 0.55 * bell((x - 0.55 - 4 * drift) * 5));
  const cyan = bell((y - 0.9) * 6) * blue;
  const light = bell((x - 0.56 - 3 * drift) * 6) * bell((y - 0.838) * 16);
  const bands = line + ribbon + gleam;
  return [
    6 + blue * 12 + green * 176 + bands * 57 + light * 165,
    102 + blue * 21 + green * 144 + ray * 22 + bands * 91 + cyan * 110 + light * 111,
    83 + blue * 100 - green * 46 + ray * 27 + bands * 65 + cyan * 102 + light * 158,
  ];
}
