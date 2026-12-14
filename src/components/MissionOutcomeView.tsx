import React, { useState } from 'react';
import { Check, Copy, Map, RotateCcw, ShieldAlert, Trophy } from 'lucide-react';
import { getRankTitle } from '../data/territories';
import { buildWhatsAppVictoryFlex } from '../utils/storage';
import { DuelRunSummary, SoloRunSummary } from './ArenaPlayView';

interface MissionOutcomeViewProps {
  soloSummary: SoloRunSummary | null;
  duelSummary: DuelRunSummary | null;
  crewName: string;
  selectedTrackName: string;
  selectedAvatarName: string;
  isGrade7?: boolean;
  grade7ClearedCount?: number;
  totalBankroll: number;
  totalRespect: number;
  ownedCount: number;
  onPlayAgain: () => void;
  onReturnToMap: () => void;
}

export const MissionOutcomeView: React.FC<MissionOutcomeViewProps> = ({
  soloSummary,
  duelSummary,
  crewName,
  selectedTrackName,
  selectedAvatarName,
  isGrade7 = false,
  grade7ClearedCount = 0,
  totalBankroll,
  totalRespect,
  ownedCount,
  onPlayAgain,
  onReturnToMap,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyFlex = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  // BUSTED SCREEN (5 Wanted Stars reached)
  if (soloSummary && soloSummary.busted) {
    return (
      <section className="mx-auto max-w-2xl rounded-xl border border-red-500/50 bg-[#181016] p-6 sm:p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-red-500/50 bg-red-500/20 text-red-400">
          <ShieldAlert className="h-8 w-8" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-display text-5xl font-extrabold italic tracking-wider text-red-500 sm:text-6xl">
          BUSTED!
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          5 Wanted Stars (★★★★★) triggered a District Patrol lock on{' '}
          <span className="font-semibold text-[#F4F1EA]">{soloSummary.territory.name}</span>.
        </p>

        {soloSummary.lastTrapAutopsy && (
          <div className="mt-5 rounded-lg border border-red-500/30 bg-[#0B0E14] p-4 text-left">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Final Trap Autopsy
            </div>
            <p className="mt-1 text-sm text-slate-200">{soloSummary.lastTrapAutopsy}</p>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3 text-left font-mono-num">
          <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-3.5">
            <div className="text-xs text-slate-400">Questions Cleared</div>
            <div className="mt-1 text-lg font-bold text-[#F4F1EA]">
              {soloSummary.correct} / {soloSummary.totalQuestions}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-3.5">
            <div className="text-xs text-slate-400">Wanted Meter</div>
            <div className="mt-1 text-lg font-bold text-emerald-400">Reset to 0 ★</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-amber-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear Stars &amp; Jump Back In
          </button>
          <button
            type="button"
            onClick={onReturnToMap}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0B0E14] px-5 py-3 text-sm font-semibold text-[#F4F1EA] transition hover:bg-white/10"
          >
            <Map className="h-4 w-4" aria-hidden="true" />
            Return to Map / World
          </button>
        </div>
      </section>
    );
  }

  // SOLO MISSION PASSED / COMPLETED (Turf Building or Graduation Gate)
  if (soloSummary) {
    const passTarget = Math.ceil(soloSummary.totalQuestions / 2); // >=50% (3/5 or 4/7)
    const passed = soloSummary.correct >= passTarget;
    const isGrad = soloSummary.missionMeta?.kind === 'graduation';
    const gradZone = soloSummary.missionMeta?.graduationZone ?? 1;
    const pct = Math.round((soloSummary.correct / soloSummary.totalQuestions) * 100);

    const flexText = buildWhatsAppVictoryFlex({
      mode: 'solo',
      territoryName: soloSummary.territory.name,
      crewName,
      trackName: selectedTrackName,
      avatarName: selectedAvatarName,
      cashEarned: soloSummary.cashEarned,
      repEarned: soloSummary.repEarned,
      totalBankroll,
      totalRespect,
      ownedCount,
      correct: soloSummary.correct,
      totalQuestions: soloSummary.totalQuestions,
      bestStreak: soloSummary.bestStreak,
      isGrade7,
      grade7ClearedCount,
    });

    return (
      <section
        className={`mx-auto max-w-2xl rounded-xl border bg-[#131823] p-6 sm:p-8 shadow-2xl ${
          passed ? 'border-amber-400/40' : 'border-red-500/40'
        }`}
      >
        <div className="text-center">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full border ${
              passed
                ? 'border-amber-400/50 bg-amber-500/20 text-amber-400'
                : 'border-red-500/50 bg-red-500/20 text-red-400'
            }`}
          >
            {passed ? (
              <Trophy className="h-7 w-7" aria-hidden="true" />
            ) : (
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            )}
          </div>
          <h2
            className={`mt-4 font-display text-4xl font-extrabold tracking-wide sm:text-5xl ${
              passed ? 'text-amber-400' : 'text-red-400'
            }`}
          >
            {isGrad
              ? passed
                ? gradZone === 4
                  ? 'KINGPIN GRADUATED! RESPECT +'
                  : `ZONE ${gradZone} PASSED! GATE OPEN`
                : 'NO PASS, NO GRADUATION'
              : passed
              ? 'MISSION PASSED! RESPECT +'
              : 'TURF HOLD FAILED'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">
            {isGrad
              ? passed
                ? gradZone === 4
                  ? `You scored ${pct}% and conquered the Zaka District Kingpin Final Exam!`
                  : `Grade C+ (${pct}%) achieved! Zone ${gradZone + 1} is now unlocked in the 3D Zaka World.`
                : `You scored ${soloSummary.correct}/${soloSummary.totalQuestions} (${pct}%). Need at least 50% (Grade C Pass) to unlock the gate.`
              : passed
              ? `${soloSummary.territory.name} is now OWNED ✓ by ${crewName}!`
              : `Scored ${soloSummary.correct}/${soloSummary.totalQuestions} (${pct}%) — hit ${passTarget}+ to stamp OWNED ✓.`}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono-num">
          <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-3">
            <div className="text-[11px] text-slate-400">Accuracy</div>
            <div className="mt-1 text-lg font-bold text-[#F4F1EA]">
              {soloSummary.correct}/{soloSummary.totalQuestions}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-3">
            <div className="text-[11px] text-slate-400">Cash Haul</div>
            <div className="mt-1 text-lg font-bold text-emerald-400">
              +${soloSummary.cashEarned}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-3">
            <div className="text-[11px] text-slate-400">REP Earned</div>
            <div className="mt-1 text-lg font-bold text-amber-300">
              +{soloSummary.repEarned}
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-3">
            <div className="text-[11px] text-slate-400">Best Streak</div>
            <div className="mt-1 text-lg font-bold text-[#F4F1EA]">
              {soloSummary.bestStreak}x
            </div>
          </div>
        </div>

        {/* WhatsApp Victory Flex Preview & 1-Tap Copy */}
        <div className="mt-6 rounded-lg border border-emerald-500/35 bg-[#0B1411] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
              WhatsApp Victory Flex Card
            </span>
            <span className="text-xs text-slate-400">{getRankTitle(totalRespect)}</span>
          </div>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">
            {flexText}
          </pre>
          <button
            type="button"
            onClick={() => void handleCopyFlex(flexText)}
            className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-emerald-400"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copied WhatsApp Victory Flex ✓</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy WhatsApp Victory Flex</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {isGrad && !passed ? 'Retry Graduation Exam' : 'Replay Mission'}
          </button>
          <button
            type="button"
            onClick={onReturnToMap}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0B0E14] px-5 py-2.5 text-sm font-semibold text-[#F4F1EA] transition hover:bg-white/10"
          >
            <Map className="h-4 w-4" aria-hidden="true" />
            {soloSummary.missionMeta?.sourceView === 'highway'
              ? 'Return to Highway Garage'
              : 'Choose Next Turf'}
          </button>
        </div>
      </section>
    );
  }

  // 2-PLAYER PASS & PLAY DUEL RESULT
  if (duelSummary) {
    const { player1, player2, territory } = duelSummary;
    const p1Score = player1.correct * 100 + player1.cash;
    const p2Score = player2.correct * 100 + player2.cash;
    const winnerText =
      p1Score === p2Score
        ? `DRAW! ${player1.name} (${player1.correct}/5) tied ${player2.name} (${player2.correct}/5)`
        : p1Score > p2Score
        ? `${player1.name} wins ${player1.correct}/5 ($${player1.cash}) vs ${player2.name} ${player2.correct}/5 ($${player2.cash})`
        : `${player2.name} wins ${player2.correct}/5 ($${player2.cash}) vs ${player1.name} ${player1.correct}/5 ($${player1.cash})`;

    const flexText = buildWhatsAppVictoryFlex({
      mode: 'duel',
      territoryName: territory.name,
      crewName,
      trackName: '2P Turf Duel',
      cashEarned: Math.max(player1.cash, player2.cash),
      repEarned: Math.max(player1.rep, player2.rep),
      totalBankroll,
      totalRespect,
      ownedCount,
      correct: Math.max(player1.correct, player2.correct),
      totalQuestions: 5,
      bestStreak: Math.max(player1.streak, player2.streak),
      duelWinnerText: winnerText,
    });

    return (
      <section className="mx-auto max-w-2xl rounded-xl border border-amber-400/40 bg-[#131823] p-6 sm:p-8 shadow-2xl">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/50 bg-amber-500/20 text-amber-400">
            <Trophy className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-4xl font-extrabold tracking-wide text-amber-400 sm:text-5xl">
            MISSION PASSED! RESPECT +
          </h2>
          <p className="mt-2 text-base font-semibold text-[#F4F1EA]">
            {p1Score === p2Score
              ? 'Dead-Heat Standoff!'
              : p1Score > p2Score
              ? `${player1.name} Takes ${territory.name}!`
              : `${player2.name} Takes ${territory.name}!`}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 font-mono-num">
          <div
            className={`rounded-lg border p-4 ${
              p1Score >= p2Score
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-white/10 bg-[#0B0E14]'
            }`}
          >
            <div className="text-sm font-bold text-amber-300 font-sans">{player1.name}</div>
            <div className="mt-2 text-xl font-bold text-[#F4F1EA]">
              {player1.correct}/5 Hits · ${player1.cash}
            </div>
            <div className="mt-1 text-xs text-slate-400">+{player1.rep} REP</div>
          </div>

          <div
            className={`rounded-lg border p-4 ${
              p2Score >= p1Score
                ? 'border-emerald-400 bg-emerald-500/10'
                : 'border-white/10 bg-[#0B0E14]'
            }`}
          >
            <div className="text-sm font-bold text-emerald-300 font-sans">{player2.name}</div>
            <div className="mt-2 text-xl font-bold text-[#F4F1EA]">
              {player2.correct}/5 Hits · ${player2.cash}
            </div>
            <div className="mt-1 text-xs text-slate-400">+{player2.rep} REP</div>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-emerald-500/35 bg-[#0B1411] p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            WhatsApp Victory Flex Card
          </div>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">
            {flexText}
          </pre>
          <button
            type="button"
            onClick={() => void handleCopyFlex(flexText)}
            className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-black transition hover:bg-emerald-400"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copied WhatsApp Victory Flex ✓</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy WhatsApp Victory Flex</span>
              </>
            )}
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-amber-400"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Rematch Duel
          </button>
          <button
            type="button"
            onClick={onReturnToMap}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0B0E14] px-5 py-2.5 text-sm font-semibold text-[#F4F1EA] transition hover:bg-white/10"
          >
            <Map className="h-4 w-4" aria-hidden="true" />
            Zaka Turf Map
          </button>
        </div>
      </section>
    );
  }

  return null;
};
