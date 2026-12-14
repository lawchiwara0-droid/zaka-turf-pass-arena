import { BUILTIN_QUESTIONS } from '../data/questions';
import { SIDE_HUSTLES } from '../data/sideHustles';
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

function escapeStyleClose(css: string): string {
  return css.replace(/<\/style/gi, '<\\/style');
}

function escapeScriptClose(js: string): string {
  return js.replace(/<\/script/gi, '<\\/script');
}

function escapeHtmlAttr(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function isSameOriginUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl, window.location.href);
    return parsed.origin === window.location.origin;
  } catch {
    return false;
  }
}

function isDevOnlyScript(src: string): boolean {
  return (
    src.includes('/@vite/') ||
    src.includes('/@react-refresh') ||
    src.includes('/@id/') ||
    src.includes('/src/main.tsx') ||
    src.includes('registerSW.js') ||
    src.includes('dev-sw.js')
  );
}

async function fetchLatestPackForExport(): Promise<OtaQuestionPack> {
  const cached = loadCachedOtaPack();
  if (cached) return cached;

  try {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 2000);
    const res = await fetch(OTA_LOCAL_FALLBACK_URL, {
      cache: 'no-store',
      signal: ctrl.signal,
    });
    window.clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as Partial<OtaQuestionPack>;
      if (json && typeof json.version === 'string' && Array.isArray(json.primary) && Array.isArray(json.secondary)) {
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

  return {
    version: BUNDLED_PACK_VERSION,
    updatedAt: '2026-12-14',
    notes: 'Bundled Zaka District Schools Hub Offline Question Pack',
    primary: BUILTIN_QUESTIONS.filter((q) => q.level === 'primary'),
    secondary: BUILTIN_QUESTIONS.filter((q) => q.level !== 'primary'),
  };
}

function inlineDomImages(rootClone: HTMLElement): void {
  const liveImgs = Array.from(document.querySelectorAll('#root img')) as HTMLImageElement[];
  const cloneImgs = Array.from(rootClone.querySelectorAll('img')) as HTMLImageElement[];

  cloneImgs.forEach((cloneImg, idx) => {
    const liveImg = liveImgs[idx];
    if (!liveImg || !liveImg.complete || liveImg.naturalWidth === 0) return;
    if (liveImg.src.startsWith('data:')) return;
    try {
      const maxW = Math.min(liveImg.naturalWidth, 420);
      const scale = maxW / liveImg.naturalWidth;
      const w = Math.max(1, Math.round(liveImg.naturalWidth * scale));
      const h = Math.max(1, Math.round(liveImg.naturalHeight * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(liveImg, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      cloneImg.setAttribute('src', dataUrl);
    } catch {
      // Ignore tainted canvas errors
    }
  });
}

async function collectInlineStyles(): Promise<string[]> {
  const blocks: string[] = [];

  // 1. Existing inline <style> blocks (including Tailwind runtime styles)
  const styleNodes = Array.from(document.querySelectorAll('style'));
  for (const node of styleNodes) {
    const txt = node.textContent || '';
    if (txt.trim()) {
      blocks.push(`<style>${escapeStyleClose(txt)}</style>`);
    }
  }

  // 2. Same-origin external stylesheets (e.g., dist/assets/*.css)
  const linkNodes = Array.from(
    document.querySelectorAll('link[rel="stylesheet"]')
  ) as HTMLLinkElement[];

  for (const link of linkNodes) {
    const href = link.getAttribute('href');
    if (!href || !isSameOriginUrl(href)) continue;
    try {
      const res = await fetch(link.href, { cache: 'force-cache' });
      if (res.ok) {
        const css = await res.text();
        if (css.trim()) {
          blocks.push(`<style data-source="${escapeHtmlAttr(href)}">${escapeStyleClose(css)}</style>`);
        }
      }
    } catch {
      // Ignore unreachable stylesheet
    }
  }

  return blocks;
}

async function collectBundledScripts(): Promise<string[]> {
  const scripts: string[] = [];
  const scriptNodes = Array.from(document.querySelectorAll('script')) as HTMLScriptElement[];

  for (const s of scriptNodes) {
    const src = s.getAttribute('src');
    if (!src) continue;
    if (!isSameOriginUrl(src) || isDevOnlyScript(src)) continue;

    try {
      const res = await fetch(s.src, { cache: 'force-cache' });
      if (!res.ok) continue;
      const code = await res.text();
      if (!code.trim()) continue;
      const typeAttr = s.type ? ` type="${escapeHtmlAttr(s.type)}"` : '';
      scripts.push(`<script${typeAttr} data-bundled-src="${escapeHtmlAttr(src)}">${escapeScriptClose(code)}</script>`);
    } catch {
      // Ignore unreachable script chunk
    }
  }

  return scripts;
}

function buildStandaloneFallbackScript(): string {
  // Compact zero-dependency interactive fallback that activates ONLY if the bundled React module
  // did not mount (for example when exported from Vite dev mode or opened in strict file:// browsers).
  return `<script>
(function () {
  window.setTimeout(function () {
    if (window.__ZAKA_APP_MOUNTED__) return;
    var dataEl = document.getElementById('zaka-offline-bundle-data');
    var root = document.getElementById('root');
    if (!dataEl || !root) return;
    var payload;
    try { payload = JSON.parse(dataEl.textContent || '{}'); } catch (e) { return; }
    var primaryBank = (payload.questions && payload.questions.primary) || [];
    var secondaryBank = (payload.questions && payload.questions.secondary) || [];
    var hustles = payload.sideHustles || [];
    var state = { track: 'primary', idx: 0, cash: 500, rep: 0, streak: 0, answered: null, mode: 'quiz', hustleIdx: 0 };

    function activePool() {
      if (state.track === 'primary') return primaryBank;
      return secondaryBank.filter(function (q) { return q.track === state.track; }).length > 0
        ? secondaryBank.filter(function (q) { return q.track === state.track; })
        : secondaryBank;
    }

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function render() {
      var pool = activePool();
      var q = pool[state.idx % Math.max(1, pool.length)];
      var h = hustles[state.hustleIdx % Math.max(1, hustles.length)];
      var item = state.mode === 'hustle' && h
        ? { subject: 'High-Risk Side Hustle · ' + h.title, question: state.track === 'primary' && h.primaryVariant ? h.primaryVariant.question : h.question, options: state.track === 'primary' && h.primaryVariant ? h.primaryVariant.options : h.options, correctIndex: state.track === 'primary' && h.primaryVariant ? h.primaryVariant.correctIndex : h.correctIndex, trapAutopsy: state.track === 'primary' && h.primaryVariant ? h.primaryVariant.trapAutopsy : h.trapAutopsy, rewardCash: h.rewardCash, stakeCash: h.stakeCash, disasterStamp: h.disasterStamp }
        : q;

      var html = '<div style="min-height:100vh;display:flex;flex-direction:column;background:#0B0E14;color:#F4F1EA;font-family:system-ui,-apple-system,sans-serif">'
        + '<header style="border-bottom:1px solid rgba(255,255,255,0.12);padding:14px 20px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;background:#111622">'
        + '<div style="font-weight:800;font-size:20px;color:#F59E0B">ZAKA TURF &amp; PASS ARENA · OFFLINE EDITION</div>'
        + '<div style="display:flex;gap:16px;font-weight:700;font-size:14px">'
        + '<span style="color:#34D399">Cash: $' + state.cash + '</span>'
        + '<span style="color:#FBBF24">REP: ' + state.rep + '</span>'
        + '<span style="color:#38BDF8">Pack v' + esc(payload.version || '1.2.0') + '</span>'
        + '</div></header>'
        + '<main style="flex:1;max-width:860px;width:100%;margin:0 auto;padding:24px 16px">'
        + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px">'
        + [['primary','Grade 7 Primary'],['olevel','O-Level'],['hustler','Youth Hustler'],['educator','Educator'],['elder','Ward Elder']].map(function(t){
            var act = state.track === t[0] && state.mode === 'quiz';
            return '<button data-track="' + t[0] + '" style="padding:8px 14px;border-radius:8px;border:1px solid ' + (act ? '#F59E0B' : 'rgba(255,255,255,0.18)') + ';background:' + (act ? '#F59E0B' : '#131823') + ';color:' + (act ? '#000' : '#F4F1EA') + ';font-weight:700;cursor:pointer">' + t[1] + '</button>';
          }).join('')
        + '<button data-hustle="1" style="padding:8px 14px;border-radius:8px;border:1px solid #C084FC;background:' + (state.mode === 'hustle' ? '#9333EA' : '#2E1065') + ';color:#FFF;font-weight:700;cursor:pointer">Side Hustles (2X)</button>'
        + '</div>';

      if (item) {
        html += '<div style="background:#131823;border:1px solid rgba(255,255,255,0.14);border-radius:14px;padding:22px">'
          + '<div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#FBBF24;margin-bottom:6px">' + esc(item.subject) + '</div>'
          + '<h2 style="font-size:20px;line-height:1.4;margin:0 0 18px">' + esc(item.question) + '</h2>'
          + '<div style="display:grid;gap:10px">'
          + item.options.map(function (opt, i) {
              var bg = '#0B0E14', bd = 'rgba(255,255,255,0.15)';
              if (state.answered !== null) {
                if (i === item.correctIndex) { bg = '#064E3B'; bd = '#34D399'; }
                else if (i === state.answered) { bg = '#4C0519'; bd = '#F43F5E'; }
              }
              return '<button data-opt="' + i + '" style="text-align:left;padding:12px 14px;border-radius:10px;border:1px solid ' + bd + ';background:' + bg + ';color:#F4F1EA;font-size:15px;cursor:pointer"><strong>' + (i + 1) + '.</strong> ' + esc(opt) + '</button>';
            }).join('')
          + '</div>';
        if (state.answered !== null) {
          var right = state.answered === item.correctIndex;
          html += '<div style="margin-top:16px;padding:12px 14px;border-radius:10px;border:1px solid ' + (right ? '#34D399' : '#EF4444') + ';background:' + (right ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.16)') + '">'
            + '<div style="font-weight:800;margin-bottom:4px;color:' + (right ? '#6EE7B7' : '#FCA5A5') + '">'
            + (right ? (state.mode === 'hustle' ? '2X PAYOUT! +$' + item.rewardCash : 'CORRECT! +$40 Cash &amp; +30 REP') : (state.mode === 'hustle' ? esc(item.disasterStamp) + ' (-$' + item.stakeCash + ')' : 'TRAP HIT — Check Autopsy'))
            + '</div><div style="font-size:13px;color:#E2E8F0">' + esc(item.trapAutopsy) + '</div></div>'
            + '<button data-next="1" style="margin-top:14px;width:100%;padding:12px;border-radius:10px;border:none;background:#F59E0B;color:#000;font-weight:800;font-size:15px;cursor:pointer">Next Challenge</button>';
        }
        html += '</div>';
      }

      html += '</main><footer style="border-top:1px solid rgba(255,255,255,0.1);padding:16px;text-align:center;font-size:13px;color:#CBD5E1">Created by Lawson Chiwara · Zaka District Schools Hub</footer></div>';
      root.innerHTML = html;

      root.querySelectorAll('[data-track]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.track = btn.getAttribute('data-track');
          state.mode = 'quiz'; state.idx = 0; state.answered = null; render();
        });
      });
      var hBtn = root.querySelector('[data-hustle]');
      if (hBtn) hBtn.addEventListener('click', function () { state.mode = 'hustle'; state.answered = null; render(); });
      root.querySelectorAll('[data-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (state.answered !== null || !item) return;
          var pick = Number(btn.getAttribute('data-opt'));
          state.answered = pick;
          if (pick === item.correctIndex) {
            state.cash += state.mode === 'hustle' ? item.rewardCash : 40;
            state.rep += state.mode === 'hustle' ? 200 : 30;
          } else if (state.mode === 'hustle') {
            state.cash = Math.max(0, state.cash - item.stakeCash);
          }
          render();
        });
      });
      var nBtn = root.querySelector('[data-next]');
      if (nBtn) nBtn.addEventListener('click', function () {
        if (state.mode === 'hustle') state.hustleIdx++; else state.idx++;
        state.answered = null; render();
      });
    }
    render();
  }, 650);
})();
</script>`;
}

export async function exportStandaloneOfflineHtml(): Promise<OfflineExportResult> {
  const otaPack = await fetchLatestPackForExport();
  const customQuestions = loadCustomQuestions();

  // Merge latest cached OTA questions with bundled Grade 7 & Secondary/Adult banks (deduped by id)
  const seenIds = new Set<string>();
  const primaryMerged = [...otaPack.primary, ...BUILTIN_QUESTIONS.filter((q) => q.level === 'primary'), ...customQuestions.filter((q) => q.level === 'primary')].filter((q) => {
    if (seenIds.has(q.id)) return false;
    seenIds.add(q.id);
    return true;
  });
  const secondaryMerged = [...otaPack.secondary, ...BUILTIN_QUESTIONS.filter((q) => q.level !== 'primary'), ...customQuestions.filter((q) => q.level !== 'primary')].filter((q) => {
    if (seenIds.has(q.id)) return false;
    seenIds.add(q.id);
    return true;
  });

  const embeddedPayload = {
    version: otaPack.version,
    exportedAt: new Date().toISOString(),
    otaPack,
    questions: {
      primary: primaryMerged,
      secondary: secondaryMerged,
    },
    sideHustles: SIDE_HUSTLES,
  };

  // Clone live DOM cleanly without open overlay dialogs
  const rootEl = document.getElementById('root');
  const rootClone = rootEl ? (rootEl.cloneNode(true) as HTMLElement) : document.createElement('div');
  rootClone.querySelectorAll('[role="dialog"]').forEach((d) => d.remove());
  inlineDomImages(rootClone);

  const [styleBlocks, bundledScripts] = await Promise.all([
    collectInlineStyles(),
    collectBundledScripts(),
  ]);

  const jsonSafePayload = JSON.stringify(embeddedPayload).replace(/<\/script/gi, '<\\/script');
  const otaPackSafe = JSON.stringify(otaPack).replace(/<\/script/gi, '<\\/script');

  const html = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0" />
    <title>Zaka Turf &amp; Pass Arena — Offline Edition (v${escapeHtmlAttr(otaPack.version)})</title>
    <meta name="description" content="Self-contained offline edition of Zaka Turf & Pass Arena — Created by Lawson Chiwara · Zaka District Schools Hub." />
    <meta name="theme-color" content="#0B0E14" />
    ${styleBlocks.join('\n    ')}
  </head>
  <body class="bg-[#0B0E14] text-[#F4F1EA] antialiased selection:bg-amber-500 selection:text-black">
    <div id="root">${rootClone.innerHTML}</div>
    <script id="zaka-offline-bundle-data" type="application/json">${jsonSafePayload}</script>
    <script>
      window.__ZAKA_OFFLINE_PACK__ = ${otaPackSafe};
      try {
        localStorage.setItem('zaka_ota_question_pack_v1', JSON.stringify(window.__ZAKA_OFFLINE_PACK__));
      } catch (e) {}
    </script>
    ${bundledScripts.join('\n    ')}
    ${buildStandaloneFallbackScript()}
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
    questionCount: primaryMerged.length + secondaryMerged.length,
    packVersion: otaPack.version,
    inlinedScripts: bundledScripts.length,
  };
}
