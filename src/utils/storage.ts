import { BUILTIN_QUESTIONS } from '../data/questions';
import { getRankTitle } from '../data/territories';
import { PlayerProgress, Question, TrackId } from '../types/game';

const PROGRESS_KEY = 'zaka_turf_progress_v1';
const CUSTOM_QUESTIONS_KEY = 'zaka_turf_custom_questions_v1';

export const DEFAULT_PROGRESS: PlayerProgress = {
  bankroll: 100,
  respect: 0,
  wantedStars: 0,
  ownedTerritories: {},
  unlockedZone: 1,
  unlockedStage: 1,
  passedGraduations: [],
  clearedStages: [],
  crewName: "St. Anthony's High",
  selectedTrack: 'olevel',
  missionsCompleted: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  bestStreak: 0,
  muted: false,
};

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress> & { selectedGender?: string };
    const { selectedGender: _legacyGender, ...rest } = parsed;
    return {
      ...DEFAULT_PROGRESS,
      ...rest,
      ownedTerritories: parsed.ownedTerritories ?? {},
      unlockedZone: typeof parsed.unlockedZone === 'number' ? parsed.unlockedZone : 1,
      unlockedStage: typeof parsed.unlockedStage === 'number' ? parsed.unlockedStage : 1,
      passedGraduations: Array.isArray(parsed.passedGraduations) ? parsed.passedGraduations : [],
      clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (q): q is Question =>
        q &&
        typeof q.id === 'string' &&
        typeof q.question === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        typeof q.correctIndex === 'number'
    );
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: Question[]): void {
  try {
    localStorage.setItem(CUSTOM_QUESTIONS_KEY, JSON.stringify(questions));
  } catch {
    // Ignore storage quota errors
  }
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sampleQuestionsForTrack(
  track: TrackId,
  count: number,
  customQuestions: Question[],
  territoryId?: string
): Question[] {
  const trackCustom = shuffle(customQuestions.filter((q) => q.track === track));
  const landmarkBuiltin = territoryId
    ? shuffle(
        BUILTIN_QUESTIONS.filter((q) => q.track === track && q.territoryId === territoryId)
      )
    : [];
  const otherTrackBuiltin = shuffle(
    BUILTIN_QUESTIONS.filter(
      (q) => q.track === track && (!territoryId || q.territoryId !== territoryId)
    )
  );
  const combined = [...trackCustom, ...landmarkBuiltin, ...otherTrackBuiltin];
  if (combined.length >= count) {
    return combined.slice(0, count);
  }
  const fallback = shuffle(BUILTIN_QUESTIONS.filter((q) => q.track !== track));
  return [...combined, ...fallback].slice(0, count);
}

export function buildWhatsAppVictoryFlex(params: {
  mode: 'solo' | 'duel';
  territoryName: string;
  crewName: string;
  trackName: string;
  avatarName?: string;
  cashEarned: number;
  repEarned: number;
  totalBankroll: number;
  totalRespect: number;
  ownedCount: number;
  correct: number;
  totalQuestions: number;
  bestStreak: number;
  duelWinnerText?: string;
}): string {
  const rank = getRankTitle(params.totalRespect);
  const accuracy =
    params.totalQuestions > 0
      ? Math.round((params.correct / params.totalQuestions) * 100)
      : 0;
  const heroLabel = params.avatarName
    ? `${params.avatarName} (${params.trackName})`
    : params.trackName;

  if (params.mode === 'duel' && params.duelWinnerText) {
    return [
      `*ZAKA TURF & PASS ARENA — 2P TURF DUEL*`,
      `Turf: *${params.territoryName}*`,
      `Result: *${params.duelWinnerText}*`,
      `District Rank: *${rank}*`,
      `Play offline in Zaka District Schools Hub!`,
      `Created by Lawson Chiwara · Zaka District Schools Hub`,
    ].join('\n');
  }

  return [
    `*STAGE CLEARED! RESPECT +*`,
    `Game: *Zaka Pass Highway — Zaka Turf & Pass Arena*`,
    `Driver: *${heroLabel}* · Crew: *${params.crewName}*`,
    `Breached: *${params.territoryName}* (${params.ownedCount}/8 Turfs Owned)`,
    `Score: *${params.correct}/${params.totalQuestions}* (${accuracy}%) · Best Streak: ${params.bestStreak}x`,
    `Haul: +$${params.cashEarned} | +${params.repEarned} REP`,
    `Rank: *${rank}* ($${params.totalBankroll} Bankroll · ${params.totalRespect} REP)`,
    `Created by Lawson Chiwara · Zaka District Schools Hub`,
  ].join('\n');
}
