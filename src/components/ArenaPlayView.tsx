import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  ShieldAlert,
  Smartphone,
  XCircle,
} from 'lucide-react';
import { classifyQuestionCategory, ZIMSEC_CATEGORIES } from '../data/dailyMissions';
import { getVehicleSpec } from '../data/fleet';
import { CHARACTER_TRACKS, getTrackAvatar } from '../data/territories';
import {
  ActiveMissionMeta,
  AvatarGender,
  DuelPlayerState,
  PlayMode,
  Question,
  Territory,
  VehicleId,
} from '../types/game';
import { getFleetVehicleSprite, usePhotorealFleet, usePhotorealSprites } from '../utils/photorealAssets';
import { soundEngine } from '../utils/soundEngine';

export interface SoloRunSummary {
  mode: 'solo';
  territory: Territory;
  correct: number;
  totalQuestions: number;
  cashEarned: number;
  repEarned: number;
  bestStreak: number;
  busted: boolean;
  lastTrapAutopsy?: string;
  missionMeta?: ActiveMissionMeta;
}

export interface DuelRunSummary {
  mode: 'duel';
  territory: Territory;
  player1: DuelPlayerState;
  player2: DuelPlayerState;
}

interface ArenaPlayViewProps {
  mode: PlayMode;
  territory: Territory;
  timedMode: boolean;
  soloQuestions: Question[];
  duelQuestionsP1: Question[];
  duelQuestionsP2: Question[];
  initialWantedStars: number;
  primaryGender?: AvatarGender;
  selectedVehicle?: VehicleId;
  focusedMissionLabel?: string | null;
  missionMeta?: ActiveMissionMeta;
  initialDuelP1?: DuelPlayerState;
  initialDuelP2?: DuelPlayerState;
  onWantedChange: (newStars: number) => void;
  onQuestionAnswered?: (question: Question, isCorrect: boolean) => void;
  onSoloComplete: (summary: SoloRunSummary) => void;
  onDuelComplete: (summary: DuelRunSummary) => void;
  onExitArena: () => void;
}

const QUESTION_SECONDS = 20;

export const ArenaPlayView: React.FC<ArenaPlayViewProps> = ({
  mode,
  territory,
  timedMode,
  soloQuestions,
  duelQuestionsP1,
  duelQuestionsP2,
  initialWantedStars,
  primaryGender = 'female',
  selectedVehicle = 'pickup',
  focusedMissionLabel,
  missionMeta,
  initialDuelP1,
  initialDuelP2,
  onWantedChange,
  onQuestionAnswered,
  onSoloComplete,
  onDuelComplete,
  onExitArena,
}) => {
  const photoreal = usePhotorealSprites();
  const fleetSprites = usePhotorealFleet();
  // Solo state
  const [soloIdx, setSoloIdx] = useState(0);
  const [soloCorrect, setSoloCorrect] = useState(0);
  const [soloStreak, setSoloStreak] = useState(0);
  const [soloBestStreak, setSoloBestStreak] = useState(0);
  const [soloCash, setSoloCash] = useState(0);
  const [soloRep, setSoloRep] = useState(0);
  const [wantedStars, setWantedStars] = useState(initialWantedStars);

  // Duel state (10 alternating turns: turn 0..9, even = P1, odd = P2)
  const [duelTurn, setDuelTurn] = useState(0);
  const [showHandoff, setShowHandoff] = useState(mode === 'duel');
  const [p1, setP1] = useState<DuelPlayerState>(
    initialDuelP1 ?? {
      name: 'Player 1',
      crew: 'P1',
      track: 'olevel',
      cash: 0,
      rep: 0,
      correct: 0,
      streak: 0,
      wantedStars: 0,
    }
  );
  const [p2, setP2] = useState<DuelPlayerState>(
    initialDuelP2 ?? {
      name: 'Player 2',
      crew: 'P2',
      track: 'educator',
      cash: 0,
      rep: 0,
      correct: 0,
      streak: 0,
      wantedStars: 0,
    }
  );

  // Shared active question state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(QUESTION_SECONDS);

  const isDuel = mode === 'duel';
  const activeDuelPlayerIdx = duelTurn % 2; // 0 = P1, 1 = P2
  const duelQIndex = Math.floor(duelTurn / 2);

  const activeQuestion: Question | undefined = isDuel
    ? activeDuelPlayerIdx === 0
      ? duelQuestionsP1[duelQIndex]
      : duelQuestionsP2[duelQIndex]
    : soloQuestions[soloIdx];

  const activePlayerState = isDuel ? (activeDuelPlayerIdx === 0 ? p1 : p2) : null;
  const activeStreak = isDuel ? (activePlayerState?.streak ?? 0) : soloStreak;
  const isFever = activeStreak >= 3;

  const trackMeta = CHARACTER_TRACKS.find(
    (t) => t.id === (activeQuestion?.track ?? 'olevel')
  );

  const answered = selectedOption !== null || timedOut;

  // Countdown timer
  useEffect(() => {
    if (!timedMode || showHandoff || answered || !activeQuestion) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timedMode, showHandoff, answered, soloIdx, duelTurn]);

  const handleTimeout = () => {
    if (answered || !activeQuestion) return;
    setTimedOut(true);
    soundEngine.playWrongSiren();

    if (isDuel) {
      if (activeDuelPlayerIdx === 0) {
        setP1((prev) => ({
          ...prev,
          streak: 0,
          wantedStars: Math.min(5, prev.wantedStars + 1),
        }));
      } else {
        setP2((prev) => ({
          ...prev,
          streak: 0,
          wantedStars: Math.min(5, prev.wantedStars + 1),
        }));
      }
    } else {
      const nextWanted = Math.min(5, wantedStars + 1);
      setWantedStars(nextWanted);
      setSoloStreak(0);
      onWantedChange(nextWanted);
      if (nextWanted >= 5) {
        soundEngine.playBusted();
      }
    }
  };

  const handleSelectOption = (idx: number) => {
    if (answered || !activeQuestion) return;
    setSelectedOption(idx);

    const isRight = idx === activeQuestion.correctIndex;
    onQuestionAnswered?.(activeQuestion, isRight);
    if (isRight) {
      const nextStreak = activeStreak + 1;
      const feverActiveNow = nextStreak >= 3;
      const multiplier = feverActiveNow ? 2 : 1;
      const cashGain = 45 * multiplier;
      const repGain = 35 * multiplier;

      if (nextStreak === 3) {
        soundEngine.playFeverActivated();
      } else {
        soundEngine.playCorrect(feverActiveNow);
      }

      if (isDuel) {
        if (activeDuelPlayerIdx === 0) {
          setP1((prev) => ({
            ...prev,
            correct: prev.correct + 1,
            streak: nextStreak,
            cash: prev.cash + cashGain,
            rep: prev.rep + repGain,
          }));
        } else {
          setP2((prev) => ({
            ...prev,
            correct: prev.correct + 1,
            streak: nextStreak,
            cash: prev.cash + cashGain,
            rep: prev.rep + repGain,
          }));
        }
      } else {
        setSoloCorrect((c) => c + 1);
        setSoloStreak(nextStreak);
        setSoloBestStreak((b) => Math.max(b, nextStreak));
        setSoloCash((c) => c + cashGain);
        setSoloRep((r) => r + repGain);
      }
    } else {
      soundEngine.playWrongSiren();
      if (isDuel) {
        if (activeDuelPlayerIdx === 0) {
          setP1((prev) => ({
            ...prev,
            streak: 0,
            wantedStars: Math.min(5, prev.wantedStars + 1),
          }));
        } else {
          setP2((prev) => ({
            ...prev,
            streak: 0,
            wantedStars: Math.min(5, prev.wantedStars + 1),
          }));
        }
      } else {
        const nextWanted = Math.min(5, wantedStars + 1);
        setWantedStars(nextWanted);
        setSoloStreak(0);
        onWantedChange(nextWanted);
        if (nextWanted >= 5) {
          soundEngine.playBusted();
        }
      }
    }
  };

  const handleAdvance = () => {
    soundEngine.playClick();

    if (!isDuel) {
      if (wantedStars >= 5) {
        onSoloComplete({
          mode: 'solo',
          territory,
          correct: soloCorrect,
          totalQuestions: soloQuestions.length,
          cashEarned: soloCash,
          repEarned: soloRep,
          bestStreak: soloBestStreak,
          busted: true,
          lastTrapAutopsy: activeQuestion?.trapAutopsy,
          missionMeta,
        });
        return;
      }

      if (soloIdx + 1 >= soloQuestions.length) {
        soundEngine.playMissionPassed();
        onSoloComplete({
          mode: 'solo',
          territory,
          correct: soloCorrect,
          totalQuestions: soloQuestions.length,
          cashEarned: soloCash,
          repEarned: soloRep,
          bestStreak: soloBestStreak,
          busted: false,
          missionMeta,
        });
        return;
      }

      setSoloIdx((i) => i + 1);
      setSelectedOption(null);
      setTimedOut(false);
      setSecondsLeft(QUESTION_SECONDS);
    } else {
      const totalDuelTurns = duelQuestionsP1.length + duelQuestionsP2.length;
      if (duelTurn + 1 >= totalDuelTurns) {
        soundEngine.playMissionPassed();
        onDuelComplete({
          mode: 'duel',
          territory,
          player1: p1,
          player2: p2,
        });
        return;
      }
      setDuelTurn((t) => t + 1);
      setSelectedOption(null);
      setTimedOut(false);
      setSecondsLeft(QUESTION_SECONDS);
      setShowHandoff(true);
    }
  };

  // Keyboard shortcuts 1-4 and Enter for computer lab PCs
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showHandoff) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          soundEngine.playClick();
          setShowHandoff(false);
        }
        return;
      }
      if (!answered) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          handleSelectOption(Number(e.key) - 1);
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleAdvance();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHandoff, answered, soloIdx, duelTurn, wantedStars]);

  if (!activeQuestion) return null;

  // 2-Player Pass-and-Play Privacy Handoff Screen
  if (isDuel && showHandoff && activePlayerState) {
    const handoffTrack = CHARACTER_TRACKS.find((t) => t.id === activePlayerState.track);
    return (
      <section className="mx-auto max-w-2xl rounded-xl border border-white/15 bg-[#131823] p-6 sm:p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 text-amber-400">
          <Smartphone className="h-7 w-7" aria-hidden="true" />
        </div>
        <div className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-400">
          Pass Device · Round {duelQIndex + 1} of {duelQuestionsP1.length}
        </div>
        <h2 className="mt-1 font-display text-3xl font-extrabold tracking-wide text-[#F4F1EA] sm:text-4xl">
          {activePlayerState.name}&apos;s Turn
        </h2>
        <p className="mt-1 text-sm text-amber-300">
          {handoffTrack?.name} · {territory.name}
        </p>

        {/* Live Duel Scoreboard */}
        <div className="mt-6 grid grid-cols-2 gap-3 text-left">
          <div
            className={`rounded-lg border p-3.5 ${
              activeDuelPlayerIdx === 0
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-white/10 bg-[#0B0E14]'
            }`}
          >
            {photoreal && (
              <div className="mb-2 flex flex-col items-center">
                <img
                  src={photoreal.front34.dataUrl}
                  alt={`${p1.name} 4x4 Pickup`}
                  className="h-14 sm:h-16 w-auto object-contain"
                />
                <span className="h-1.5 w-20 rounded-[50%] bg-black/75 blur-[3px] -mt-1.5" />
              </div>
            )}
            <div className="text-xs font-semibold text-amber-300 truncate">{p1.name}</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-[#F4F1EA]">
              ${p1.cash} · {p1.correct} hits
            </div>
          </div>
          <div
            className={`rounded-lg border p-3.5 ${
              activeDuelPlayerIdx === 1
                ? 'border-emerald-400 bg-emerald-500/10'
                : 'border-white/10 bg-[#0B0E14]'
            }`}
          >
            {photoreal && (
              <div className="mb-2 flex flex-col items-center">
                <img
                  src={photoreal.rear34.dataUrl}
                  alt={`${p2.name} 4x4 Pickup`}
                  className="h-14 sm:h-16 w-auto object-contain"
                />
                <span className="h-1.5 w-20 rounded-[50%] bg-black/75 blur-[3px] -mt-1.5" />
              </div>
            )}
            <div className="text-xs font-semibold text-emerald-300 truncate">{p2.name}</div>
            <div className="mt-1 font-mono-num text-lg font-bold text-[#F4F1EA]">
              ${p2.cash} · {p2.correct} hits
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setShowHandoff(false);
          }}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-base font-bold text-black transition hover:bg-amber-400"
        >
          Ready — Reveal Question
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </section>
    );
  }

  const isCorrectChoice = selectedOption === activeQuestion.correctIndex;
  const totalInMode = isDuel ? duelQuestionsP1.length : soloQuestions.length;
  const currentNumInMode = isDuel ? duelQIndex + 1 : soloIdx + 1;

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      {/* Graduation Exam Boss Banner */}
      {!isDuel && missionMeta?.kind === 'graduation' && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-400/50 bg-sky-500/12 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="h-5 w-5 text-sky-300 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-display text-lg font-bold tracking-wide text-sky-200 leading-none">
                NO PASS, NO GRADUATION · ZONE {missionMeta.graduationZone} EXAM BOSS
              </div>
              <div className="mt-0.5 text-xs text-sky-100/80">
                Score at least 50% (3/5 Grade C Pass) to unlock the next Zaka zone.
              </div>
            </div>
          </div>
          <span className="font-mono-num text-xs font-bold text-sky-300 shrink-0">
            PASS ≥ 50%
          </span>
        </div>
      )}

      {/* Hustle Fever Mode Banner (3+ consecutive right answers) */}
      {isFever && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-amber-400 bg-gradient-to-r from-amber-500/25 via-amber-400/20 to-amber-500/25 px-4 py-3 shadow-lg shadow-amber-500/10"
        >
          <div className="flex items-center gap-2.5">
            <Flame className="h-5 w-5 text-amber-400 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-display text-lg font-extrabold tracking-wide text-amber-300 leading-none">
                FEVER MODE ACTIVE · 2X CASH &amp; REP
              </div>
              <div className="mt-0.5 text-xs text-amber-100/80">
                {activeStreak} consecutive hits — double payouts on every right answer!
              </div>
            </div>
          </div>
          <span className="font-mono-num text-sm font-bold text-amber-300 shrink-0">
            {activeStreak}x STREAK
          </span>
        </div>
      )}

      {/* Main Mission Card */}
      <div className="rounded-xl border border-white/10 bg-[#131823] p-4 sm:p-6 shadow-xl">
        {/* Top Metadata Strip (Zero-pill clean text with · separators) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span className="font-semibold text-amber-300">
              {isDuel ? `${activePlayerState?.name}'s Turn` : territory.name}
            </span>
            <span aria-hidden="true">·</span>
            <span>{activeQuestion.subject}</span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-300">
              {ZIMSEC_CATEGORIES[classifyQuestionCategory(activeQuestion)].label}
            </span>
            {focusedMissionLabel && !isDuel && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-emerald-300">
                  Daily: {focusedMissionLabel}
                </span>
              </>
            )}
            {activeQuestion.isCustom && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-sky-300">Teacher Pack</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono-num text-xs font-semibold text-slate-300">
              Q {currentNumInMode}/{totalInMode}
            </span>
            {timedMode && (
              <span
                className={`inline-flex items-center gap-1 font-mono-num text-xs font-bold ${
                  secondsLeft <= 5 && !answered ? 'text-red-400' : 'text-amber-300'
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {secondsLeft}s
              </span>
            )}
            <button
              type="button"
              onClick={onExitArena}
              className="text-xs font-medium text-slate-400 hover:text-white underline-offset-2 hover:underline"
            >
              Abort
            </button>
          </div>
        </div>

        {/* Timer Bar */}
        {timedMode && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full transition-all duration-300 ${
                secondsLeft <= 5 ? 'bg-red-500' : isFever ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${(secondsLeft / QUESTION_SECONDS) * 100}%` }}
            />
          </div>
        )}

        {/* Character Track & Avatar Context + Question */}
        {(() => {
          const activeTrack = activeQuestion.track;
          const duelSideGender: AvatarGender =
            isDuel && activeDuelPlayerIdx === 1
              ? primaryGender === 'female'
                ? 'male'
                : 'female'
              : primaryGender;
          const activeAvatar = getTrackAvatar(activeTrack, duelSideGender);
          const rigSprite = isDuel
            ? activeDuelPlayerIdx === 1
              ? photoreal?.rear34
              : photoreal?.front34
            : selectedVehicle !== 'pickup'
            ? getFleetVehicleSprite(fleetSprites, selectedVehicle)
            : photoreal?.front34;
          const activeVehicleName = isDuel ? 'Crew 4x4 Pickup' : getVehicleSpec(selectedVehicle).name;
          return (
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={activeAvatar.portrait}
                  alt={activeAvatar.name}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-lg object-cover object-top border border-amber-400/40 shrink-0"
                />
                <div className="text-xs text-slate-300">
                  <span className="font-semibold text-[#F4F1EA]">
                    {activeAvatar.name} ({activeAvatar.roleLabel})
                  </span>{' '}
                  · {trackMeta?.name} ·{' '}
                  <span className="font-mono-num text-emerald-400">
                    +${isFever ? 90 : 45} / +{isFever ? 70 : 35} REP
                  </span>
                </div>
              </div>
              {rigSprite && (
                <div className="hidden sm:flex flex-col items-center shrink-0 pr-1">
                  <img
                    src={rigSprite.dataUrl}
                    alt={activeVehicleName}
                    className="h-12 w-auto object-contain"
                  />
                  <span className="h-1 w-16 rounded-[50%] bg-black/75 blur-[3px] -mt-1" />
                </div>
              )}
            </div>
          );
        })()}

        {(() => {
          const catMeta = ZIMSEC_CATEGORIES[classifyQuestionCategory(activeQuestion)];
          return (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span
                style={{
                  borderColor: `${catMeta.accentHex}66`,
                  backgroundColor: `${catMeta.accentHex}1F`,
                  color: catMeta.accentHex,
                }}
                className="inline-flex items-center rounded-md border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide"
              >
                {catMeta.label}
              </span>
              <span className="text-xs text-slate-400">{activeQuestion.subject}</span>
            </div>
          );
        })()}

        <h3 className="mt-2.5 text-lg font-semibold leading-snug text-[#F4F1EA] sm:text-xl">
          {activeQuestion.question}
        </h3>

        {/* 4 Answer Options (>=44px touch targets) */}
        <div className="mt-5 grid grid-cols-1 gap-2.5">
          {activeQuestion.options.map((opt, idx) => {
            const letter = ['A', 'B', 'C', 'D'][idx];
            const isSelected = selectedOption === idx;
            const isCorrectOpt = idx === activeQuestion.correctIndex;

            let btnStyle =
              'border-white/15 bg-[#0D121B] text-[#F4F1EA] hover:border-amber-400/70 hover:bg-[#171F30]';
            if (answered) {
              if (isCorrectOpt) {
                btnStyle = 'border-emerald-400 bg-emerald-500/18 text-emerald-100';
              } else if (isSelected && !isCorrectOpt) {
                btnStyle = 'border-red-500 bg-red-500/18 text-red-100';
              } else {
                btnStyle = 'border-white/5 bg-[#0B0E14] text-slate-500 opacity-75';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={answered}
                onClick={() => handleSelectOption(idx)}
                className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 ${btnStyle}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded font-mono-num text-xs font-bold ${
                      answered && isCorrectOpt
                        ? 'bg-emerald-500 text-black'
                        : answered && isSelected && !isCorrectOpt
                        ? 'bg-red-500 text-white'
                        : 'bg-white/10 text-amber-300'
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-sm sm:text-base font-medium leading-snug">{opt}</span>
                </div>

                {answered && isCorrectOpt && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />
                )}
                {answered && isSelected && !isCorrectOpt && (
                  <XCircle className="h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback + Wanted Star / Street & Exam Trap Autopsy */}
        {answered && (
          <div className="mt-5 space-y-4">
            {isCorrectChoice ? (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-lg font-bold tracking-wide text-emerald-300">
                    CLEAN HIT! +{isFever ? '$90' : '$45'} · +{isFever ? '70' : '35'} REP
                  </span>
                  {activeStreak >= 2 && (
                    <span className="font-mono-num text-xs font-bold text-amber-300">
                      Streak {activeStreak}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs sm:text-sm text-emerald-100/85">
                  {activeQuestion.trapAutopsy}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-red-500/50 bg-red-500/12 p-4">
                <div className="flex items-center gap-2 text-red-300">
                  <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="font-display text-lg font-bold tracking-wide">
                    {timedOut ? 'TIMED OUT! +1 WANTED STAR ★' : 'TRAP TRIGGERED! +1 WANTED STAR ★'}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-semibold uppercase tracking-wider text-amber-300">
                  Street &amp; Exam Trap Autopsy
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[#F4F1EA]">
                  {activeQuestion.trapAutopsy}
                </p>
                {!isDuel && wantedStars >= 5 && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-red-300">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    5 Wanted Stars reached — District Patrol closed in!
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleAdvance}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-amber-400 active:scale-[0.99]"
            >
              <span>
                {!isDuel && wantedStars >= 5
                  ? 'Continue to Patrol Report'
                  : isDuel && duelTurn + 1 >= duelQuestionsP1.length + duelQuestionsP2.length
                  ? 'Reveal Duel Winner'
                  : !isDuel && soloIdx + 1 >= soloQuestions.length
                  ? 'Claim Mission Result'
                  : isDuel
                  ? 'Pass Device to Next Player'
                  : 'Next Question'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
