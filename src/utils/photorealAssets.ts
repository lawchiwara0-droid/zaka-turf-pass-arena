import { useEffect, useState } from 'react';
import zakaFleetSheetSrc from '../assets/images/zaka_fleet_4angle_sheet.jpg';
import zakaHighwayBackdropSrc from '../assets/images/zaka_highway_photoreal_backdrop.jpg';
import zakaPickupSheetSrc from '../assets/images/zaka_pickup_4angle_sheet.jpg';
import { VehicleId } from '../types/game';

export type PickupAngle = 'rear' | 'side' | 'front34' | 'rear34' | 'sedan' | 'kombi' | 'suv' | 'lorry';

export interface CroppedPickupSprite {
  angle: PickupAngle;
  dataUrl: string;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

export interface PhotorealAssetBundle {
  backdropSrc: string;
  sheetSrc: string;
  rear: CroppedPickupSprite;
  side: CroppedPickupSprite;
  front34: CroppedPickupSprite;
  rear34: CroppedPickupSprite;
}

export interface PhotorealFleetBundle {
  pickup: CroppedPickupSprite;
  sedan: CroppedPickupSprite;
  kombi: CroppedPickupSprite;
  suv: CroppedPickupSprite;
  lorry: CroppedPickupSprite;
}

export const PHOTOREAL_HIGHWAY_BACKDROP_SRC = zakaHighwayBackdropSrc;
export const PHOTOREAL_PICKUP_SHEET_SRC = zakaPickupSheetSrc;
export const PHOTOREAL_FLEET_SHEET_SRC = zakaFleetSheetSrc;

let cachedBundlePromise: Promise<PhotorealAssetBundle> | null = null;
let cachedFleetPromise: Promise<PhotorealFleetBundle> | null = null;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function extractAndKeyQuadrant(
  img: HTMLImageElement,
  angle: PickupAngle,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): CroppedPickupSprite {
  const work = document.createElement('canvas');
  work.width = sw;
  work.height = sh;
  const ctx = work.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = ctx.getImageData(0, 0, sw, sh);
  const d = imgData.data;
  const total = sw * sh;

  // Sample neutral studio grey background from outer corners
  const cIdx = (4 * sw + 4) * 4;
  const bgR = d[cIdx] ?? 242;
  const bgG = d[cIdx + 1] ?? 242;
  const bgB = d[cIdx + 2] ?? 242;

  // Edge-seeded BFS flood fill protects interior white truck panels while cleanly stripping studio grey
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const isStudioBackdrop = (pIdx: number, x: number, y: number): boolean => {
    const i4 = pIdx * 4;
    const r = d[i4];
    const g = d[i4 + 1];
    const b = d[i4 + 2];
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    const sat = maxC - minC;
    const lum = (r + g + b) / 3;
    const bgDist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);

    // Core neutral light-grey studio background (tight threshold preserves sunlit white paint panels)
    if (bgDist <= 22 && sat <= 10 && lum >= 229) return true;

    // Studio floor shadow zone near the bottom edge outside dark tires
    if (y >= sh * 0.78 && sat <= 10 && lum >= 178) return true;
    if ((x <= 6 || x >= sw - 7 || y <= 6 || y >= sh - 7) && sat <= 14 && lum >= 195) {
      return true;
    }
    return false;
  };

  const enqueue = (pIdx: number) => {
    if (visited[pIdx]) return;
    visited[pIdx] = 1;
    queue[qTail++] = pIdx;
  };

  for (let x = 0; x < sw; x++) {
    enqueue(x);
    enqueue((sh - 1) * sw + x);
  }
  for (let y = 1; y < sh - 1; y++) {
    enqueue(y * sw);
    enqueue(y * sw + (sw - 1));
  }

  while (qHead < qTail) {
    const curr = queue[qHead++];
    const x = curr % sw;
    const y = (curr / sw) | 0;
    if (!isStudioBackdrop(curr, x, y)) continue;
    bgMask[curr] = 1;

    if (x > 0) enqueue(curr - 1);
    if (x < sw - 1) enqueue(curr + 1);
    if (y > 0) enqueue(curr - sw);
    if (y < sh - 1) enqueue(curr + sw);
  }

  // Secondary cleanup for enclosed background slots inside roof rack bars & undercarriage
  const isFleetQuad =
    angle === 'sedan' || angle === 'kombi' || angle === 'suv' || angle === 'lorry';
  const rackLimitY = Math.floor(sh * (isFleetQuad ? 0.16 : 0.22));
  const underChassisY = Math.floor(sh * (isFleetQuad ? 0.85 : 0.8));
  for (let y = 0; y < sh; y++) {
    if (y >= rackLimitY && y < underChassisY) continue;
    for (let x = 0; x < sw; x++) {
      const pIdx = y * sw + x;
      if (bgMask[pIdx]) continue;
      const i4 = pIdx * 4;
      const r = d[i4];
      const g = d[i4 + 1];
      const b = d[i4 + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const lum = (r + g + b) / 3;
      const bgDist = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
      if (maxC - minC <= 8 && lum >= 230 && (!isFleetQuad || bgDist <= 14)) {
        bgMask[pIdx] = 1;
      }
    }
  }

  // Apply hard background cutout + soft floor-shadow fade directly beneath tires
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const pIdx = y * sw + x;
      const i4 = pIdx * 4;
      if (bgMask[pIdx]) {
        d[i4 + 3] = 0;
        continue;
      }
      // Softly fade residual neutral grey studio floor haze below y = 76% without touching dark tires
      if (y > sh * 0.76) {
        const r = d[i4];
        const g = d[i4 + 1];
        const b = d[i4 + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        if (sat <= 10 && lum >= 145) {
          const fade = Math.max(0, Math.min(1, (190 - lum) / 45));
          d[i4 + 3] = Math.round(fade * 140);
        }
      }
    }
  }

  // 1-pixel soft edge anti-aliasing & studio-fringe decontamination
  for (let y = 1; y < sh - 1; y++) {
    for (let x = 1; x < sw - 1; x++) {
      const pIdx = y * sw + x;
      if (bgMask[pIdx]) continue;
      const i4 = pIdx * 4;
      if (d[i4 + 3] === 0) continue;

      let transparentNeighbors = 0;
      if (bgMask[pIdx - 1]) transparentNeighbors++;
      if (bgMask[pIdx + 1]) transparentNeighbors++;
      if (bgMask[pIdx - sw]) transparentNeighbors++;
      if (bgMask[pIdx + sw]) transparentNeighbors++;

      if (transparentNeighbors > 0) {
        const r = d[i4];
        const g = d[i4 + 1];
        const b = d[i4 + 2];
        const sat = Math.max(r, g, b) - Math.min(r, g, b);
        const lum = (r + g + b) / 3;
        const softAlpha = transparentNeighbors >= 2 ? 155 : 210;
        d[i4 + 3] = Math.min(d[i4 + 3], softAlpha);
        // Slightly tame bright neutral studio-grey fringe against asphalt
        if (sat <= 12 && lum > 200) {
          d[i4] = Math.round(r * 0.88);
          d[i4 + 1] = Math.round(g * 0.88);
          d[i4 + 2] = Math.round(b * 0.88);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Tight bounding-box trim with 4px transparent margin
  let minX = sw;
  let minY = sh;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const alpha = d[(y * sw + x) * 4 + 3];
      if (alpha > 24) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    minX = 0;
    minY = 0;
    maxX = sw - 1;
    maxY = sh - 1;
  }

  const pad = 4;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(sw - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(sh - cropY, maxY - minY + 1 + pad * 2);

  const out = document.createElement('canvas');
  out.width = cropW;
  out.height = cropH;
  const octx = out.getContext('2d')!;
  octx.drawImage(work, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  return {
    angle,
    dataUrl: out.toDataURL('image/png'),
    canvas: out,
    width: cropW,
    height: cropH,
  };
}

function buildFallbackVehicleSprite(angle: PickupAngle): CroppedPickupSprite {
  const w = 320;
  const h = 210;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const palette: Record<PickupAngle, { body: string; trim: string; cab: string }> = {
    rear: { body: '#e2e8f0', trim: '#1e293b', cab: '#cbd5e1' },
    side: { body: '#e2e8f0', trim: '#1e293b', cab: '#cbd5e1' },
    front34: { body: '#e2e8f0', trim: '#1e293b', cab: '#cbd5e1' },
    rear34: { body: '#e2e8f0', trim: '#1e293b', cab: '#cbd5e1' },
    sedan: { body: '#cbd5e1', trim: '#334155', cab: '#94a3b8' },
    kombi: { body: '#f8fafc', trim: '#f59e0b', cab: '#e2e8f0' },
    suv: { body: '#334155', trim: '#0f172a', cab: '#475569' },
    lorry: { body: '#78716c', trim: '#451a03', cab: '#d6d3d1' },
  };
  const pal = palette[angle];

  // Tires
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(46, 152, 42, 42);
  ctx.fillRect(232, 152, 42, 42);
  // Chassis body
  ctx.fillStyle = pal.body;
  ctx.fillRect(42, 74, 236, 86);
  // Cabin / glass
  ctx.fillStyle = pal.cab;
  ctx.fillRect(68, 30, 184, 52);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(80, 40, 160, 34);
  // Tail-lights & bumper
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(48, 86, 20, 32);
  ctx.fillRect(252, 86, 20, 32);
  ctx.fillStyle = pal.trim;
  ctx.fillRect(38, 144, 244, 18);

  return {
    angle,
    dataUrl: canvas.toDataURL('image/png'),
    canvas,
    width: w,
    height: h,
  };
}

function buildFallbackHorizonCanvas(): HTMLCanvasElement {
  const outW = 1280;
  const outH = 400;
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, outH);
  sky.addColorStop(0, '#4f6d8a');
  sky.addColorStop(0.55, '#c7956d');
  sky.addColorStop(1, 'rgba(199, 149, 109, 0)');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, outW, outH);
  return canvas;
}

export function loadPhotorealPickupSprites(): Promise<PhotorealAssetBundle> {
  if (cachedBundlePromise) return cachedBundlePromise;

  cachedBundlePromise = (async () => {
    try {
      const sheetImg = await loadImage(zakaPickupSheetSrc);
      const w = sheetImg.naturalWidth || 1344;
      const h = sheetImg.naturalHeight || 756;
      const halfW = Math.floor(w / 2);
      const halfH = Math.floor(h / 2);

      const rear = extractAndKeyQuadrant(sheetImg, 'rear', 0, 0, halfW, halfH);
      const side = extractAndKeyQuadrant(sheetImg, 'side', halfW, 0, w - halfW, halfH);
      const front34 = extractAndKeyQuadrant(sheetImg, 'front34', 0, halfH, halfW, h - halfH);
      const rear34 = extractAndKeyQuadrant(sheetImg, 'rear34', halfW, halfH, w - halfW, h - halfH);

      return {
        backdropSrc: zakaHighwayBackdropSrc,
        sheetSrc: zakaPickupSheetSrc,
        rear,
        side,
        front34,
        rear34,
      };
    } catch {
      const rear = buildFallbackVehicleSprite('rear');
      const side = buildFallbackVehicleSprite('side');
      const front34 = buildFallbackVehicleSprite('front34');
      const rear34 = buildFallbackVehicleSprite('rear34');
      return {
        backdropSrc: zakaHighwayBackdropSrc,
        sheetSrc: zakaPickupSheetSrc,
        rear,
        side,
        front34,
        rear34,
      };
    }
  })();

  return cachedBundlePromise;
}

export function loadPhotorealFleetSprites(): Promise<PhotorealFleetBundle> {
  if (cachedFleetPromise) return cachedFleetPromise;

  cachedFleetPromise = (async () => {
    const pickupBundle = await loadPhotorealPickupSprites();
    try {
      const fleetImg = await loadImage(zakaFleetSheetSrc);
      const w = fleetImg.naturalWidth || 1344;
      const h = fleetImg.naturalHeight || 756;
      const halfW = Math.floor(w / 2);
      const halfH = Math.floor(h / 2);

      const sedan = extractAndKeyQuadrant(fleetImg, 'sedan', 0, 0, halfW, halfH);
      const kombi = extractAndKeyQuadrant(fleetImg, 'kombi', halfW, 0, w - halfW, halfH);
      const suv = extractAndKeyQuadrant(fleetImg, 'suv', 0, halfH, halfW, h - halfH);
      const lorry = extractAndKeyQuadrant(fleetImg, 'lorry', halfW, halfH, w - halfW, h - halfH);

      return {
        pickup: pickupBundle.rear,
        sedan,
        kombi,
        suv,
        lorry,
      };
    } catch {
      return {
        pickup: pickupBundle.rear,
        sedan: buildFallbackVehicleSprite('sedan'),
        kombi: buildFallbackVehicleSprite('kombi'),
        suv: buildFallbackVehicleSprite('suv'),
        lorry: buildFallbackVehicleSprite('lorry'),
      };
    }
  })();

  return cachedFleetPromise;
}

let cachedHorizonPromise: Promise<HTMLCanvasElement> | null = null;

/**
 * Prepares Image A (Zaka golden-hour highway backdrop with distant traffic, brick homesteads,
 * zinc-roofed shops, msasa trees, and granite kopjes) cropped cleanly to the horizon & feathered
 * at the bottom edge so it blends seamlessly into the scrolling 3D weathered tarmac foreground.
 */
export function loadPhotorealHorizonCanvas(): Promise<HTMLCanvasElement> {
  if (cachedHorizonPromise) return cachedHorizonPromise;

  cachedHorizonPromise = (async () => {
    try {
      const img = await loadImage(zakaHighwayBackdropSrc);
      const srcW = img.naturalWidth || 1344;
      const srcH = img.naturalHeight || 756;
      // Keep top ~56% (golden-hour sky, granite kopjes, homesteads, shops, msasas, distant traffic)
      const cropH = Math.round(srcH * 0.56);
      const outW = 1280;
      const outH = Math.round((cropH / srcW) * outW);

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, srcW, cropH, 0, 0, outW, outH);

      // Smoothly feather the bottom 16% into transparent so the scrolling 3D road & shoulders merge cleanly
      ctx.globalCompositeOperation = 'destination-out';
      const fadeStartY = Math.round(outH * 0.82);
      const grad = ctx.createLinearGradient(0, fadeStartY, 0, outH);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.65, 'rgba(0,0,0,0.62)');
      grad.addColorStop(1, 'rgba(0,0,0,1)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, fadeStartY, outW, outH - fadeStartY);
      ctx.globalCompositeOperation = 'source-over';

      return canvas;
    } catch {
      return buildFallbackHorizonCanvas();
    }
  })();

  return cachedHorizonPromise;
}

export function usePhotorealSprites(): PhotorealAssetBundle | null {
  const [bundle, setBundle] = useState<PhotorealAssetBundle | null>(null);

  useEffect(() => {
    let active = true;
    loadPhotorealPickupSprites()
      .then((res) => {
        if (active) setBundle(res);
      })
      .catch(() => {
        // Ignore decode failure gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  return bundle;
}

export function usePhotorealFleet(): PhotorealFleetBundle | null {
  const [fleet, setFleet] = useState<PhotorealFleetBundle | null>(null);

  useEffect(() => {
    let active = true;
    loadPhotorealFleetSprites()
      .then((res) => {
        if (active) setFleet(res);
      })
      .catch(() => {
        // Ignore decode failure gracefully
      });
    return () => {
      active = false;
    };
  }, []);

  return fleet;
}

export function getFleetVehicleSprite(
  fleet: PhotorealFleetBundle | null,
  vehicleId: VehicleId
): CroppedPickupSprite | null {
  if (!fleet) return null;
  return fleet[vehicleId] ?? fleet.pickup;
}

