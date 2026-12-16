import { Question, ZimsecCategoryId } from '../types/game';

export interface ZimsecCategoryMeta {
  id: ZimsecCategoryId;
  label: string;
  primarySyllabus: string;
  secondarySyllabus: string;
  accentHex: string;
}

export const ZIMSEC_CATEGORIES: Record<ZimsecCategoryId, ZimsecCategoryMeta> = {
  mathematics: {
    id: 'mathematics',
    label: 'ZIMSEC Mathematics',
    primarySyllabus: 'Grade 7 Maths · Fractions, Percentages, Time & Area',
    secondarySyllabus: 'Maths 4004 · Indices, Bearings, Percentages & Cashflow',
    accentHex: '#F59E0B',
  },
  english: {
    id: 'english',
    label: 'ZIMSEC English Language',
    primarySyllabus: 'Grade 7 English · Spelling, Tenses, Opposites & Comprehension',
    secondarySyllabus: 'English 4005 · Grammar, Register, Inference & Nuance',
    accentHex: '#38BDF8',
  },
  science: {
    id: 'science',
    label: 'Combined Science & STEM',
    primarySyllabus: 'Grade 7 General Paper · Hygiene, Health & Water Safety',
    secondarySyllabus: 'Science 4003 · Biology, Chemistry, Physics & Solar STEM',
    accentHex: '#10B981',
  },
  chishona: {
    id: 'chishona',
    label: 'ChiShona Heritage & Language',
    primarySyllabus: 'ChiShona Grade 7 · Nyaudzosingwi, Tsumo & Mazita',
    secondarySyllabus: 'ChiShona Heritage · Tsumo (Proverbs) & Tsika',
    accentHex: '#F97316',
  },
  heritage: {
    id: 'heritage',
    label: 'Heritage, Civics & General Paper',
    primarySyllabus: 'General Paper · National Symbols, Civics & Wildlife',
    secondarySyllabus: 'Zimbabwe History, Zaka Geography, Civics & Leadership',
    accentHex: '#A855F7',
  },
  agribusiness: {
    id: 'agribusiness',
    label: 'Agribusiness & Enterprise',
    primarySyllabus: 'Zaka Rural Enterprise & Financial Safety',
    secondarySyllabus: 'Poultry, Horticulture, Livestock & Scam Protection',
    accentHex: '#EAB308',
  },
};

export interface DailyHustleMission {
  id: string;
  slotIndex: 0 | 1 | 2;
  dateKey: string;
  categoryId: ZimsecCategoryId;
  categoryLabel: string;
  syllabusTag: string;
  accentHex: string;
  title: string;
  districtBrief: string;
  targetCorrect: number;
  rewardCash: number;
  rewardRep: number;
}

export const DAILY_SWEEP_BONUS_CASH = 150;
export const DAILY_SWEEP_BONUS_REP = 100;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function classifyQuestionCategory(q: Question): ZimsecCategoryId {
  const subj = (q.subject || '').toLowerCase();

  if (
    /chishona|shona|tsumo|nyaudzosingwi|uzhinji|mazita/.test(subj)
  ) {
    return 'chishona';
  }
  if (
    /math|mensuration|fraction|percentage|ratio|algebra|bearing|speed|perimeter|time|word problem|budget|ecocash|sizing|cashflow/.test(
      subj
    )
  ) {
    return 'mathematics';
  }
  if (
    /english|grammar|nuance|spelling|preposition|tenses|register|comprehension|conditional|vocabulary|opposites|punctuation/.test(
      subj
    )
  ) {
    return 'english';
  }
  if (
    /science|biology|chemistry|physics|ecology|electricity|stem|solar installation|hygiene|health|astronomy/.test(
      subj
    )
  ) {
    return 'science';
  }
  if (
    /poultry|horticulture|goat|livestock|agribusiness|scam|digital business/.test(subj)
  ) {
    return 'agribusiness';
  }
  return 'heritage';
}

interface MissionTemplate {
  categoryId: ZimsecCategoryId;
  title: string;
  districtBrief: string;
}

const PRIMARY_TEMPLATES: MissionTemplate[] = [
  {
    categoryId: 'mathematics',
    title: 'Jerera Tuckshop Tally Run',
    districtBrief: 'Balance change, fractions, and classroom perimeter sums for Jerera merchants.',
  },
  {
    categoryId: 'english',
    title: 'St. Anthony’s Paper 1 Express',
    districtBrief: 'Deliver crisp spelling, tenses, and comprehension answers across the district.',
  },
  {
    categoryId: 'chishona',
    title: 'Ndanga Tsumo & Mazita Relay',
    districtBrief: 'Preserve ChiShona proverbs, nyaudzosingwi, and plural rules across wards.',
  },
  {
    categoryId: 'heritage',
    title: 'Great Zimbabwe Civics Convoy',
    districtBrief: 'Clear national symbols, RDC governance, and wildlife conservation checks.',
  },
  {
    categoryId: 'science',
    title: 'Bota-Govo Health & Hygiene Run',
    districtBrief: 'Pass clean-water, malaria prevention, and Blair VIP sanitation checkpoints.',
  },
];

const SECONDARY_TEMPLATES: MissionTemplate[] = [
  {
    categoryId: 'mathematics',
    title: 'Maths 4004 Tollgate Audit',
    districtBrief: 'Nail bearings, indices, reverse percentages, and solar shop margins on the road.',
  },
  {
    categoryId: 'english',
    title: 'English 4005 Register Blitz',
    districtBrief: 'Clear formal letter closings, conditionals, and precision grammar traps.',
  },
  {
    categoryId: 'science',
    title: 'Combined Science STEM Run',
    districtBrief: 'Unlock Ohm’s law, lab gas tests, acid-base indicators, and solar circuitry.',
  },
  {
    categoryId: 'agribusiness',
    title: 'Zaka Poultry & Drip Dispatch',
    districtBrief: 'Protect roadrunner flocks, soil pH, and EcoCash cashflow against market scams.',
  },
  {
    categoryId: 'chishona',
    title: 'Ambuya ChiShona Heritage Post',
    districtBrief: 'Carry ChiShona proverbs and elder ward wisdom from Jerera to Rudhanda.',
  },
  {
    categoryId: 'heritage',
    title: 'Masvingo Civics & Climate Charter',
    districtBrief: 'Master agro-ecological zones, Zimbabwe history, and inclusive ward leadership.',
  },
];

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function generateDailyMissions(
  dateKey: string,
  isPrimary: boolean
): DailyHustleMission[] {
  const pool = [...(isPrimary ? PRIMARY_TEMPLATES : SECONDARY_TEMPLATES)];
  const seed = hashDateKey(`${dateKey}:${isPrimary ? 'p' : 's'}`);

  // Deterministic Fisher-Yates shuffle based on dateKey + tier
  let s = seed || 1;
  for (let i = pool.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const slotConfigs: { target: number; cash: number; rep: number }[] = [
    { target: 3, cash: 85, rep: 50 },
    { target: 4, cash: 125, rep: 75 },
    { target: 5, cash: 175, rep: 110 },
  ];

  const picked = pool.slice(0, 3);
  return picked.map((tpl, idx) => {
    const cfg = slotConfigs[idx];
    const meta = ZIMSEC_CATEGORIES[tpl.categoryId];
    return {
      id: `${dateKey}-${isPrimary ? 'primary' : 'sec'}-${tpl.categoryId}`,
      slotIndex: idx as 0 | 1 | 2,
      dateKey,
      categoryId: tpl.categoryId,
      categoryLabel: meta.label,
      syllabusTag: isPrimary ? meta.primarySyllabus : meta.secondarySyllabus,
      accentHex: meta.accentHex,
      title: tpl.title,
      districtBrief: tpl.districtBrief,
      targetCorrect: cfg.target,
      rewardCash: cfg.cash,
      rewardRep: cfg.rep,
    };
  });
}

export function getMillisecondsUntilLocalMidnight(now: Date = new Date()): number {
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return Math.max(0, tomorrow.getTime() - now.getTime());
}

export function formatCountdownHhMm(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}
