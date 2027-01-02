import { useEffect, useRef } from 'react';

// The desktop wallpaper: a storm meadow whose grass sways in a light wind
// and bends where the mouse moves. Fireflies come out in night mode.
// The photo is drawn with object-fit: cover; a WebGL layer on top redraws it
// with the pixels below the horizon pushed sideways. Without WebGL the still
// photo remains. Reduced motion gets a still frame.

const SRC = '/meadow.jpg';
const HORIZON = 0.38; // fraction of the photo's height
const FLIES = 46;

const VERT = 'attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x+1.0, 1.0-p.y)*0.5; gl_Position = vec4(p,0.0,1.0); }';
const FRAG = `
precision mediump float;
varying vec2 v;
uniform sampler2D img;
uniform vec2 cover;   // visible share of the photo, per axis
uniform vec2 mouse;   // screen space 0..1
uniform float time, gust, lean, night, aspect;
const float HZ = ${HORIZON.toFixed(3)};
void main(){
  vec2 uv = (v - 0.5) * cover + 0.5;
  float depth = smoothstep(HZ, 0.95, uv.y);
  // slow wind: two waves rolling across the field
  float wind = sin(uv.x*9.0 - time*1.3 + uv.y*6.0)*0.6 + sin(uv.x*23.0 - time*2.4 - uv.y*14.0)*0.4;
  // the grass near the pointer bends with it and shivers
  vec2 d = (v - mouse) * vec2(aspect, 1.0);
  float near = exp(-dot(d,d) * 22.0);
  float flutter = sin(uv.x*70.0 + uv.y*45.0 - time*9.0);
  float dx = depth * (wind*0.0036 + lean*(0.006 + near*0.022) + gust*near*flutter*0.007);
  float dy = depth * abs(dx) * 0.35;
  vec3 c = texture2D(img, clamp(uv + vec2(-dx, -dy), 0.001, 0.999)).rgb;
  vec3 dark = c * mix(vec3(0.20,0.28,0.44), vec3(0.24,0.33,0.40), depth) + vec3(0.004,0.010,0.030);
  gl_FragColor = vec4(mix(c, dark, night), 1.0);
}`;

function startGrass(canvas: HTMLCanvasElement, image: HTMLImageElement) {
  const gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return null;
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const loc = {
    cover: u('cover'), mouse: u('mouse'), time: u('time'), gust: u('gust'),
    lean: u('lean'), night: u('night'), aspect: u('aspect'),
  };
  return { gl, loc };
}

const random = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export default function GrassWallpaper({ night = false }: { night?: boolean }) {
  const grassRef = useRef<HTMLCanvasElement>(null);
  const flyRef = useRef<HTMLCanvasElement>(null);
  const nightRef = useRef(night);
  const redraw = useRef<() => void>(() => {});
  nightRef.current = night;

  useEffect(() => {
    const grass = grassRef.current!;
    const flies = flyRef.current!;
    const ctx = flies.getContext('2d');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const image = new Image();
    let grassGl: ReturnType<typeof startGrass> = null;
    let raf = 0;
    let dead = false;
    let mix = nightRef.current ? 1 : 0;
    // pointer state: where it is, how much it has stirred the grass, and the sprung lean
    const m = { x: 0.5, y: 0.7, px: -1, gust: 0, push: 0, lean: 0, vel: 0 };
    let last = 0;

    const size = () => {
      const w = grass.clientWidth || window.innerWidth;
      const h = grass.clientHeight || window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      for (const c of [grass, flies]) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w, h };
    };
    let box = size();

    const drawFlies = (t: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, box.w, box.h);
      flies.dataset.lit = String(mix > 0.5 ? FLIES : 0);
      if (mix < 0.01) return;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < FLIES; i++) {
        const sp = 0.25 + random(i, 1) * 0.45;
        const x = (random(i, 2) + 0.03 * Math.sin(t * sp + i) + 0.015 * Math.sin(t * sp * 2.3 + i * 3)) * box.w;
        const y = (0.44 + random(i, 3) * 0.48 + 0.025 * Math.cos(t * sp * 1.4 + i * 2)) * box.h;
        // each one blinks on its own rhythm
        const blink = Math.pow(0.5 + 0.5 * Math.sin(t * (0.8 + random(i, 4) * 1.4) + i * 5), 2);
        const a = mix * (0.12 + 0.88 * blink);
        const r = (5 + random(i, 5) * 9) * (0.5 + (y / box.h) * 0.8);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(255,255,205,${a})`);
        g.addColorStop(0.18, `rgba(220,255,110,${a * 0.85})`);
        g.addColorStop(0.5, `rgba(160,230,60,${a * 0.22})`);
        g.addColorStop(1, 'rgba(120,200,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    };

    const draw = (t: number) => {
      drawFlies(t);
      if (!grassGl) return;
      const { gl, loc } = grassGl;
      const screen = box.w / box.h;
      const photo = image.width / image.height;
      gl.viewport(0, 0, grass.width, grass.height);
      gl.uniform2f(loc.cover, Math.min(1, screen / photo), Math.min(1, photo / screen));
      gl.uniform2f(loc.mouse, m.x, m.y);
      gl.uniform1f(loc.time, t);
      gl.uniform1f(loc.gust, m.gust);
      gl.uniform1f(loc.lean, m.lean);
      gl.uniform1f(loc.night, mix);
      gl.uniform1f(loc.aspect, screen);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const still = () => {
      mix = nightRef.current ? 1 : 0;
      draw(0);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 32) return; // about 30 frames a second
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      m.vel += ((m.push - m.lean) * 38 - m.vel * 5) * dt; // a damped spring, so blades swing back
      m.lean += m.vel * dt;
      m.push *= 0.88;
      m.gust *= 0.95;
      mix += ((nightRef.current ? 1 : 0) - mix) * 0.12;
      draw(now / 1000);
    };

    const onMove = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth;
      const dx = m.px < 0 ? 0 : x - m.px;
      m.px = x;
      m.x = x;
      m.y = e.clientY / window.innerHeight;
      m.push = Math.max(-1, Math.min(1, m.push + dx * 9));
      m.gust = Math.min(1, m.gust + Math.abs(dx) * 7 + 0.04);
    };
    const onResize = () => {
      box = size();
      if (reduced) still();
    };

    image.onload = () => {
      if (dead) return;
      grassGl = startGrass(grass, image);
      grass.dataset.sway = grassGl && !reduced ? 'on' : 'off';
      grass.style.opacity = grassGl ? '1' : '0';
      if (reduced) still();
    };
    image.src = SRC;
    window.addEventListener('resize', onResize);
    if (reduced) {
      redraw.current = still;
      still();
    } else {
      window.addEventListener('pointermove', onMove);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
    };
  }, []);

  useEffect(() => redraw.current(), [night]);

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true" data-testid="wallpaper">
      <img
        src={SRC}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{ filter: night ? 'brightness(0.3) saturate(0.8)' : undefined }}
      />
      <canvas ref={grassRef} data-testid="wallpaper-grass" className="absolute inset-0 h-full w-full" style={{ opacity: 0 }} />
      <canvas ref={flyRef} data-testid="wallpaper-fireflies" className="absolute inset-0 h-full w-full" />
    </div>
  );
}
