import React from 'react';
import { Download, Home, RefreshCw, Star, Volume2, VolumeX } from 'lucide-react';
import { getRankTitle } from '../data/territories';
import { PWAInstallState } from '../hooks/usePWAInstall';
import { PWAInstallButton } from './PWAInstallButton';

interface TopHudBarProps {
  bankroll: number;
  respect: number;
  wantedStars: number;
  muted: boolean;
  otaChecking: boolean;
  otaVersion: string;
  hasOtaUpdate: boolean;
  pwaInstall?: PWAInstallState;
  onCheckOtaUpdate: () => void;
  onOpenOfflineDownload: () => void;
  onToggleMute: () => void;
  onGoHome: () => void;
  onReturnToTitle: () => void;
  inActiveMatch: boolean;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  bankroll,
  respect,
  wantedStars,
  muted,
  otaChecking,
  otaVersion,
  hasOtaUpdate,
  pwaInstall,
  onCheckOtaUpdate,
  onOpenOfflineDownload,
  onToggleMute,
  onGoHome,
  onReturnToTitle,
  inActiveMatch,
}) => {
  const rankTitle = getRankTitle(respect);

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-white/10 bg-[#0B0E14]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={onGoHome}
          title={inActiveMatch ? 'Return to Turf Map' : 'Zaka Turf & Pass Arena'}
          className="font-display text-lg font-extrabold tracking-wide text-amber-400 transition hover:text-amber-300 whitespace-nowrap shrink-0 sm:text-2xl focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          ZAKA TURF
        </button>

        {/* Zone 2: Live GTA HUD Telemetry (Bankroll, REP, Rank, 5-Star Wanted Meter) */}
        <div
          aria-label="Player HUD"
          className="flex min-w-0 items-center gap-2.5 sm:gap-5 text-xs sm:text-sm"
        >
          <div className="flex items-baseline gap-1 whitespace-nowrap">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 hidden sm:inline">
              Cash
            </span>
            <span className="font-mono-num font-bold text-emerald-400">
              ${bankroll.toLocaleString()}
            </span>
          </div>

          <span className="text-white/20" aria-hidden="true">
            ·
          </span>

          <div className="flex items-baseline gap-1 whitespace-nowrap">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              REP
            </span>
            <span className="font-mono-num font-bold text-amber-300">
              {respect.toLocaleString()}
            </span>
          </div>

          <span className="hidden md:inline text-white/20" aria-hidden="true">
            ·
          </span>

          <span className="hidden md:inline truncate max-w-[190px] font-medium text-[#F4F1EA]">
            {rankTitle}
          </span>

          <span className="text-white/20" aria-hidden="true">
            ·
          </span>

          <div
            className="flex items-center gap-0.5 shrink-0"
            aria-label={`Wanted level ${wantedStars} out of 5 stars`}
            title={`Wanted Level: ${wantedStars}/5`}
          >
            {[0, 1, 2, 3, 4].map((idx) => {
              const active = idx < wantedStars;
              return (
                <Star
                  key={idx}
                  className={`h-3.5 w-3.5 sm:h-4 sm:w-4 transition-transform duration-150 ${
                    active
                      ? 'fill-red-500 text-red-400 scale-110'
                      : 'text-slate-600'
                  }`}
                  aria-hidden="true"
                />
              );
            })}
          </div>
        </div>

        {/* Zone 3: Home Title Screen, Download Offline App, OTA Update Questions, PWA Install & Audio */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onReturnToTitle}
            title="Return to Title Screen"
            aria-label="Home"
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#131823] px-2.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:bg-[#1C2333] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <Home className="h-3.5 w-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Home</span>
          </button>

          <button
            type="button"
            onClick={onOpenOfflineDownload}
            title="Download Offline App (HTML / Android / PC)"
            aria-label="Download Offline App (HTML / Android / PC)"
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-emerald-400/60 bg-emerald-500/18 px-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            <Download className="h-3.5 w-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Offline App</span>
            <span className="hidden sm:inline xl:hidden">Download Offline App</span>
            <span className="hidden xl:inline">📲 Download Offline App (HTML / Android / PC)</span>
          </button>

          <button
            type="button"
            onClick={onCheckOtaUpdate}
            disabled={otaChecking}
            title={`Update Questions (Pack v${otaVersion})`}
            aria-label="Update Questions"
            className={`inline-flex min-h-[38px] items-center justify-center rounded-lg border px-2.5 text-xs font-semibold transition whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
              hasOtaUpdate
                ? 'border-amber-400 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                : 'border-white/10 bg-[#131823] text-slate-200 hover:border-sky-400/50 hover:bg-[#1C2333] hover:text-white'
            }`}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${
                otaChecking
                  ? 'animate-spin text-amber-400'
                  : hasOtaUpdate
                  ? 'text-amber-300'
                  : 'text-sky-400'
              }`}
              aria-hidden="true"
            />
            <span className="ml-1.5 hidden md:inline">
              {otaChecking ? 'Checking...' : 'Update Questions'}
            </span>
          </button>

          <PWAInstallButton pwaInstall={pwaInstall} />

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute arcade sound effects' : 'Mute arcade sound effects'}
            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-white/10 bg-[#131823] px-2.5 text-slate-200 transition hover:bg-[#1C2333] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 text-slate-400" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-amber-400" aria-hidden="true" />
            )}
            <span className="ml-1.5 hidden lg:inline text-xs font-medium">
              {muted ? 'Muted' : 'Audio'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
