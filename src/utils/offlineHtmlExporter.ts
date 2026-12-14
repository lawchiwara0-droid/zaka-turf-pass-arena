import { BUILTIN_QUESTIONS } from '../data/questions';
import { OFFLINE_ASSET_PATHS } from '../data/territories';
import {
  BUNDLED_PACK_VERSION,
  OTA_LOCAL_FALLBACK_URL,
  OtaQuestionPack,
  loadCachedOtaPack,
} from './otaUpdater';
import { loadCustomQuestions } from './storage';

export interface OfflineExportResult {
  fileName: string;
  sizeBytes: number;
  questionCount: number;
  packVersion: string;
  inlinedScripts: number;
}

interface Offline3dBundle {
  js: string;
  css: string;
}

function escapeStyleClose(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function escapeScriptClose(js: string): string {
  return js.replace(/<\/(script)/gi, '<\\/$1');
}

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getBasePrefix(): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.endsWith('/') ? base : `${base}/`;
}

async function fetchLatestPackForExport(): Promise<OtaQuestionPack> {
  const cached = loadCachedOtaPack();
  if (cached) return cached;

  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 2500);
      const localUrl = OTA_LOCAL_FALLBACK_URL.startsWith('/')
        ? `${getBasePrefix()}${OTA_LOCAL_FALLBACK_URL.slice(1)}`
        : OTA_LOCAL_FALLBACK_URL;
      const res = await fetch(localUrl, {
        cache: 'no-store',
        signal: ctrl.signal,
      });
      window.clearTimeout(timer);
      if (res.ok) {
        const json = (await res.json()) as Partial<OtaQuestionPack>;
        if (
          json &&
          typeof json.version === 'string' &&
          Array.isArray(json.primary) &&
          Array.isArray(json.secondary)
        ) {
          return {
            version: json.version,
            updatedAt: json.updatedAt,
            notes: json.notes,
            primary: json.primary,
            secondary: json.secondary,
          };
        }
      }
    } catch {
      // Fall back to bundled questions below
    }
  }

  return {
    version: BUNDLED_PACK_VERSION,
    updatedAt: '2026-12-14',
    notes: 'Bundled Zaka District Schools Hub Offline Question Pack',
    primary: BUILTIN_QUESTIONS.filter((q) => q.level === 'primary'),
    secondary: BUILTIN_QUESTIONS.filter((q) => q.level !== 'primary'),
  };
}

function compressImageToDataUrl(src: string, maxW = 360): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

async function collectOfflineAssetsMap(): Promise<Record<string, string>> {
  const existingMap =
    typeof window !== 'undefined'
      ? (window as unknown as { __ZAKA_OFFLINE_ASSETS__?: Record<string, string> })
          .__ZAKA_OFFLINE_ASSETS__
      : undefined;

  const basePrefix = getBasePrefix();
  const map: Record<string, string> = {};

  await Promise.all(
    OFFLINE_ASSET_PATHS.map(async (assetPath) => {
      if (existingMap && existingMap[assetPath]) {
        map[assetPath] = existingMap[assetPath];
        return;
      }
      const fetchSrc = assetPath.startsWith('/')
        ? `${basePrefix}${assetPath.slice(1)}`
        : assetPath;
      const maxW = assetPath.includes('backdrop') ? 640 : 320;
      const dataUrl = await compressImageToDataUrl(fetchSrc, maxW);
      if (dataUrl) {
        map[assetPath] = dataUrl;
      }
    })
  );

  return map;
}

async function fetchOffline3dBundle(): Promise<Offline3dBundle> {
  // If already running inside an exported offline HTML file, reuse the inlined 3D runtime
  if (typeof document !== 'undefined') {
    const inlineJs = document.querySelector('script[data-zaka-offline-js]')?.textContent;
    const inlineCss = document.querySelector('style[data-zaka-offline-css]')?.textContent ?? '';
    if (inlineJs && inlineJs.trim()) {
      return { js: inlineJs, css: inlineCss };
    }
  }

  const bundleUrl = `${getBasePrefix()}offline-3d-bundle.json`;
  const res = await fetch(bundleUrl, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load 3D offline bundle (${res.status})`);
  }
  const data = (await res.json()) as Partial<Offline3dBundle>;
  if (!data || typeof data.js !== 'string' || !data.js.trim()) {
    throw new Error('Compiled 3D offline bundle is empty.');
  }
  return {
    js: data.js,
    css: typeof data.css === 'string' ? data.css : '',
  };
}

export async function exportStandaloneOfflineHtml(): Promise<OfflineExportResult> {
  const [otaPack, bundle, assetsMap] = await Promise.all([
    fetchLatestPackForExport(),
    fetchOffline3dBundle(),
    collectOfflineAssetsMap(),
  ]);

  const customQuestions = loadCustomQuestions();

  // Count deduplicated total questions available inside the offline bundle
  const seenIds = new Set<string>();
  const allQuestions = [
    ...customQuestions,
    ...otaPack.primary,
    ...otaPack.secondary,
    ...BUILTIN_QUESTIONS,
  ].filter((q) => {
    if (seenIds.has(q.id)) return false;
    seenIds.add(q.id);
    return true;
  });

  const otaPackSafe = JSON.stringify(otaPack).replace(/<\/script/gi, '<\\/script');
  const customSafe = JSON.stringify(customQuestions).replace(/<\/script/gi, '<\\/script');
  const assetsSafe = JSON.stringify(assetsMap).replace(/<\/script/gi, '<\\/script');

  // Allow re-exporting from inside an already-downloaded offline HTML file too
  const escapedBundleCss = escapeStyleClose(bundle.css);
  const escapedBundleJs = escapeScriptClose(bundle.js);

  const html = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
    <title>Zaka Turf &amp; Pass Arena — Offline 3D Edition (v${escapeHtmlAttr(otaPack.version)})</title>
    <meta name="description" content="Complete 3D offline edition of Zaka Turf & Pass Arena — Created by Lawson Chiwara · Zaka District Schools Hub." />
    <meta name="theme-color" content="#0B0E14" />
    <style data-zaka-offline-css="1">${escapedBundleCss}</style>
  </head>
  <body class="bg-[#0B0E14] text-[#F4F1EA] antialiased selection:bg-amber-500 selection:text-black">
    <div id="root"></div>
    <script>
      window.__ZAKA_OFFLINE_PACK__ = ${otaPackSafe};
      window.__ZAKA_OFFLINE_CUSTOM_QUESTIONS__ = ${customSafe};
      window.__ZAKA_OFFLINE_ASSETS__ = ${assetsSafe};
      try {
        localStorage.setItem('zaka_ota_question_pack_v1', JSON.stringify(window.__ZAKA_OFFLINE_PACK__));
      } catch (e) {}
    </script>
    <script data-zaka-offline-js="1">${escapedBundleJs}</script>
  </body>
</html>`;

  const fileName = 'Zaka-Turf-Arena-Offline.html';
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  return {
    fileName,
    sizeBytes: blob.size,
    questionCount: allQuestions.length,
    packVersion: otaPack.version,
    inlinedScripts: 1,
  };
}
