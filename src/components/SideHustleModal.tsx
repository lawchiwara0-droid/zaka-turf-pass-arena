import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  Dices,
  Flame,
  ShieldAlert,
  Sparkles,
  Skull,
  X,
} from 'lucide-react';
import {
  ResolvedSideHustle,
  SIDE_HUSTLES,
  pickRandomSideHustle,
  resolveSideHustle,
} from '../data/sideHustles';
import { soundEngine } from '../utils/soundEngine';

export interface SideHustleResolution {
  passed: boolean;
  hustle: ResolvedSideHustle;
}

interface SideHustleModalProps {
  isOpen: boolean;
  isPrimary: boolean;
  bankroll: number;
  wantedStars: number;
  onClose: () => void;
  onResolve: (resolution: SideHustleResolution) => void;
}

export const SideHustleModal: React.FC<SideHustleModalProps> = ({
  isOpen,
  isPrimary,
  bankroll,
  wantedStars,
  onClose,
  onResolve,
}) => {
  const [activeHustle, setActiveHustle] = useState<ResolvedSideHustle | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<'win' | 'disaster' | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setActiveHustle(null);
      setSelectedIdx(null);
      setOutcome(null);
    }
  }, [isOpen]);

  const startScenario = (hustle: ResolvedSideHustle) => {
    soundEngine.playSideHustlePortal();
    setActiveHustle(hustle);
    setSelectedIdx(null);
    setOutcome(null);
  };

  const handleAnswer = (idx: number) => {
    if (!activeHustle || selectedIdx !== null) return;
    setSelectedIdx(idx);
    const passed = idx === activeHustle.correctIndex;
    setOutcome(passed ? 'win' : 'disaster');
    if (passed) {
      soundEngine.playSideHustleWin();
    } else {
      soundEngine.playDisasterExplosion();
    }
    onResolve({ passed, hustle: activeHustle });
  };

  useEffect(() => {
    if (!isOpen || !activeHustle || selectedIdx !== null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '4') {
        e.preventDefault();
        handleAnswer(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, activeHustle, selectedIdx]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="High-Risk Side Hustles"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 overflow-y-auto"
    >
      <motion.div
        key={outcome === 'disaster' ? 'disaster-shake' : 'normal'}
        animate={
          outcome === 'disaster'
            ? { x: [0, -14, 14, -10, 10, -6, 6, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.45 }}
        className={`w-full max-w-2xl rounded-2xl border bg-[#131823] p-4 sm:p-6 shadow-2xl space-y-4 my-auto ${
          outcome === 'disaster'
            ? 'border-red-500 shadow-red-600/30'
            : outcome === 'win'
            ? 'border-emerald-400 shadow-emerald-500/25'
            : 'border-purple-400/50 shadow-purple-500/20'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-400/50 bg-purple-500/20 text-purple-300">
              <Dices className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                High-Risk · High-Reward Zaka District Gambles
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-[#F4F1EA]">
                SIDE HUSTLES THAT CAN END IN DISASTER
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close Side Hustles modal"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0B0E14] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Risk Telemetry */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0E14] px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-3 font-mono-num">
            <span>
              Bankroll:{' '}
              <strong className="text-emerald-400">${bankroll.toLocaleString()}</strong>
            </span>
            <span className="text-slate-600">|</span>
            <span>
              Wanted:{' '}
              <strong className="text-red-400">{wantedStars}/5 ★</strong>
            </span>
          </div>
          <span className="text-[11px] font-semibold text-purple-300">
            Pass = 2X Cash &amp; REP · Fail = Cash Penalty +2 ★
          </span>
        </div>

        {/* Scenario Picker OR Active Dilemma */}
        {!activeHustle ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => startScenario(pickRandomSideHustle(isPrimary))}
              className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 px-4 py-3 text-sm font-extrabold text-white shadow-lg shadow-purple-600/25 transition hover:from-purple-500 hover:to-fuchsia-500 active:scale-[0.99]"
            >
              <Dices className="h-5 w-5" aria-hidden="true" />
              <span>Roll Random Side Hustle (2X Payout or Disaster)</span>
            </button>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {SIDE_HUSTLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => startScenario(resolveSideHustle(item, isPrimary))}
                  className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0B0E14] p-3.5 text-left transition hover:border-purple-400/70 hover:bg-[#161B29]"
                >
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                      {item.locationLabel}
                    </div>
                    <div className="mt-0.5 font-display text-lg font-bold tracking-wide text-white leading-tight">
                      {item.title}
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 font-mono-num text-[11px]">
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-300">
                      WIN +${item.rewardCash} / +{item.rewardRep} REP
                    </span>
                    <span className="rounded bg-red-500/15 px-2 py-0.5 font-bold text-red-300">
                      FAIL -${item.stakeCash} / +2 ★
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-400/35 bg-purple-500/10 px-3.5 py-2.5">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
                  {activeHustle.tagline}
                </div>
                <div className="font-display text-xl font-bold tracking-wide text-white">
                  {activeHustle.title}
                </div>
              </div>
              <div className="text-right font-mono-num text-xs">
                <div className="font-bold text-emerald-300">
                  2X WIN: +${activeHustle.rewardCash} · +{activeHustle.rewardRep} REP
                </div>
                <div className="text-red-300 font-semibold">
                  RISK: -${activeHustle.stakeCash} · +2 ★
                </div>
              </div>
            </div>

            <p className="text-sm sm:text-base font-bold leading-snug text-[#F4F1EA]">
              {activeHustle.question}
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeHustle.options.map((opt, idx) => {
                const answered = selectedIdx !== null;
                const isCorrect = idx === activeHustle.correctIndex;
                const isPicked = idx === selectedIdx;

                let cls =
                  'border-white/15 bg-[#0B0E14] text-slate-100 hover:border-purple-400/70 hover:bg-[#192030]';
                if (answered) {
                  if (isCorrect) {
                    cls = 'border-emerald-400 bg-emerald-500/20 text-emerald-200';
                  } else if (isPicked) {
                    cls = 'border-red-500 bg-red-500/25 text-red-200';
                  } else {
                    cls = 'border-white/10 bg-[#0B0E14]/60 text-slate-500';
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered}
                    onClick={() => handleAnswer(idx)}
                    className={`flex min-h-[48px] items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs sm:text-sm font-medium transition ${cls}`}
                  >
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white/10 font-mono-num text-[11px] font-bold text-purple-300">
                      {idx + 1}
                    </span>
                    <span className="leading-snug">{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* WIN OR DISASTER ANIMATED OUTCOME */}
            {outcome === 'win' && (
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="rounded-xl border-2 border-emerald-400 bg-emerald-950/60 p-4 space-y-2"
              >
                <div className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-wide text-emerald-300">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                  <span>2X SIDE HUSTLE PAYOUT! +${activeHustle.rewardCash}</span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-100">{activeHustle.winStory}</p>
              </motion.div>
            )}

            {outcome === 'disaster' && (
              <motion.div
                initial={{ scale: 1.08, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="relative overflow-hidden rounded-xl border-2 border-red-500 bg-[#2A0B12] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 font-display text-2xl sm:text-3xl font-extrabold tracking-wider text-red-400">
                    <Skull className="h-6 w-6" aria-hidden="true" />
                    <span>{activeHustle.disasterStamp}</span>
                  </div>
                  <span className="rounded-md border border-red-400/60 bg-red-500/20 px-2.5 py-1 font-mono-num text-xs font-extrabold text-red-200">
                    -${activeHustle.stakeCash} · +2 ★ WANTED
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-red-100 leading-snug">
                  {activeHustle.disasterStory}
                </p>
                <div className="rounded-lg border border-amber-400/35 bg-[#0B0E14]/80 px-3 py-2 text-xs text-slate-200">
                  <span className="font-bold uppercase tracking-wider text-amber-300">
                    <AlertTriangle className="inline h-3.5 w-3.5 mr-1 -mt-0.5" aria-hidden="true" />
                    Trap Autopsy:{' '}
                  </span>
                  {activeHustle.trapAutopsy}
                </div>
              </motion.div>
            )}

            {outcome && (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setActiveHustle(null);
                    setSelectedIdx(null);
                    setOutcome(null);
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-purple-500"
                >
                  <Flame className="h-4 w-4" aria-hidden="true" />
                  <span>Try Another Side Hustle</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onClose();
                  }}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0B0E14] px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <ShieldAlert className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span>Back to Zaka Highway</span>
                </button>
              </div>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
};
