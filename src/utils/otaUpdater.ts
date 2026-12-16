import { Question, TrackId } from '../types/game';

export const BUNDLED_PACK_VERSION = '1.0.0';
const OTA_CACHE_KEY = 'zaka_ota_question_pack_v1';

// Primary remote OTA feed (GitHub raw) with automatic local public/questions.json fallback
const DEFAULT_GITHUB_RAW_URL =
  'https://raw.githubusercontent.com/lawchiwara0-droid/zaka-turf-pass-arena/main/public/questions.json';

export const OTA_REMOTE_URL =
  import.meta.env.VITE_OTA_QUESTIONS_URL || DEFAULT_GITHUB_RAW_URL;
export const OTA_LOCAL_FALLBACK_URL = '/questions.json';

export interface OtaQuestionPack {
  version: string;
  updatedAt?: string;
  notes?: string;
  primary: Question[];
  secondary: Question[];
}

export type OtaCheckResult =
  | { status: 'update_available'; pack: OtaQuestionPack; source: 'remote' | 'local' }
  | { status: 'up_to_date'; version: string }
  | { status: 'offline' };

export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const na = pa[i] ?? 0;
    const nb = pb[i] ?? 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

const VALID_TRACKS: TrackId[] = ['primary', 'olevel', 'hustler', 'educator', 'elder'];

function normalizeOtaQuestion(raw: unknown, forcePrimary: boolean): Question | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (
    typeof item.id !== 'string' ||
    typeof item.question !== 'string' ||
    !Array.isArray(item.options) ||
    item.options.length !== 4 ||
    typeof item.correctIndex !== 'number' ||
    item.correctIndex < 0 ||
    item.correctIndex > 3
  ) {
    return null;
  }

  const rawTrack = typeof item.track === 'string' && VALID_TRACKS.includes(item.track as TrackId)
    ? (item.track as TrackId)
    : forcePrimary
    ? 'primary'
    : 'olevel';

  const track: TrackId = forcePrimary ? 'primary' : rawTrack === 'primary' ? 'olevel' : rawTrack;
  const level = forcePrimary
    ? 'primary'
    : track === 'olevel'
    ? 'secondary'
    : 'adult';

  return {
    id: item.id,
    track,
    level,
    role: track,
    subject: typeof item.subject === 'string' ? item.subject : forcePrimary ? 'Grade 7 ZIMSEC' : 'Zaka District',
    question: item.question.trim(),
    options: [
      String(item.options[0]),
      String(item.options[1]),
      String(item.options[2]),
      String(item.options[3]),
    ],
    correctIndex: item.correctIndex,
    trapAutopsy:
      typeof item.trapAutopsy === 'string'
        ? item.trapAutopsy
        : 'Review the key curriculum rule carefully.',
    territoryId: typeof item.territoryId === 'string' ? item.territoryId : undefined,
  };
}

function parseOtaPack(raw: unknown): OtaQuestionPack | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  if (typeof data.version !== 'string' || !data.version.trim()) return null;
  if (!Array.isArray(data.primary) || !Array.isArray(data.secondary)) return null;

  const primary = data.primary
    .map((q) => normalizeOtaQuestion(q, true))
    .filter((q): q is Question => q !== null);
  const secondary = data.secondary
    .map((q) => normalizeOtaQuestion(q, false))
    .filter((q): q is Question => q !== null);

  if (primary.length === 0 && secondary.length === 0) return null;

  return {
    version: data.version.trim(),
    updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
    notes: typeof data.notes === 'string' ? data.notes : undefined,
    primary,
    secondary,
  };
}

export function loadCachedOtaPack(): OtaQuestionPack | null {
  try {
    const raw = localStorage.getItem(OTA_CACHE_KEY);
    if (raw) {
      const parsed = parseOtaPack(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // Ignore localStorage access errors in restricted file:// contexts
  }
  if (typeof window !== 'undefined') {
    const embedded = (window as unknown as { __ZAKA_OFFLINE_PACK__?: unknown })
      .__ZAKA_OFFLINE_PACK__;
    if (embedded) {
      return parseOtaPack(embedded);
    }
  }
  return null;
}

export function saveCachedOtaPack(pack: OtaQuestionPack): void {
  try {
    localStorage.setItem(OTA_CACHE_KEY, JSON.stringify(pack));
  } catch {
    // Ignore storage quota errors
  }
}

export function getInstalledOtaVersion(): string {
  const cached = loadCachedOtaPack();
  if (cached && compareSemver(cached.version, BUNDLED_PACK_VERSION) > 0) {
    return cached.version;
  }
  return BUNDLED_PACK_VERSION;
}

export function getCachedOtaQuestions(): Question[] {
  const cached = loadCachedOtaPack();
  if (!cached) return [];
  return [...cached.primary, ...cached.secondary];
}

export async function checkForOtaUpdate(currentVersion: string): Promise<OtaCheckResult> {
  // Strictly offline: zero external API or remote GitHub network calls.
  return { status: 'up_to_date', version: currentVersion };
}
