import React, { useEffect, useState } from 'react';
import {
  Award,
  CalendarClock,
  CheckCircle2,
  Coins,
  Flame,
  Play,
  Target,
} from 'lucide-react';
import {
  DAILY_SWEEP_BONUS_CASH,
  DAILY_SWEEP_BONUS_REP,
  DailyHustleMission,
  formatCountdownHhMm,
  generateDailyMissions,
  getLocalDateKey,
  getMillisecondsUntilLocalMidnight,
} from '../data/dailyMissions';
import { DailyMissionsState, ZimsecCategoryId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface DailyMissionsBoardProps {
  dailyMissions: DailyMissionsState;
  isPrimaryTier: boolean;
  crewName: string;
  onLaunchCategoryRun: (categoryId: ZimsecCategoryId, missionTitle: string) => void;
  onClaimMission: (mission: DailyHustleMission) => void;
  onClaimDailySweep: () => void;
  onDateRollover: (newDateKey: string) => void;
}

export const DailyMissionsBoard: React.FC<DailyMissionsBoardProps> = ({
  dailyMissions,
  isPrimaryTier,
  crewName,
  onLaunchCategoryRun,
  onClaimMission,
  onClaimDailySweep,
  onDateRollover,
}) => {
  const [countdownText, setCountdownText] = useState<string>(() =>
    formatCountdownHhMm(getMillisecondsUntilLocalMidnight())
  );

  useEffect(() => {
    const updateClock = () => {
      const nowKey = getLocalDateKey();
      if (nowKey !== dailyMissions.dateKey) {
        onDateRollover(nowKey);
      }
      setCountdownText(formatCountdownHhMm(getMillisecondsUntilLocalMidnight()));
    };

    const timer = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(timer);
  }, [dailyMissions.dateKey, onDateRollover]);

  const missions = generateDailyMissions(dailyMissions.dateKey, isPrimaryTier);
  const claimedCount = missions.filter((m) =>
    dailyMissions.claimedMissionIds.includes(m.id)
  ).length;
  const allClaimed = claimedCount === missions.length && missions.length > 0;

  return (
    <section
      aria-labelledby="daily-hustle-heading"
      className="rounded-xl border border-white/10 bg-[#131823] p-4 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-white/10">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400">
            <span className="text-amber-400">Daily Zaka District Dispatch</span>
            <span aria-hidden="true">·</span>
            <span>{isPrimaryTier ? 'Grade 7 ZIMSEC Rotation' : 'O-Level & Adult Curriculum'}</span>
            <span aria-hidden="true">·</span>
            <span>{crewName}</span>
          </div>
          <h2
            id="daily-hustle-heading"
            className="font-display text-2xl font-bold tracking-wide text-[#F4F1EA] sm:text-3xl"
          >
            Daily District Hustle Missions
          </h2>
          <p className="text-sm text-slate-300 max-w-2xl">
            Hit daily ZIMSEC subject targets during Highway Tollgate runs or Turf Blitzes to earn
            bonus cash payouts before midnight.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs font-mono-num">
          <div className="text-left sm:text-right">
            <div className="text-slate-400">Active Streak</div>
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
              <Flame className="h-4 w-4 text-amber-400" aria-hidden="true" />
              <span>
                {dailyMissions.streakDays} {dailyMissions.streakDays === 1 ? 'Day' : 'Days'}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <div className="text-slate-400">Next Dispatch</div>
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-200">
              <CalendarClock className="h-4 w-4 text-sky-400" aria-hidden="true" />
              <span>Resets in {countdownText}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Daily Curriculum Mission Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {missions.map((mission) => {
          const currentHits = dailyMissions.progressByCategory[mission.categoryId] ?? 0;
          const clampedHits = Math.min(mission.targetCorrect, currentHits);
          const pct = Math.min(
            100,
            Math.round((clampedHits / Math.max(1, mission.targetCorrect)) * 100)
          );
          const isClaimed = dailyMissions.claimedMissionIds.includes(mission.id);
          const isReadyToClaim = !isClaimed && currentHits >= mission.targetCorrect;

          return (
            <article
              key={mission.id}
              className={`flex flex-col justify-between rounded-xl border p-4 sm:p-5 transition ${
                isClaimed
                  ? 'border-emerald-500/35 bg-[#0D1518]'
                  : isReadyToClaim
                  ? 'border-amber-400/75 bg-[#1B1810]'
                  : 'border-white/10 bg-[#0B0E14]'
              }`}
            >
              <div className="space-y-2.5">
                {/* Quiet Unboxed Metadata Line */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span style={{ color: mission.accentHex }} className="font-bold truncate">
                    {mission.categoryLabel}
                  </span>
                  <span className="font-mono-num font-bold text-emerald-400 shrink-0">
                    +${mission.rewardCash} · +{mission.rewardRep} REP
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-xl font-bold tracking-wide text-[#F4F1EA] leading-snug">
                    {mission.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {mission.districtBrief}
                  </p>
                </div>

                <div className="text-[11px] text-slate-400 leading-snug">
                  {mission.syllabusTag}
                </div>
              </div>

              {/* Progress Bar + Action Button */}
              <div className="mt-4 pt-3 border-t border-white/10 space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span
                      className={`font-semibold ${
                        isClaimed
                          ? 'text-emerald-300'
                          : isReadyToClaim
                          ? 'text-amber-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {isClaimed
                        ? 'Reward Claimed'
                        : isReadyToClaim
                        ? 'Target Complete'
                        : 'In Progress'}
                    </span>
                    <span className="font-bold text-white">
                      {clampedHits}/{mission.targetCorrect} Correct
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{ width: `${pct}%` }}
                      className={`h-full transition-all duration-300 ${
                        isClaimed || isReadyToClaim ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                  </div>
                </div>

                {isClaimed ? (
                  <div className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-4 py-2 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Paid Out (+${mission.rewardCash})</span>
                  </div>
                ) : isReadyToClaim ? (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playMissionPassed();
                      onClaimMission(mission);
                    }}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-extrabold text-black transition hover:bg-emerald-400 active:scale-[0.98] whitespace-nowrap"
                  >
                    <Coins className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Claim +${mission.rewardCash} Bonus</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onLaunchCategoryRun(mission.categoryId, mission.title);
                    }}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2 text-xs sm:text-sm font-bold text-amber-200 transition hover:bg-amber-500/25 hover:text-white active:scale-[0.98] whitespace-nowrap"
                  >
                    <Play className="h-3.5 w-3.5 fill-current shrink-0" aria-hidden="true" />
                    <span>Run Focused Stage</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Full Daily Sweep Bonus Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0E14] px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/12 text-amber-300">
            <Target className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-bold text-[#F4F1EA]">
              Full Daily District Sweep ({claimedCount}/{missions.length} Claimed)
            </div>
            <div className="text-xs text-slate-400">
              Clear and claim all 3 daily curriculum contracts for an extra{' '}
              <span className="font-mono-num font-bold text-emerald-400">
                +${DAILY_SWEEP_BONUS_CASH}
              </span>{' '}
              &amp;{' '}
              <span className="font-mono-num font-bold text-amber-300">
                +{DAILY_SWEEP_BONUS_REP} REP
              </span>
              .
            </div>
          </div>
        </div>

        {dailyMissions.sweepBonusClaimed ? (
          <div className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-4 py-2 text-xs font-bold text-emerald-300 whitespace-nowrap shrink-0">
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>Daily Sweep Claimed</span>
          </div>
        ) : allClaimed ? (
          <button
            type="button"
            onClick={() => {
              soundEngine.playMissionPassed();
              onClaimDailySweep();
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs sm:text-sm font-extrabold text-black transition hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>Claim +${DAILY_SWEEP_BONUS_CASH} Sweep Bonus</span>
          </button>
        ) : (
          <div className="font-mono-num text-xs font-semibold text-slate-400 whitespace-nowrap shrink-0">
            {missions.length - claimedCount} remaining today
          </div>
        )}
      </div>
    </section>
  );
};
