// The real Rocky model inside a xenonite lattice dome, drawn in the chat's
// circular portraits.
// mood 'idle': he stands in the dome, looking about.
// mood 'type': a laptop appears and his front limbs tap it; 'think' is faster.
// mood 'wave': he faces you and waves.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type Mood = 'idle' | 'type' | 'think' | 'wave';

const X = new THREE.Vector3(1, 0, 0);
const LIFT = -1; // sign of a rotation about a limb's local X that raises it

export default function RockyStage({ mood, onReady }: { mood: Mood; onReady: () => void }) {
  const ready = useRef(onReady);
  ready.current = onReady;
  const host = useRef<HTMLDivElement>(null);
  const moodRef = useRef(mood);
  moodRef.current = mood;
  const redraw = useRef<() => void>(() => {});
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current!;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setFailed(true);
      return;
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const w = el.clientWidth || 64;
    const h = el.clientHeight || 64;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio * 1.5, 3));
    renderer.setSize(w, h);
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xdde1e5, 5.6, 7.9); // fades the far side of the dome
    const camera = new THREE.PerspectiveCamera(24, w / h, 0.1, 30);
    camera.position.set(0, 0.7, 6.4);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8a7c, 2.4));
    const key = new THREE.DirectionalLight(0xfff2e0, 3.6);
    key.position.set(-3, 3, 2);
    scene.add(key);

    // the dome: struts and joints of a once-subdivided icosahedron, faint panels
    const dome = new THREE.Group();
    const shell = new THREE.IcosahedronGeometry(1.3, 1);
    const strut = new THREE.MeshStandardMaterial({ color: 0x2b3138, roughness: 0.35, metalness: 0.6 });
    const points = shell.getAttribute('position');
    const corner = (i: number) => new THREE.Vector3().fromBufferAttribute(points, i);
    const name = (v: THREE.Vector3) => v.toArray().map((c) => c.toFixed(3)).join();
    const seen = new Set<string>();
    const joint = new THREE.SphereGeometry(0.036, 8, 8);
    const up = new THREE.Vector3(0, 1, 0);
    for (let f = 0; f < points.count; f += 3) {
      for (let e = 0; e < 3; e++) {
        const a = corner(f + e);
        const b = corner(f + ((e + 1) % 3));
        const id = [name(a), name(b)].sort().join('|');
        if (seen.has(id)) continue;
        seen.add(id);
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, a.distanceTo(b), 5), strut);
        rod.position.copy(a).add(b).multiplyScalar(0.5);
        rod.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
        dome.add(rod);
        for (const v of [a, b]) {
          if (seen.has(name(v))) continue;
          seen.add(name(v));
          const ball = new THREE.Mesh(joint, strut);
          ball.position.copy(v);
          dome.add(ball);
        }
      }
    }
    dome.add(new THREE.Mesh(shell, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false })));
    dome.rotation.set(0.14, 0.23, -0.14);
    scene.add(dome);

    // laptop: base, keys, and a lid whose screen shows scrolling lines
    const metal = new THREE.MeshStandardMaterial({ color: 0x3c434b, roughness: 0.45, metalness: 0.5, fog: false });
    const laptop = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.72), metal);
    laptop.add(base);
    const keys = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.012, 0.44), new THREE.MeshStandardMaterial({ color: 0x101214, fog: false }));
    keys.position.set(0, 0.036, -0.06);
    laptop.add(keys);
    const code = document.createElement('canvas');
    code.width = 128;
    code.height = 84;
    const pen = code.getContext('2d')!;
    const texture = new THREE.CanvasTexture(code);
    texture.colorSpace = THREE.SRGBColorSpace;
    const drawCode = (line: number) => {
      pen.fillStyle = '#0b1620';
      pen.fillRect(0, 0, 128, 84);
      for (let i = 0; i < 9; i++) {
        const n = i + line;
        pen.fillStyle = n % 4 ? '#b8d4e5' : '#7fd6a8';
        pen.fillRect(8 + (n % 3) * 10, 7 + i * 8, 24 + ((n * 37) % 70), 3);
      }
      texture.needsUpdate = true;
    };
    drawCode(0);
    const lid = new THREE.Group();
    lid.add(new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.04), metal));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.64), new THREE.MeshBasicMaterial({ map: texture, fog: false }));
    screen.position.z = -0.022;
    screen.rotation.y = Math.PI;
    lid.add(screen);
    lid.position.set(0, 0.38, 0.42);
    lid.rotation.x = 0.28;
    laptop.add(lid);
    laptop.position.set(0.34, -0.55, 1.02);
    laptop.rotation.y = 2.45; // screen half towards you
    laptop.scale.setScalar(0.8);

    const desk = new THREE.Group(); // the laptop stays put, and shows only while he works
        desk.add(laptop);
    scene.add(desk);

    let limbs: THREE.Bone[] = [];
    let rest: THREE.Quaternion[] = [];
    let body: THREE.Object3D | undefined;
    let raf = 0;
    const spin = new THREE.Group(); // Rocky turns on his own to wave
    scene.add(spin);
    let gone = false;
    let turn = 0.15;
    let waveMix = 0;
    let typeMix = 0;
    let line = 0;
    let last = performance.now();

    const bend = (i: number, angle: number) => limbs[i]?.quaternion.copy(rest[i]).multiply(new THREE.Quaternion().setFromAxisAngle(X, LIFT * angle));

    const frame = (now: number) => {
      const t = now / 1000;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const m = moodRef.current;
      const busy = m === 'type' || m === 'think';
      const ease = still ? 1 : 1 - Math.exp(-dt * 8);
      waveMix += ((m === 'wave' ? 1 : 0) - waveMix) * ease;
      typeMix += ((busy ? 1 : 0) - typeMix) * ease;
      // facing you when idle or waving, turned to the laptop while working
      const look = m === 'idle' && !still ? Math.sin(t * 0.7) * 0.22 : 0;
      turn += ((busy ? 0.55 : 0.15) + look - turn) * ease;
      desk.visible = typeMix > 0.05;
      laptop.scale.setScalar(0.8 * Math.max(0.01, typeMix));
      spin.rotation.y = turn;
      const speed = m === 'think' ? 24 : 17;
      // limb0 and limb1 type; limb2 is the side limb, so it reads clearly as a wave
      bend(0, typeMix * (0.3 + 0.16 * Math.max(0, Math.sin(t * speed))));
      bend(1, typeMix * (0.3 + 0.16 * Math.max(0, Math.sin(t * speed + Math.PI))));
      bend(2, waveMix * (1.7 + 0.45 * Math.sin(t * 9)));
      // idle: now and then a back limb shifts, as if settling
      const shift = still || busy ? 0 : Math.max(0, Math.sin(t * 1.1)) ** 4 * 0.22;
      bend(3, shift);
      bend(4, still || busy ? 0 : Math.max(0, Math.sin(t * 1.1 + 2.4)) ** 4 * 0.22);
      if (body) body.rotation.x = typeMix * 0.07;
      if (busy && Math.floor(t * 7) !== line) drawCode((line = Math.floor(t * 7)));
      renderer.render(scene, camera);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!document.hidden) frame(now);
    };

    new GLTFLoader().load(
      `${process.env.PUBLIC_URL || ''}/models/rocky-rigged.glb`,
      (gltf) => {
        if (gone) return;
        const rocky = gltf.scene;
        rocky.traverse((o) => {
          o.frustumCulled = false;
          const limb = /^limb(\d)$/.exec(o.name);
          if (limb) limbs[Number(limb[1])] = o as THREE.Bone;
          if (o.name === 'body') body = o;
          // lift the shadows so he reads against the dark panel
          const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (mat?.map) {
            mat.emissiveMap = mat.map;
            mat.emissive.set(0x3a2a1c);
            mat.color.setRGB(1, 0.78, 0.55);
            mat.fog = false;
          }
        });
        rest = limbs.map((l) => l.quaternion.clone());
        spin.add(rocky);
        ready.current();
        if (still) {
          redraw.current = () => frame(performance.now());
          redraw.current();
        } else raf = requestAnimationFrame(loop);
      },
      undefined,
      () => !gone && setFailed(true),
    );

    return () => {
      gone = true;
      redraw.current = () => {};
      cancelAnimationFrame(raf);
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        (mesh.material as THREE.Material | undefined)?.dispose();
      });
      texture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  // with reduced motion there is no loop: show each new pose once
  useEffect(() => redraw.current(), [mood]);

  if (failed) return null; // the still picture underneath stays
  return <div ref={host} aria-hidden="true" data-testid="rocky-stage" data-mood={mood} className="h-full w-full" />;
}
