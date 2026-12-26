import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type DragEvent,
} from 'react';
import type { WarmToneId } from '../data/languages';
import {
  CANVAS_BG,
  CANVAS_W,
  LINE_HEIGHT,
  buildMaskOnly,
  buildPortraitLayers,
  createCanvas,
  createSampleSource,
  type PortraitLayers,
  type WordEntry,
} from '../utils/portraitEngine';

export interface PortraitStageHandle {
  replay: () => void;
  exportPng: () => Promise<boolean>;
}

interface PortraitStageProps {
  sourceImage: CanvasImageSource | null;
  sourceSize: { width: number; height: number } | null;
  toneId: WarmToneId;
  who: string;
  lines: string;
  forceReveal: boolean;
  onUserInteract: () => void;
  onDropFile: (file: File) => void;
  onLanguageHover: (language: string | null) => void;
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * v * (v * (v * 6 - 15) + 10);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const PortraitStage = forwardRef<PortraitStageHandle, PortraitStageProps>(
  function PortraitStage(
    {
      sourceImage,
      sourceSize,
      toneId,
      who,
      lines,
      forceReveal,
      onUserInteract,
      onDropFile,
      onLanguageHover,
    },
    ref
  ) {
    const stageRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const tagRef = useRef<HTMLDivElement | null>(null);
    const spotRef = useRef<HTMLCanvasElement | null>(null);

    const [dragging, setDragging] = useState(false);
    const [stageRatio, setStageRatio] = useState(960 / 1120);

    // Refs to keep the 60fps animation loop decoupled from React re-renders
    const layersRef = useRef<PortraitLayers | null>(null);
    const maskRef = useRef<{
      sourceKey: CanvasImageSource | null;
      mask: HTMLCanvasElement;
      rows: WordEntry[][];
      height: number;
      ratio: number;
    } | null>(null);
    const sampleRef = useRef<HTMLCanvasElement | null>(null);
    const whoRef = useRef(who);
    const linesRef = useRef(lines);
    const forceRevealRef = useRef(forceReveal);
    const onLangRef = useRef(onLanguageHover);
    const lastLangRef = useRef<string | null>(null);

    const animRef = useRef({
      start: 0,
      last: 0,
      idleFrom: 0,
      power: 0,
      rv: 0,
      shown: 0,
      cam: { x: 0.5, y: 0.42, z: 6 },
      pointer: { x: 0.5, y: 0.5, down: false, over: false },
      light: { x: 0.5, y: 0.5 },
    });

    whoRef.current = who;
    linesRef.current = lines;
    forceRevealRef.current = forceReveal;
    onLangRef.current = onLanguageHover;

    // Reset idle timer whenever the user types
    useEffect(() => {
      animRef.current.idleFrom = performance.now();
    }, [who, lines]);

    // Build or re-grade the warm-tone portrait whenever image or tone changes
    useEffect(() => {
      const img = sourceImage ?? sampleRef.current ?? (sampleRef.current = createSampleSource());
      const iw = sourceSize?.width ?? (img instanceof HTMLCanvasElement ? img.width : 960);
      const ih = sourceSize?.height ?? (img instanceof HTMLCanvasElement ? img.height : 1120);

      const isNewImage = !maskRef.current || maskRef.current.sourceKey !== img;
      const ratio = Math.min(1.25, Math.max(0.66, iw / ih));

      const maskData = isNewImage
        ? { sourceKey: img, ...buildMaskOnly(ratio) }
        : maskRef.current!;

      maskRef.current = maskData;

      const layers = buildPortraitLayers(img, iw, ih, toneId, {
        mask: maskData.mask,
        rows: maskData.rows,
        height: maskData.height,
        ratio: maskData.ratio,
      });

      layersRef.current = layers;
      setStageRatio(layers.ratio);

      if (isNewImage) {
        const now = performance.now();
        animRef.current.start = now;
        animRef.current.idleFrom = now;
        animRef.current.cam.z = 6;
        animRef.current.rv = 0;
        animRef.current.shown = 0;
      }
    }, [sourceImage, sourceSize, toneId]);

    useImperativeHandle(ref, () => ({
      replay() {
        const now = performance.now();
        animRef.current.start = now;
        animRef.current.idleFrom = now;
        animRef.current.cam.z = 6;
        animRef.current.rv = 0;
        animRef.current.shown = 0;
      },
      async exportPng() {
        const layers = layersRef.current;
        if (!layers) return false;

        // Export crisp full-resolution warm-tone portrait
        const out = createCanvas(CANVAS_W, layers.height);
        const g = out.getContext('2d');
        if (!g) return false;
        g.drawImage(layers.toneLayer, 0, 0);

        return new Promise<boolean>((resolve) => {
          out.toBlob((blob) => {
            if (!blob) {
              resolve(false);
              return;
            }
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `lovetype-${toneId}.png`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            resolve(true);
          }, 'image/png');
        });
      },
    }));

    // Main canvas render loop + resize observer
    useEffect(() => {
      const stage = stageRef.current;
      const cv = canvasRef.current;
      if (!stage || !cv) return;

      const ctx = cv.getContext('2d');
      if (!ctx) return;

      if (!spotRef.current) {
        spotRef.current = createCanvas(1, 1);
      }
      const spot = spotRef.current;
      const sc = spot.getContext('2d');
      if (!sc) return;

      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const syncSize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2.25);
        const w = Math.max(1, Math.round(stage.clientWidth * dpr));
        const h = Math.max(1, Math.round(stage.clientHeight * dpr));
        if (cv.width !== w || cv.height !== h) {
          cv.width = spot.width = w;
          cv.height = spot.height = h;
        }
      };

      const observer = new ResizeObserver(syncSize);
      observer.observe(stage);
      syncSize();

      const paint = (
        g: CanvasRenderingContext2D,
        pic: HTMLCanvasElement,
        t: number,
        H: number,
        cam: { x: number; y: number; z: number },
        power: number
      ) => {
        const s = (cv.width / CANVAS_W) * cam.z;
        const ox = cam.x * (CANVAS_W - CANVAS_W / cam.z);
        const oy = cam.y * (H - H / cam.z);
        g.setTransform(s, 0, 0, s, -ox * s, -oy * s);
        for (let y = 0; y < H; y += 22) {
          const h = Math.min(23, H - y);
          const dx = calm ? 0 : Math.sin(t * 0.9 + y * 0.014) * 3 * power;
          g.drawImage(pic, 0, y, CANVAS_W, h, dx, y, CANVAS_W, h);
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
      };

      const renderLens = (
        t: number,
        R: number,
        layers: PortraitLayers,
        cam: { x: number; y: number; z: number },
        light: { x: number; y: number },
        power: number
      ) => {
        const H = layers.height;
        const s = (cv.width / CANVAS_W) * cam.z;
        const ox = cam.x * (CANVAS_W - CANVAS_W / cam.z);
        const oy = cam.y * (H - H / cam.z);
        const lx = ox + (light.x * CANVAS_W) / cam.z;
        const ly = oy + (light.y * H) / cam.z;

        const near: Array<[number, number, number, number, number, number]> = [];
        ctx.setTransform(s, 0, 0, s, -ox * s, -oy * s);

        const shade = ctx.createRadialGradient(lx, ly, 0, lx, ly, R);
        shade.addColorStop(0, `rgba(0,0,0,${0.78 * power})`);
        shade.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shade;
        ctx.fillRect(lx - R, ly - R, R * 2, R * 2);

        const lastRow = Math.min(layers.rows.length - 1, ((ly + R) / LINE_HEIGHT) | 0);
        const firstRow = Math.max(0, ((ly - R) / LINE_HEIGHT) | 0);

        for (let r = firstRow; r <= lastRow; r++) {
          const cy = r * LINE_HEIGHT + LINE_HEIGHT / 2;
          for (const [end, , x] of layers.rows[r]) {
            const from = Math.max(0, x);
            const w = Math.min(CANVAS_W, end) - from;
            const cx = from + w / 2;
            const q = 1 - Math.hypot(cx - lx, cy - ly) / R;
            if (q > 0 && w > 0) {
              near.push([q * q * (3 - 2 * q), from, w, cx, cy, r]);
            }
          }
        }

        near.sort((a, b) => a[0] - b[0]);
        for (const [f, x, w, cx, cy, r] of near) {
          const k = f * power;
          const z = 1 + 0.72 * k;
          const push = 1 + 0.28 * k;
          const slide = calm ? 0 : Math.sin(t * 1.1 + r * 1.7) * 5 * k;
          ctx.drawImage(
            layers.inkLayer,
            x,
            r * LINE_HEIGHT,
            w,
            LINE_HEIGHT,
            lx + (cx - lx) * push + slide - (w * z) / 2,
            ly + (cy - ly) * push - (LINE_HEIGHT * z) / 2,
            w * z,
            LINE_HEIGHT * z
          );
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      };

      const renderReveal = (w: number, h: number, rv: number, shown: number) => {
        const a = ease(clamp((rv - 0.3) / 0.7));
        if (!a) return;
        const name = whoRef.current.trim() || 'I love you';
        const list = linesRef.current
          .split('\n')
          .map((v) => v.trim())
          .filter(Boolean);

        ctx.save();
        ctx.globalAlpha = a * 0.68;
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';

        const write = (text: string, y: number, size: number, alpha: number, serif = false) => {
          const family = serif
            ? '"Cormorant Garamond", Georgia, serif'
            : '"Plus Jakarta Sans", system-ui, sans-serif';
          const weight = serif ? '600' : '500';
          ctx.font = `${weight} ${size}px ${family}`;
          const measured = Math.max(1, ctx.measureText(text).width);
          const fit = Math.min(1, (w * 0.86) / measured);
          ctx.font = `${weight} ${size * fit}px ${family}`;
          ctx.globalAlpha = a * alpha;
          ctx.fillText(text, w / 2, y);
        };

        write(name, h * (list.length ? 0.32 : 0.5), w * 0.16, 1, true);

        if (list.length) {
          const pos = Math.max(0, shown - 1.2) / 3.2;
          const i = Math.floor(pos);
          const at = i + ease(clamp((pos - i - 0.7) / 0.3));
          for (let n = Math.max(0, i - 1); n <= i + 2; n++) {
            const d = n - at;
            if (d < -1.3 || d > 2.3) continue;
            const near = Math.max(0, 1 - Math.abs(d));
            write(
              list[n % list.length],
              h * 0.6 + d * w * 0.105,
              w * (0.048 + 0.016 * near),
              Math.max(0, 0.28 + 0.72 * near - (d < 0 ? -d * 0.2 : 0)),
              false
            );
          }
        }
        ctx.restore();
      };

      let raf = 0;
      const frame = (now: number) => {
        raf = window.requestAnimationFrame(frame);
        const layers = layersRef.current;
        if (!layers) return;

        const st = animRef.current;
        const dt = Math.min(0.05, (now - st.last) / 1000 || 0);
        st.last = now;

        const t = now / 1000;
        const active = st.pointer.down || st.pointer.over;
        const follow = (sec: number) => 1 - Math.exp(-dt / sec);
        const intro = clamp((now - st.start) / 4200);

        if (active && st.power < 0.02) {
          st.light.x = st.pointer.x;
          st.light.y = st.pointer.y;
        }
        st.power += ((active ? 1 : 0) - st.power) * follow(active ? 0.45 : 0.38);
        if (active) {
          st.light.x += (st.pointer.x - st.light.x) * follow(0.2);
          st.light.y += (st.pointer.y - st.light.y) * follow(0.2);
        }

        const autoIdle =
          !active && intro >= 1 && now - Math.max(st.idleFrom, st.start + 4200) > 4000;
        const shouldReveal = !active && (forceRevealRef.current || autoIdle);

        st.rv = clamp(st.rv + (shouldReveal ? dt / (forceRevealRef.current ? 1.4 : 3.6) : -dt / 1.4));
        st.shown = shouldReveal ? st.shown + dt : st.rv ? st.shown : 0;

        const e = ease(st.rv);
        const hz = calm ? 1 : 1 + 0.2 * st.power;
        let z = hz * Math.pow((calm ? 1 : 2.9) / hz, e);
        let x = mix(st.light.x, 0.5, e);
        let y = mix(st.light.y, 0.42, e);
        if (intro < 1 && !calm && !forceRevealRef.current) {
          z = Math.pow(6, 1 - ease(intro));
          x = 0.5;
          y = 0.42;
        }

        st.cam.z += (z - st.cam.z) * follow(0.18);
        st.cam.x += (x - st.cam.x) * follow(0.18);
        st.cam.y += (y - st.cam.y) * follow(0.18);

        const w = cv.width;
        const h = cv.height;
        ctx.fillStyle = CANVAS_BG;
        ctx.fillRect(0, 0, w, h);

        paint(ctx, layers.toneLayer, t, layers.height, st.cam, st.power);

        if (st.power > 0.005) {
          sc.clearRect(0, 0, w, h);
          paint(sc, layers.colorLayer, t, layers.height, st.cam, st.power);
          const R = w * 0.36;
          const lx = st.light.x * w;
          const ly = st.light.y * h;
          const grad = sc.createRadialGradient(lx, ly, R * 0.18, lx, ly, R);
          grad.addColorStop(0, '#000');
          grad.addColorStop(1, 'transparent');
          sc.globalCompositeOperation = 'destination-in';
          sc.fillStyle = grad;
          sc.fillRect(0, 0, w, h);
          sc.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = st.power;
          ctx.drawImage(spot, 0, 0);
          ctx.globalAlpha = 1;
          renderLens(t, (CANVAS_W * 0.22) / st.cam.z, layers, st.cam, st.light, st.power);
        }

        renderReveal(w, h, st.rv, st.shown);

        // Update hovering language indicator
        let hit: WordEntry | undefined;
        if (active) {
          const hx = st.cam.x * (CANVAS_W - CANVAS_W / st.cam.z) + (st.pointer.x * CANVAS_W) / st.cam.z;
          const hy =
            st.cam.y * (layers.height - layers.height / st.cam.z) +
            (st.pointer.y * layers.height) / st.cam.z;
          hit = (layers.rows[(hy / LINE_HEIGHT) | 0] || []).find((item) => item[0] > hx);
        }

        const nextLang = hit ? hit[1] : null;
        if (nextLang !== lastLangRef.current) {
          lastLangRef.current = nextLang;
          onLangRef.current(nextLang);
        }

        const tag = tagRef.current;
        if (tag) {
          if (hit) {
            const sw = stage.clientWidth;
            const sh = stage.clientHeight;
            tag.textContent = hit[1];
            tag.style.left = `${Math.min(sw - 64, Math.max(64, st.pointer.x * sw))}px`;
            tag.style.top = `${Math.max(40, st.pointer.y * sh - 28)}px`;
            tag.style.opacity = '1';
          } else {
            tag.style.opacity = '0';
          }
        }
      };

      raf = window.requestAnimationFrame(frame);

      return () => {
        window.cancelAnimationFrame(raf);
        observer.disconnect();
      };
    }, []);

    const updatePointer = (clientX: number, clientY: number) => {
      const cv = canvasRef.current;
      if (!cv) return;
      const b = cv.getBoundingClientRect();
      animRef.current.pointer.x = Math.min(1, Math.max(0, (clientX - b.left) / b.width));
      animRef.current.pointer.y = Math.min(1, Math.max(0, (clientY - b.top) / b.height));
      animRef.current.pointer.over = true;
      animRef.current.idleFrom = performance.now();
    };

    const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (!dragging) setDragging(true);
    };

    const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        setDragging(false);
      }
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file && file.type.startsWith('image/')) {
        onDropFile(file);
      }
    };

    return (
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative mx-auto w-full rounded-[24px] border bg-black p-2 transition-colors duration-200 ${
          dragging ? 'border-white' : 'border-white/15'
        }`}
        style={{
          maxWidth: `calc(min(74svh, 720px) * ${stageRatio.toFixed(4)} + 18px)`,
        }}
      >
        <div
          ref={stageRef}
          className="relative mx-auto w-full overflow-hidden rounded-[16px] bg-black"
          style={{
            aspectRatio: `${stageRatio}`,
          }}
        >
          <canvas
            ref={canvasRef}
            role="img"
            aria-label="Warm-toned typographic portrait woven from I love you in 61 languages"
            className="absolute inset-0 h-full w-full cursor-crosshair touch-none select-none"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              updatePointer(e.clientX, e.clientY);
              animRef.current.pointer.down = true;
              animRef.current.start = -1e9;
              onUserInteract();
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              updatePointer(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              animRef.current.idleFrom = performance.now();
              animRef.current.pointer.down = false;
              if (e.pointerType !== 'mouse') {
                animRef.current.pointer.over = false;
              }
            }}
            onPointerCancel={(e) => {
              animRef.current.idleFrom = performance.now();
              animRef.current.pointer.down = false;
              if (e.pointerType !== 'mouse') {
                animRef.current.pointer.over = false;
              }
            }}
            onPointerLeave={() => {
              animRef.current.idleFrom = performance.now();
              animRef.current.pointer.down = false;
              animRef.current.pointer.over = false;
            }}
          />

          {/* Floating interactive language readout */}
          <div
            ref={tagRef}
            aria-hidden="true"
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-white/25 bg-black/85 px-2.5 py-1 text-[12px] font-medium tracking-wide text-white opacity-0 backdrop-blur-sm transition-opacity duration-150"
          />

          {/* Drop zone visual cue */}
          {dragging && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/75 backdrop-blur-xs">
              <p className="font-display text-2xl tracking-tight text-white">
                Drop photo to weave
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }
);
