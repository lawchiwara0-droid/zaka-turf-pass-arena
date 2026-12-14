import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileCode2,
  Laptop,
  Loader2,
  Share2,
  Smartphone,
  X,
  Zap,
} from 'lucide-react';
import { PWAInstallState } from '../hooks/usePWAInstall';
import {
  OfflineExportResult,
  exportStandaloneOfflineHtml,
} from '../utils/offlineHtmlExporter';
import { soundEngine } from '../utils/soundEngine';

interface OfflineDownloadModalProps {
  isOpen: boolean;
  otaVersion: string;
  pwaInstall: PWAInstallState;
  onClose: () => void;
}

const GITHUB_REPO_URL =
  'https://github.com/lawchiwara0-droid/zaka-turf-pass-arena/';
const GITHUB_RELEASES_URL =
  'https://github.com/lawchiwara0-droid/zaka-turf-pass-arena/releases';
const GITHUB_APK_ACTIONS_URL =
  'https://github.com/lawchiwara0-droid/zaka-turf-pass-arena/actions/workflows/build-apk.yml';
const GITHUB_EXE_ACTIONS_URL =
  'https://github.com/lawchiwara0-droid/zaka-turf-pass-arena/actions/workflows/build-exe.yml';

export const OfflineDownloadModal: React.FC<OfflineDownloadModalProps> = ({
  isOpen,
  otaVersion,
  pwaInstall,
  onClose,
}) => {
  const [exporting, setExporting] = useState(false);
  const [exportResult, setExportResult] = useState<OfflineExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [showFallbackSteps, setShowFallbackSteps] = useState(false);

  if (!isOpen) return null;

  const handleDownloadHtml = async () => {
    if (exporting) return;
    soundEngine.playClick();
    setExporting(true);
    setExportError(null);
    try {
      const res = await exportStandaloneOfflineHtml();
      setExportResult(res);
      soundEngine.playCashPickup();
    } catch {
      setExportError('Could not generate the offline file. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const handleInstallPwa = async () => {
    soundEngine.playClick();
    if (pwaInstall.isInstallable) {
      const accepted = await pwaInstall.install();
      if (!accepted) {
        setShowFallbackSteps(true);
      }
    } else {
      setShowFallbackSteps((v) => !v);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Download Offline App (HTML / Android / PC)"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 overflow-y-auto"
    >
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-emerald-400/40 bg-[#131823] p-4 sm:p-6 shadow-2xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/50 bg-emerald-500/15 text-emerald-300">
              <Download className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                100% Offline Ready · Question Pack v{otaVersion}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-[#F4F1EA]">
                DOWNLOAD OFFLINE APP (HTML / ANDROID / PC)
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close Offline Download Modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0B0E14] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 1. Self-Contained Offline HTML Bundle */}
        <section className="rounded-xl border border-amber-400/45 bg-[#0B0E14] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300 border border-amber-400/35">
                <FileCode2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold tracking-wide text-white">
                  1. Standalone Offline HTML File (SHAREit / WhatsApp / USB)
                </h3>
                <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
                  Downloads one complete <code className="text-amber-300">Zaka-Turf-Arena-Offline.html</code>{' '}
                  file with styles, scripts, and your latest cached questions baked inside. Open
                  with zero internet on any phone or school computer-lab browser.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleDownloadHtml()}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-black shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.99] disabled:opacity-60"
          >
            {exporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Building Zaka-Turf-Arena-Offline.html...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Zaka-Turf-Arena-Offline.html</span>
              </>
            )}
          </button>

          {exportResult && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-400/45 bg-emerald-500/12 px-3 py-2 text-xs text-emerald-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                Saved {exportResult.fileName} ({formatSize(exportResult.sizeBytes)}) ·{' '}
                {exportResult.questionCount} questions included!
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ready for SHAREit / WhatsApp / USB
              </span>
            </div>
          )}

          {exportError && (
            <div className="rounded-lg border border-red-500/50 bg-red-500/15 px-3 py-2 text-xs text-red-200">
              {exportError}
            </div>
          )}
        </section>

        {/* 2. Native PWA Install (Android & Windows Desktop App) */}
        <section className="rounded-xl border border-sky-400/40 bg-[#0B0E14] p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300 border border-sky-400/35">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold tracking-wide text-white">
                2. Install as Native Device App (Android &amp; Windows PWA)
              </h3>
              <p className="mt-0.5 text-xs text-slate-300 leading-relaxed">
                Uses an offline Service Worker &amp; Web App Manifest so Zaka Turf runs full-screen
                from your home screen or desktop with zero browser bar and zero mobile data.
              </p>
            </div>
          </div>

          {pwaInstall.isInstalled ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Already Installed as Standalone Offline App on This Device</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleInstallPwa()}
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-sky-400/60 bg-sky-500/20 px-4 py-2.5 text-sm font-extrabold text-sky-100 transition hover:bg-sky-500/30 active:scale-[0.99]"
            >
              <Zap className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>⚡ Install App on This Device</span>
            </button>
          )}

          {(showFallbackSteps || (!pwaInstall.isInstallable && !pwaInstall.isInstalled)) && (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-white/10 bg-[#131823] p-3 space-y-1">
                <div className="font-bold text-amber-300">Android Chrome (2 Steps)</div>
                <ol className="space-y-1 text-slate-300">
                  <li>1. Tap the <strong>⋮ Menu</strong> in the top-right corner.</li>
                  <li>2. Tap <strong>&ldquo;Add to Home screen&rdquo;</strong> or <strong>&ldquo;Install app&rdquo;</strong>.</li>
                </ol>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#131823] p-3 space-y-1">
                <div className="font-bold text-sky-300">Windows Edge / Chrome (2 Steps)</div>
                <ol className="space-y-1 text-slate-300">
                  <li>1. Click the <strong>Install (⊕)</strong> icon in the address bar (or <strong>⋮ → Apps</strong>).</li>
                  <li>2. Click <strong>&ldquo;Install&rdquo;</strong> to launch as a desktop app.</li>
                </ol>
              </div>
            </div>
          )}
        </section>

        {/* 3. Direct Android .APK & Windows .EXE Release Links */}
        <section className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              3. Native Installers (GitHub Releases &amp; Actions)
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-slate-300 hover:text-white underline underline-offset-2"
              >
                <span>GitHub Repo</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
              <a
                href={GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 underline underline-offset-2"
              >
                <span>All Releases (Fallback)</span>
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0B0E14] p-3.5 transition hover:border-emerald-400/60 hover:bg-[#141B29]">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/35">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-display text-lg font-bold tracking-wide text-white">
                    Android Native (.APK)
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Installable Android APK package from GitHub Releases or Actions for phones &amp; tablets.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <a
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-emerald-300 hover:text-emerald-200"
                >
                  <span>Releases (.APK)</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={GITHUB_APK_ACTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white underline underline-offset-2"
                >
                  <span>Actions Build</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0B0E14] p-3.5 transition hover:border-sky-400/60 hover:bg-[#141B29]">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-300 border border-sky-400/35">
                  <Laptop className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="font-display text-lg font-bold tracking-wide text-white">
                    Windows Desktop (.EXE)
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Portable Windows 10/11 .exe installer for school computer labs &amp; offline PCs.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                <a
                  href={GITHUB_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200"
                >
                  <span>Releases (.EXE)</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={GITHUB_EXE_ACTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-slate-300 hover:text-white underline underline-offset-2"
                >
                  <span>Actions Build</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
