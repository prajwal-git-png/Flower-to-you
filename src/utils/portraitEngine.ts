import { LANGUAGES, WARM_TONE_PRESETS, type WarmToneId } from '../data/languages';

export const CANVAS_W = 1400;
export const LINE_HEIGHT = 11;
export const CANVAS_BG = '#000000';

export type WordEntry = readonly [endX: number, language: string, startX: number];

export interface PortraitLayers {
  height: number;
  ratio: number;
  toneLayer: HTMLCanvasElement;
  colorLayer: HTMLCanvasElement;
  inkLayer: HTMLCanvasElement;
  rows: WordEntry[][];
}

export function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function getTonePreset(id: WarmToneId) {
  return WARM_TONE_PRESETS.find((preset) => preset.id === id) ?? WARM_TONE_PRESETS[0];
}

/**
 * Generates a rich warm-lit sculptural heart sample portrait for immediate first-load impact.
 */
export function createSampleSource(): HTMLCanvasElement {
  const w = 960;
  const h = 1120;
  const c = createCanvas(w, h);
  const g = c.getContext('2d');
  if (!g) return c;

  // Deep espresso-black studio backdrop
  g.fillStyle = '#0c0805';
  g.fillRect(0, 0, w, h);

  // Soft warm ambient halo behind the subject
  const halo = g.createRadialGradient(w * 0.5, h * 0.44, 40, w * 0.5, h * 0.46, 500);
  halo.addColorStop(0, 'rgba(235, 160, 82, 0.34)');
  halo.addColorStop(0.45, 'rgba(150, 82, 34, 0.16)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);

  // Sculptural heart silhouette with warm tungsten-gold studio lighting
  const drawHeartPath = () => {
    g.beginPath();
    g.moveTo(480, 900);
    g.bezierCurveTo(60, 620, 96, 232, 312, 232);
    g.bezierCurveTo(408, 232, 456, 296, 480, 358);
    g.bezierCurveTo(504, 296, 552, 232, 648, 232);
    g.bezierCurveTo(864, 232, 900, 620, 480, 900);
    g.closePath();
  };

  drawHeartPath();
  const baseGrad = g.createLinearGradient(150, 210, 810, 890);
  baseGrad.addColorStop(0, '#ffe8be');
  baseGrad.addColorStop(0.32, '#f0ae62');
  baseGrad.addColorStop(0.68, '#b95932');
  baseGrad.addColorStop(1, '#4a1c12');
  g.fillStyle = baseGrad;
  g.fill();

  // Warm upper-left key highlight for 3D portrait feel
  g.save();
  drawHeartPath();
  g.clip();

  const keyLight = g.createRadialGradient(340, 340, 10, 360, 380, 370);
  keyLight.addColorStop(0, 'rgba(255, 244, 218, 0.72)');
  keyLight.addColorStop(0.42, 'rgba(244, 186, 112, 0.25)');
  keyLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = keyLight;
  g.fillRect(0, 0, w, h);

  const rimLight = g.createRadialGradient(690, 520, 20, 660, 520, 310);
  rimLight.addColorStop(0, 'rgba(255, 198, 130, 0.28)');
  rimLight.addColorStop(1, 'rgba(25, 10, 5, 0.35)');
  g.fillStyle = rimLight;
  g.fillRect(0, 0, w, h);

  g.restore();
  return c;
}

/**
 * Builds the warm-toned typographic portrait layers from an image source.
 */
export function buildPortraitLayers(
  img: CanvasImageSource,
  imgWidth: number,
  imgHeight: number,
  toneId: WarmToneId,
  existingMask?: { mask: HTMLCanvasElement; rows: WordEntry[][]; height: number; ratio: number }
): PortraitLayers {
  const ratio = existingMask ? existingMask.ratio : Math.min(1.25, Math.max(0.66, imgWidth / imgHeight));
  const H = existingMask ? existingMask.height : Math.round(CANVAS_W / ratio);

  const src = createCanvas(CANVAS_W, H);
  const s = src.getContext('2d', { willReadFrequently: true });
  if (!s) {
    throw new Error('Could not initialize canvas 2D context');
  }

  const scale = Math.max(CANVAS_W / imgWidth, H / imgHeight);
  s.fillStyle = CANVAS_BG;
  s.fillRect(0, 0, CANVAS_W, H);
  s.drawImage(img, (CANVAS_W - imgWidth * scale) / 2, (H - imgHeight * scale) / 2, imgWidth * scale, imgHeight * scale);

  const imageData = s.getImageData(0, 0, CANVAS_W, H);
  const a = imageData.data;
  const hist = new Uint32Array(256);

  for (let i = 0; i < a.length; i += 4) {
    const lum = (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114) | 0;
    hist[lum]++;
  }

  const total = CANVAS_W * H;
  const pct = (q: number) => {
    let n = 0;
    let v = 0;
    while (v < 255 && (n += hist[v]) < q * total) v++;
    return v;
  };

  const lo = pct(0.02);
  const span = Math.max(40, pct(0.98) - lo);
  const preset = getTonePreset(toneId);
  const [sr, sg, sb] = preset.shadow;
  const [hr, hg, hb] = preset.highlight;
  const [gr, gg, gb] = preset.gamma;
  const [cr, cg, cb] = preset.colorShift;

  // Precompute 256-entry warm LUT for super fast pixel tone mapping
  const lutR = new Uint8ClampedArray(256);
  const lutG = new Uint8ClampedArray(256);
  const lutB = new Uint8ClampedArray(256);
  for (let v = 0; v < 256; v++) {
    const l = Math.min(1, Math.max(0, (v - lo) / span));
    // Soft S-curve contrast for sculptural warmth
    const c = l * l * (3 - 2 * l);
    lutR[v] = sr + (hr - sr) * Math.pow(c, gr);
    lutG[v] = sg + (hg - sg) * Math.pow(c, gg);
    lutB[v] = sb + (hb - sb) * Math.pow(c, gb);
  }

  const warmData = s.createImageData(CANVAS_W, H);
  const b = warmData.data;

  for (let i = 0; i < a.length; i += 4) {
    const lum = a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114;
    const idx = lum | 0;

    // Warm-toned portrait layer (deep espresso -> golden amber/sepia/ember -> warm ivory)
    b[i] = lutR[idx];
    b[i + 1] = lutG[idx];
    b[i + 2] = lutB[idx];
    b[i + 3] = 255;

    // Color reveal layer: warm filmic grade so reveal blends harmoniously with the warm portrait
    const sat = 1.32;
    const lift = 1.08;
    a[i] = Math.min(255, Math.max(0, (lum + (a[i] - lum) * sat) * lift + cr));
    a[i + 1] = Math.min(255, Math.max(0, (lum + (a[i + 1] - lum) * sat) * lift + cg));
    a[i + 2] = Math.min(255, Math.max(0, (lum + (a[i + 2] - lum) * sat) * lift + cb));
  }

  s.putImageData(imageData, 0, 0);
  const toneCanvas = createCanvas(CANVAS_W, H);
  toneCanvas.getContext('2d')?.putImageData(warmData, 0, 0);

  let mask: HTMLCanvasElement;
  let rows: WordEntry[][];

  if (existingMask) {
    mask = existingMask.mask;
    rows = existingMask.rows;
  } else {
    mask = createCanvas(CANVAS_W, H);
    const t = mask.getContext('2d');
    rows = [];
    if (t) {
      t.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
      t.textBaseline = 'middle';
      t.fillStyle = '#fff';
      for (let y = 0; y < H; y += LINE_HEIGHT) {
        const row: WordEntry[] = [];
        for (let x = -Math.random() * 60; x < CANVAS_W; ) {
          const entry = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
          const [name, text] = entry;
          const end = x + t.measureText(text).width + 3;
          t.fillText(text, x, y + LINE_HEIGHT / 2);
          row.push([end, name, x]);
          x = end;
        }
        rows.push(row);
      }
    }
  }

  const composeLayer = (pic: HTMLCanvasElement, underAlpha: number) => {
    const out = createCanvas(CANVAS_W, H);
    const g = out.getContext('2d');
    if (!g) return out;
    g.drawImage(pic, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(mask, 0, 0);
    g.globalCompositeOperation = 'destination-over';
    g.globalAlpha = underAlpha;
    g.drawImage(pic, 0, 0);
    g.globalAlpha = 1;
    g.fillStyle = CANVAS_BG;
    g.fillRect(0, 0, CANVAS_W, H);
    return out;
  };

  const toneLayer = composeLayer(toneCanvas, 0.32);
  const colorLayer = composeLayer(src, 0.45);

  const inkLayer = createCanvas(CANVAS_W, H);
  const n = inkLayer.getContext('2d');
  if (n) {
    n.drawImage(src, 0, 0);
    n.globalCompositeOperation = 'destination-in';
    n.drawImage(mask, 0, 0);
  }

  return { height: H, ratio, toneLayer, colorLayer, inkLayer, rows };
}

export function buildMaskOnly(ratio: number) {
  const height = Math.round(CANVAS_W / ratio);
  const mask = createCanvas(CANVAS_W, height);
  const t = mask.getContext('2d');
  const rows: WordEntry[][] = [];
  if (t) {
    t.font = '800 11.5px "Plus Jakarta Sans", system-ui, sans-serif';
    t.textBaseline = 'middle';
    t.fillStyle = '#fff';
    for (let y = 0; y < height; y += LINE_HEIGHT) {
      const row: WordEntry[] = [];
      for (let x = -Math.random() * 60; x < CANVAS_W; ) {
        const [name, text] = LANGUAGES[(Math.random() * LANGUAGES.length) | 0];
        const end = x + t.measureText(text).width + 3;
        t.fillText(text, x, y + LINE_HEIGHT / 2);
        row.push([end, name, x]);
        x = end;
      }
      rows.push(row);
    }
  }
  return { mask, rows, height, ratio };
}
