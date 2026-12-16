import { BUILTIN_QUESTIONS } from '../data/questions';
import {
  classifyQuestionCategory,
  getLocalDateKey,
  getPreviousDateKey,
} from '../data/dailyMissions';
import { isPrimarySchoolName } from '../data/schools';
import { getRankTitle } from '../data/territories';
import {
  DailyMissionsState,
  PlayerProgress,
  Question,
  SchoolTier,
  TrackId,
  VehicleId,
  ZimsecCategoryId,
} from '../types/game';

const PROGRESS_KEY = 'zaka_turf_progress_v1';
const CUSTOM_QUESTIONS_KEY = 'zaka_turf_custom_questions_v1';

export function hashParentPin(pin: string): string {
  // Lightweight offline deterministic hash for local 4-digit Parent PIN verification
  let h = 2166136261;
  const salted = `zaka_vault_${pin}_hub`;
  for (let i = 0; i < salted.length; i++) {
    h ^= salted.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export const DEFAULT_PARENT_PIN = '0000';

export const DEFAULT_PROGRESS: PlayerProgress = {
  bankroll: 120,
  investedCoins: 0,
  respect: 0,
  wantedStars: 0,
  ownedTerritories: {},
  unlockedZone: 1,
  unlockedStage: 1,
  passedGraduations: [],
  clearedStages: [],
  grade7ClearedStages: [],
  schoolTier: 'secondary',
  crewName: "St. Anthony's High",
  selectedTrack: 'olevel',
  primaryGender: 'female',
  selectedVehicle: 'pickup',
  unlockedVehicles: ['pickup'],
  rigUpgrades: {
    engineLevel: 1,
    suspensionLevel: 1,
    solarBoosterLevel: 1,
  },
  parentVault: {
    pinHash: hashParentPin(DEFAULT_PARENT_PIN),
    tvMinutesBanked: 0,
    tvTimerSecondsLeft: 0,
    logs: [],
  },
  dailyMissions: {
    dateKey: getLocalDateKey(),
    progressByCategory: {},
    claimedMissionIds: [],
    sweepBonusClaimed: false,
    streakDays: 0,
    lastCompletedDateKey: null,
  },
  missionsCompleted: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  bestStreak: 0,
  muted: false,
};

export function ensureCurrentDailyMissions(
  raw: Partial<DailyMissionsState> | undefined,
  todayKey: string = getLocalDateKey()
): DailyMissionsState {
  const prevDate = raw?.dateKey;
  const lastCompleted =
    typeof raw?.lastCompletedDateKey === 'string' ? raw.lastCompletedDateKey : null;
  const yesterdayKey = getPreviousDateKey(todayKey);
  const baseStreak = typeof raw?.streakDays === 'number' && raw.streakDays >= 0 ? raw.streakDays : 0;
  const preservedStreak =
    lastCompleted === todayKey || lastCompleted === yesterdayKey ? baseStreak : 0;

  if (prevDate === todayKey) {
    return {
      dateKey: todayKey,
      progressByCategory:
        raw?.progressByCategory && typeof raw.progressByCategory === 'object'
          ? { ...raw.progressByCategory }
          : {},
      claimedMissionIds: Array.isArray(raw?.claimedMissionIds) ? [...raw.claimedMissionIds] : [],
      sweepBonusClaimed: Boolean(raw?.sweepBonusClaimed),
      streakDays: preservedStreak,
      lastCompletedDateKey: lastCompleted,
    };
  }

  return {
    dateKey: todayKey,
    progressByCategory: {},
    claimedMissionIds: [],
    sweepBonusClaimed: false,
    streakDays: preservedStreak,
    lastCompletedDateKey: lastCompleted,
  };
}

export function loadProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress> & { selectedGender?: string };
    const { selectedGender: _legacyGender, ...rest } = parsed;
    const rawCrew = typeof parsed.crewName === 'string' ? parsed.crewName : DEFAULT_PROGRESS.crewName;
    const isPrimarySaved =
      parsed.selectedTrack === 'primary' ||
      parsed.schoolTier === 'primary' ||
      isPrimarySchoolName(rawCrew);
    return {
      ...DEFAULT_PROGRESS,
      ...rest,
      investedCoins: typeof parsed.investedCoins === 'number' ? parsed.investedCoins : 0,
      ownedTerritories: parsed.ownedTerritories ?? {},
      unlockedZone: typeof parsed.unlockedZone === 'number' ? parsed.unlockedZone : 1,
      unlockedStage: typeof parsed.unlockedStage === 'number' ? parsed.unlockedStage : 1,
      passedGraduations: Array.isArray(parsed.passedGraduations) ? parsed.passedGraduations : [],
      clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages : [],
      grade7ClearedStages: Array.isArray(parsed.grade7ClearedStages)
        ? parsed.grade7ClearedStages
        : [],
      schoolTier: isPrimarySaved ? 'primary' : 'secondary',
      selectedTrack: isPrimarySaved
        ? 'primary'
        : parsed.selectedTrack ?? DEFAULT_PROGRESS.selectedTrack,
      crewName: isPrimarySaved && !isPrimarySchoolName(rawCrew) ? 'Jerera Primary' : rawCrew,
      primaryGender: parsed.primaryGender === 'male' ? 'male' : 'female',
      unlockedVehicles: (() => {
        const validIds: VehicleId[] = ['pickup', 'sedan', 'kombi', 'suv', 'lorry'];
        const rawList = Array.isArray(parsed.unlockedVehicles)
          ? parsed.unlockedVehicles.filter((id): id is VehicleId => validIds.includes(id as VehicleId))
          : [];
        return rawList.includes('pickup') ? rawList : (['pickup', ...rawList] as VehicleId[]);
      })(),
      selectedVehicle: (() => {
        const validIds: VehicleId[] = ['pickup', 'sedan', 'kombi', 'suv', 'lorry'];
        return validIds.includes(parsed.selectedVehicle as VehicleId)
          ? (parsed.selectedVehicle as VehicleId)
          : 'pickup';
      })(),
      rigUpgrades: {
        engineLevel: Math.min(3, Math.max(1, parsed.rigUpgrades?.engineLevel ?? 1)),
        suspensionLevel: Math.min(3, Math.max(1, parsed.rigUpgrades?.suspensionLevel ?? 1)),
        solarBoosterLevel: Math.min(3, Math.max(1, parsed.rigUpgrades?.solarBoosterLevel ?? 1)),
      },
      parentVault: {
        pinHash: parsed.parentVault?.pinHash || DEFAULT_PROGRESS.parentVault.pinHash,
        tvMinutesBanked:
          typeof parsed.parentVault?.tvMinutesBanked === 'number'
            ? parsed.parentVault.tvMinutesBanked
            : 0,
        tvTimerSecondsLeft:
          typeof parsed.parentVault?.tvTimerSecondsLeft === 'number'
            ? parsed.parentVault.tvTimerSecondsLeft
            : 0,
        logs: Array.isArray(parsed.parentVault?.logs) ? parsed.parentVault.logs : [],
      },
      dailyMissions: ensureCurrentDailyMissions(parsed.dailyMissions),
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
  const isValidQuestion = (q: unknown): q is Question =>
    Boolean(
      q &&
        typeof (q as Question).id === 'string' &&
        typeof (q as Question).question === 'string' &&
        Array.isArray((q as Question).options) &&
        (q as Question).options.length === 4 &&
        typeof (q as Question).correctIndex === 'number'
    );

  try {
    const raw = localStorage.getItem(CUSTOM_QUESTIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(isValidQuestion);
      }
    }
  } catch {
    // Ignore localStorage access errors in restricted file:// contexts
  }

  if (typeof window !== 'undefined') {
    const embedded = (window as unknown as { __ZAKA_OFFLINE_CUSTOM_QUESTIONS__?: unknown })
      .__ZAKA_OFFLINE_CUSTOM_QUESTIONS__;
    if (Array.isArray(embedded)) {
      return embedded.filter(isValidQuestion);
    }
  }
  return [];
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

export function isPrimaryQuestion(q: Question): boolean {
  return q.level === 'primary' || q.role === 'primary' || q.track === 'primary';
}

function deduplicateById(questions: Question[]): Question[] {
  const seen = new Set<string>();
  const out: Question[] = [];
  for (const q of questions) {
    if (seen.has(q.id)) continue;
    seen.add(q.id);
    out.push(q);
  }
  return out;
}

const DECK_STORAGE_KEY = 'zaka_question_deck_v1';
const memoryDecks: Record<string, string[]> = {};

function loadDeckMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(DECK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const clean: Record<string, string[]> = {};
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (Array.isArray(v)) {
            clean[k] = v.filter((id): id is string => typeof id === 'string');
          }
        }
        return clean;
      }
    }
  } catch {
    // Ignore localStorage restrictions under file://
  }
  return { ...memoryDecks };
}

function saveDeckMap(decks: Record<string, string[]>): void {
  Object.assign(memoryDecks, decks);
  try {
    localStorage.setItem(DECK_STORAGE_KEY, JSON.stringify(decks));
  } catch {
    // Ignore storage quota / file:// errors
  }
}

export function resetQuestionDecks(): void {
  Object.keys(memoryDecks).forEach((k) => delete memoryDecks[k]);
  try {
    localStorage.removeItem(DECK_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

function drawFromNonRepeatingDeck(
  deckKey: string,
  pool: Question[],
  count: number,
  preferredCat?: ZimsecCategoryId
): Question[] {
  if (pool.length === 0 || count <= 0) return [];

  const byId = new Map<string, Question>();
  for (const q of pool) byId.set(q.id, q);
  const validIds = pool.map((q) => q.id);
  const validSet = new Set(validIds);

  const decks = loadDeckMap();
  let remaining = (decks[deckKey] ?? []).filter((id) => validSet.has(id));
  if (remaining.length === 0) {
    remaining = shuffle(validIds);
  }

  const pickedIds: string[] = [];
  const pickedSet = new Set<string>();

  const popMatching = (predicate: (q: Question) => boolean, needed: number) => {
    for (let i = 0; i < remaining.length && pickedIds.length < needed; ) {
      const id = remaining[i];
      const q = byId.get(id);
      if (!q || pickedSet.has(id)) {
        remaining.splice(i, 1);
        continue;
      }
      if (predicate(q)) {
        remaining.splice(i, 1);
        pickedIds.push(id);
        pickedSet.add(id);
      } else {
        i++;
      }
    }
  };

  const isPreferred = (q: Question) =>
    Boolean(preferredCat && classifyQuestionCategory(q) === preferredCat);

  // 1) If a Daily District Hustle category is targeted, draw unshown cards matching it first
  if (preferredCat) {
    popMatching(isPreferred, count);
    if (pickedIds.length < count) {
      // Replenish from a fresh cycle if the current remaining deck exhausted that category
      const freshCycle = shuffle(validIds).filter((id) => !pickedSet.has(id));
      remaining = [...remaining, ...freshCycle];
      popMatching(isPreferred, count);
    }
  }

  // 2) Draw remaining cards sequentially from the non-repeating shuffled deck
  while (pickedIds.length < count) {
    if (remaining.length === 0) {
      const fresh = shuffle(validIds).filter((id) => !pickedSet.has(id));
      if (fresh.length === 0) {
        // Pool smaller than requested count; allow wrap-around only as a last resort
        remaining = shuffle(validIds);
        const fallbackId = remaining.shift();
        if (!fallbackId) break;
        pickedIds.push(fallbackId);
        continue;
      }
      remaining = fresh;
    }

    const nextId = remaining.shift()!;
    if (!byId.has(nextId) || pickedSet.has(nextId)) continue;
    pickedIds.push(nextId);
    pickedSet.add(nextId);
  }

  decks[deckKey] = remaining;
  saveDeckMap(decks);

  return pickedIds.map((id) => byId.get(id)!).filter(Boolean);
}

export function sampleQuestionsForTrack(
  track: TrackId,
  count: number,
  customQuestions: Question[],
  _territoryId?: string,
  options?: {
    schoolTier?: SchoolTier;
    crewName?: string;
    otaQuestions?: Question[];
    preferredCategory?: ZimsecCategoryId;
  }
): Question[] {
  const strictPrimary =
    track === 'primary' ||
    options?.schoolTier === 'primary' ||
    (options?.crewName ? isPrimarySchoolName(options.crewName) : false);

  const otaQuestions = options?.otaQuestions ?? [];
  const preferredCat = options?.preferredCategory;
  const mergedPool = deduplicateById([...customQuestions, ...otaQuestions, ...BUILTIN_QUESTIONS]).map(
    (q) => ({
      ...q,
      level:
        q.level ??
        (isPrimaryQuestion(q) ? 'primary' : q.track === 'olevel' ? 'secondary' : 'adult'),
    })
  );

  if (strictPrimary) {
    const primaryOnly = mergedPool.filter((q) => q.level === 'primary');
    if (primaryOnly.length > 0) {
      return drawFromNonRepeatingDeck('primary', primaryOnly, count, preferredCat);
    }
  }

  const nonPrimaryPool = mergedPool.filter((q) => q.level !== 'primary');
  const poolToDraw = nonPrimaryPool.length > 0 ? nonPrimaryPool : mergedPool;
  return drawFromNonRepeatingDeck('general', poolToDraw, count, preferredCat);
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
  isGrade7?: boolean;
  grade7ClearedCount?: number;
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

  if (params.isGrade7) {
    const g7Count = params.grade7ClearedCount ?? 0;
    const passed = accuracy >= 50;
    const headline =
      passed && g7Count >= 8
        ? `*GRADE 7 GRADUATED! UNITS 1–5 PASS!*`
        : passed
        ? `*GRADE 7 PROMOTION PASS (GRADE C / UNITS 1–5)!*`
        : `*GRADE 7 TOLLGATE ATTEMPT — KEEP PUSHING!*`;

    return [
      headline,
      `Game: *Zaka Pass Highway — Junior Scholar (Grade 7)*`,
      `Scholar: *${heroLabel}*`,
      `Primary School: *${params.crewName}*`,
      `Tollgate: *${params.territoryName}* (${g7Count}/8 Grade 7 Gates)`,
      `Score: *${params.correct}/${params.totalQuestions}* (${accuracy}%) · Best Streak: ${params.bestStreak}x`,
      `Haul: +$${params.cashEarned} | +${params.repEarned} REP`,
      `Rank: *${rank}* ($${params.totalBankroll} Bankroll · ${params.totalRespect} REP)`,
      `Created by Lawson Chiwara · Zaka District Schools Hub`,
    ].join('\n');
  }

  return [
    `*STAGE CLEARED! RESPECT +*`,
    `Game: *Zaka Pass Highway — Zaka Turf & Pass Arena*`,
    `Driver: *${heroLabel}* · School/Crew: *${params.crewName}*`,
    `Breached: *${params.territoryName}* (${params.ownedCount}/8 Turfs Owned)`,
    `Score: *${params.correct}/${params.totalQuestions}* (${accuracy}%) · Best Streak: ${params.bestStreak}x`,
    `Haul: +$${params.cashEarned} | +${params.repEarned} REP`,
    `Rank: *${rank}* ($${params.totalBankroll} Bankroll · ${params.totalRespect} REP)`,
    `Created by Lawson Chiwara · Zaka District Schools Hub`,
  ].join('\n');
}
